import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.42.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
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
      console.warn("Unauthorized attempt to remove a subscriber by:", userAuth.user.email);
      return new Response("Unauthorized: Only the admin user can remove subscribers.", {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { id } = await req.json();

    if (!id) {
      return new Response(JSON.stringify({ error: "Subscriber ID is required." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { error } = await supabaseClient
      .from('newsletter_subscribers')
      .delete()
      .eq('id', id);

    if (error) {
      console.error("Error deleting subscriber:", error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ message: "Subscriber removed successfully." }), {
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