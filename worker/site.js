// Worker "uenit-site": serves the static site (assets) and the few dynamic routes under /api/.
// Deployed by Workers Builds from github.com/harzat/uenit-site (branch main), command `npx wrangler deploy`.
import forms from "./portfolio-form/index.js";
import { contact } from "./contact.js";
import { auth, callback } from "./oauth.js";
import { preview } from "./preview.js";

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.hostname === "www.uenit.org") {
      url.hostname = "uenit.org";
      return Response.redirect(url.toString(), 301);
    }
    const path = url.pathname;
    if (path === "/api/forms") return forms.fetch(req, env);
    if (path === "/api/contact") return contact(req, env);
    if (path === "/api/auth") return auth(req, env);
    if (path === "/api/callback") return callback(req, env);
    if (path === "/blog" || path === "/announcement") return preview(req, env);
    return env.ASSETS.fetch(req);
  },
};
