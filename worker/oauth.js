// GitHub sign-in for the site admin (Decap CMS, /admin). Decap opens /api/auth in a pop-up, GitHub sends
// the editor back to /api/callback, which hands the token to the admin page with postMessage.
// Secrets (set by the owner): GITHUB_OAUTH_ID, GITHUB_OAUTH_SECRET (GitHub OAuth App for harzat/uenit-site,
// callback URL /api/callback). Only people with write access to the repo can save.

const cookie = (req) => /(?:^|;\s*)oauth_state=([\w-]+)/.exec(req.headers.get("Cookie") || "")?.[1];

export async function auth(req, env) {
  const state = crypto.randomUUID();
  const u = new URL("https://github.com/login/oauth/authorize");
  u.search = new URLSearchParams({ client_id: env.GITHUB_OAUTH_ID, scope: "repo", state, redirect_uri: new URL("/api/callback", req.url).href });
  return new Response(null, { status: 302, headers: { Location: u.href, "Set-Cookie": `oauth_state=${state}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600` } });
}

const reply = (status, content) => new Response(
  `<!doctype html><meta charset="utf-8"><script>
(function () {
  var msg = "authorization:github:${status}:" + ${JSON.stringify(JSON.stringify(content))};
  window.addEventListener("message", function (e) {
    if (e.origin !== location.origin) return;
    window.opener.postMessage(msg, e.origin);
  }, false);
  window.opener.postMessage("authorizing:github", location.origin);
})();
</script>`,
  { headers: { "Content-Type": "text/html; charset=utf-8", "Set-Cookie": "oauth_state=; Path=/api; Max-Age=0" } });

export async function callback(req, env) {
  const q = new URL(req.url).searchParams;
  if (!q.get("code") || !q.get("state") || q.get("state") !== cookie(req)) return reply("error", { message: "Sign-in expired. Please try again." });
  const r = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "uenit-site" },
    body: JSON.stringify({ client_id: env.GITHUB_OAUTH_ID, client_secret: env.GITHUB_OAUTH_SECRET, code: q.get("code") }),
  });
  const d = await r.json().catch(() => ({}));
  if (!d.access_token) return reply("error", { message: "GitHub refused the sign-in." });
  return reply("success", { token: d.access_token, provider: "github" });
}
