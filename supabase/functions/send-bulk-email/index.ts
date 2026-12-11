import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.42.0";
import { Resend } from "npm:resend";
import { emailFooter, unsubscribeUrl } from "../_shared/emailFooter.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // Ensure the Resend API key is available.
  if (!RESEND_API_KEY) {
    console.error("RESEND_API_KEY is not set in environment variables.");
    return new Response(
      JSON.stringify({ error: "Server configuration error: Missing API key." }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Get the user from the authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response("Unauthorized: Missing Authorization header", {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: userAuth, error: authError } = await supabaseClient.auth.getUser(token);

    if (authError || !userAuth.user) {
      console.error("Authentication error:", authError);
      return new Response("Unauthorized: Invalid authentication token", {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Admins are listed in the admin_users table (same list the database RLS policies use).
    const { data: adminRow, error: adminCheckError } = await supabaseClient
      .from("admin_users")
      .select("email")
      .eq("email", (userAuth.user.email ?? "").toLowerCase())
      .maybeSingle();
    if (adminCheckError) console.error("Admin check failed:", adminCheckError);

    if (!adminRow) {
      console.warn("Unauthorized attempt to send bulk email by:", userAuth.user.email);
      return new Response("Unauthorized: Only the admin user can send bulk emails.", {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { subject, htmlContent } = await req.json();

    if (!subject || !htmlContent) {
      return new Response(JSON.stringify({ error: "Subject and HTML content are required." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch everyone who is still subscribed (unsubscribed people are skipped).
    const { data: subscribers, error: fetchError } = await supabaseClient
      .from('newsletter_subscribers')
      .select('email, unsubscribe_token')
      .is('unsubscribed_at', null);

    if (fetchError) {
      console.error("Error fetching subscribers for bulk email:", fetchError);
      return new Response(JSON.stringify({ error: "Failed to fetch subscribers for bulk email." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!subscribers || subscribers.length === 0) {
      return new Response(JSON.stringify({ message: "No subscribers found to send email to." }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const resend = new Resend(RESEND_API_KEY);

    // One separate email per subscriber, so nobody sees anyone else's address and
    // each email carries that person's own unsubscribe link. Resend accepts up to
    // 100 emails per batch call.
    const BATCH_SIZE = 100;
    let sent = 0;
    let failed = 0;
    let lastError = "";
    for (let i = 0; i < subscribers.length; i += BATCH_SIZE) {
      if (i > 0) await new Promise((resolve) => setTimeout(resolve, 600)); // stay under Resend's rate limit
      const chunk = subscribers.slice(i, i + BATCH_SIZE);
      const { error } = await resend.batch.send(
        chunk.map((s) => ({
          from: "OERC Newsletter <info@oerc.ca>", // Consistent sender
          to: [s.email],
          subject: subject,
          html: htmlContent + emailFooter(s.unsubscribe_token),
          headers: { "List-Unsubscribe": `<${unsubscribeUrl(s.unsubscribe_token)}>` },
        }))
      );
      if (error) {
        console.error("Error sending newsletter batch via Resend:", error);
        failed += chunk.length;
        lastError = error.message ?? String(error);
      } else {
        sent += chunk.length;
      }
    }

    if (sent === 0) {
      return new Response(JSON.stringify({ error: `Failed to send newsletter: ${lastError}` }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const message = failed > 0
      ? `Newsletter sent to ${sent} subscribers, but ${failed} could not be sent (${lastError}).`
      : `Newsletter sent to ${sent} ${sent === 1 ? "subscriber" : "subscribers"}.`;
    return new Response(JSON.stringify({ message, sent, failed }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("An unexpected error occurred:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});