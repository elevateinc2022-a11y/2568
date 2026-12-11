// Footer added to every newsletter email: who sent it, how to reach us, and the
// recipient's own unsubscribe link (required by Canada's anti-spam law, CASL).
//
// MAILING_ADDRESS is an edge function secret, e.g.
//   supabase secrets set MAILING_ADDRESS="123 Example St, Toronto, ON A1B 2C3"

const SITE_URL = "https://oerc.ca";
const ORG_NAME = "Ontario Educational Research Consortium (OERC)";
const CONTACT_EMAIL = "contact@oerc.ca";
const MAILING_ADDRESS = Deno.env.get("MAILING_ADDRESS");

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// The trailing slash matters: GitHub Pages serves the page at /unsubscribe/.
export const unsubscribeUrl = (token: string) =>
  `${SITE_URL}/unsubscribe/?token=${encodeURIComponent(token)}`;

export const emailFooter = (token?: string | null) => {
  if (!MAILING_ADDRESS) console.warn("MAILING_ADDRESS secret is not set; emails are going out without a mailing address.");
  const unsubscribe = token
    ? `<a href="${unsubscribeUrl(token)}" style="color:#64748b;text-decoration:underline">Unsubscribe</a>`
    : `To unsubscribe, reply to this email or write to <a href="mailto:${CONTACT_EMAIL}" style="color:#64748b">${CONTACT_EMAIL}</a>`;
  return `
<hr style="border:none;border-top:1px solid #e2e8f0;margin:32px 0 16px 0">
<p style="font-size:12px;line-height:1.6;color:#64748b;font-family:sans-serif">
  You are receiving this email because you subscribed to the OERC newsletter at
  <a href="${SITE_URL}" style="color:#64748b">oerc.ca</a>.<br>
  ${ORG_NAME}${MAILING_ADDRESS ? `<br>${escapeHtml(MAILING_ADDRESS)}` : ""}<br>
  <a href="mailto:${CONTACT_EMAIL}" style="color:#64748b">${CONTACT_EMAIL}</a><br>
  ${unsubscribe}
</p>`;
};
