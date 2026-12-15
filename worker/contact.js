// Contact form (contact.html): sends the message by e-mail with Cloudflare Email Routing (binding MAIL),
// then sends the visitor to /thanks.html. Works without JavaScript (plain HTML form POST).
// shortcut: spam protection is only a honeypot field and length limits; add Turnstile if spam arrives.

const clean = (v, max) => String(v ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, max);
const b64 = (s) => { let b = ""; new TextEncoder().encode(s).forEach((c) => (b += String.fromCharCode(c))); return btoa(b); };

// returns { fields } or { error }
export function checkContact(f) {
  if (clean(f.get("website"), 200)) return { error: "spam" }; // honeypot
  const name = clean(f.get("name"), 100), email = clean(f.get("email"), 200), phone = clean(f.get("phone"), 40);
  const message = String(f.get("message") ?? "").trim().slice(0, 5000);
  if (!name || !message) return { error: "Please fill in your name and your message." };
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)) return { error: "Please enter a valid e-mail address." };
  return { fields: { name, email, phone, message } };
}

// builds the raw e-mail (RFC 5322); every header value is single-line (see clean)
export function buildMime({ name, email, phone, message }, from, to, now = new Date()) {
  const subject = `=?UTF-8?B?${b64(`Site contact: ${name}`)}?=`;
  const body = `${message}\n\n--\n${name}\n${email}${phone ? `\n${phone}` : ""}\nSent from the contact form of UENIT`;
  const domain = (from && from.includes("@")) ? from.split("@")[1] : "uenit.local";
  return [
    `From: UENIT website <${from}>`,
    `To: <${to}>`,
    `Reply-To: <${email}>`,
    `Subject: ${subject}`,
    `Date: ${now.toUTCString()}`,
    `Message-ID: <${crypto.randomUUID()}@${domain}>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(body).replace(/.{76}/g, "$&\r\n"),
  ].join("\r\n");
}

const page = (msg, status) => new Response(
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>UENIT</title>` +
  `<p style="font:16px system-ui;max-width:32rem;margin:15vh auto;padding:0 20px">${msg} <a href="/contact.html">Back to the form</a></p>`,
  { status, headers: { "Content-Type": "text/html; charset=utf-8" } });

export async function contact(req, env) {
  if (req.method !== "POST") return new Response("Not allowed.", { status: 405 });
  const origin = req.headers.get("Origin");
  if (origin && origin !== new URL(req.url).origin) return new Response("Not allowed.", { status: 403 });
  let f;
  try { f = await req.formData(); } catch { return page("Bad request.", 400); }
  const c = checkContact(f);
  if (c.error === "spam") return Response.redirect(new URL("/thanks.html", req.url), 303);
  if (c.error) return page(c.error, 400);
  try {
    const { EmailMessage } = await import("cloudflare:email");
    const from = env.MAIL_FROM, to = env.MAIL_TO;
    await env.MAIL.send(new EmailMessage(from, to, buildMime(c.fields, from, to)));
  } catch (e) {
    console.log("contact form:", e.message);
    return page("Sorry, we could not send your message. Please write to uenitniger@gmail.com.", 502);
  }
  return Response.redirect(new URL("/thanks.html", req.url), 303);
}
