// Share previews for /blog?id=... and /announcement?id=...: WhatsApp, Facebook and others do not run
// JavaScript, so the Worker writes the item's title, summary and photo into the page's tags.
// An item without a photo keeps the general share image (owner's choice, 2026-12-08).

const SOURCES = {
  "/blog": { file: "/data/blogs/blogs.json", list: "posts", text: "excerpt", photo: (p) => p.image },
  "/announcement": { file: "/data/publications/publications.json", list: "items", text: "summary", photo: (p) => (p.images || [])[0] },
};

const set = (value) => ({ element(e) { e.setAttribute("content", value); } });
const drop = { element(e) { e.remove(); } };

export async function preview(req, env) {
  const res = await env.ASSETS.fetch(req);
  const u = new URL(req.url), src = SOURCES[u.pathname], id = u.searchParams.get("id");
  if (!src || !id || !(res.headers.get("Content-Type") || "").includes("text/html")) return res;
  let item;
  try {
    let file = src.file;
    if (file.startsWith("/data/publications/")) { // activities live in the current mandate box (data/mandats/index.json)
      const m = u.searchParams.get("mandat") || (await (await env.ASSETS.fetch(new URL("/data/mandats/index.json", u))).json()).current;
      if (/^\d{4}-\d{4}$/.test(m)) file = file.replace("/data/", `/data/mandats/${m}/`);
    }
    const d = await (await env.ASSETS.fetch(new URL(file, u))).json();
    item = (d[src.list] || []).find((p) => p.id === id && p.published !== false);
  } catch { return res; }
  if (!item || !item.title) return res;
  const name = item.title.trim(), title = `${name} | UENIT`;
  const text = String(item[src.text] || "").replace(/\s+/g, " ").trim().slice(0, 200);
  const photo = src.photo(item), url = `${u.origin}${u.pathname}?id=${encodeURIComponent(id)}`;
  let rw = new HTMLRewriter()
    .on("title", { element(e) { e.setInnerContent(title); } })
    .on('meta[property="og:title"]', set(title))
    .on('meta[property="og:type"]', set("article"))
    .on('meta[property="og:url"]', set(url))
    .on('link[rel="canonical"]', { element(e) { e.setAttribute("href", url); } });
  if (text) rw = rw.on('meta[name="description"]', set(text)).on('meta[property="og:description"]', set(text));
  if (photo) {
    rw = rw.on('meta[property="og:image"]', set(new URL(photo, u.origin).href))
      .on('meta[property="og:image:width"]', drop).on('meta[property="og:image:height"]', drop)
      .on('meta[property="og:image:alt"]', set(name));
  }
  return rw.transform(res);
}
