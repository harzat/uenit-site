// Worker "uenit-forms": serves the "Add your portfolio", "Join the alumni" and "Offer a service" forms.
// Adds the entry to data/portfolios/portfolios.json, data/alumni/alumni.json or data/services/services.json
// in the GitHub repo as hidden (consent:false or approved:false). The editor then opens the site admin,
// ticks "approved" and saves: the card is live.
// Member details (name, surname, department, university) are read from the members table (Supabase)
// with the card ID so portfolio and alumni forms do not rely on typed identity fields.
// Secrets (set by the owner): GITHUB_TOKEN (fine-grained token, repo uenit-site, "Contents: write"),
//   SUPABASE_SERVICE_ROLE_KEY. Variables: SUPABASE_URL, GITHUB_REPO, GITHUB_BRANCH, ALLOWED_ORIGINS (comma list).

const FILE = "data/portfolios/portfolios.json";
const ALUMNI_FILE = "data/alumni/alumni.json";
const SERVICES_FILE = "data/services/services.json";
const SERVICE_CATEGORIES = ["Braids and hair", "Barber", "Makeup and nails", "Fashion and tailoring", "Photo and video", "Design", "Music and DJ", "Event planning", "African food", "Cakes and pastries", "African products", "Tutoring and lessons", "Translation", "Jobs and CV", "Paperwork help", "IT and phone repair", "Moving and transport", "Cleaning", "Other"];
const SERVICE_CONTACTS = ["whatsapp", "instagram", "email", "link"];
const words = (t) => (String(t).trim().match(/\S+/g) || []).length;
const b64 = (s) => { const u = new TextEncoder().encode(s); let b = ""; u.forEach((c) => (b += String.fromCharCode(c))); return btoa(b); };
const unb64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, "")), (c) => c.charCodeAt(0)));
const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "member";
const url = (u, host) => { if (!u) return ""; try { const x = new URL(u); if (x.protocol !== "https:") return null; if (host && !x.hostname.endsWith(host)) return null; return x.href; } catch { return null; } };

// returns { fields, photo, cardId } or { error }. The member record is added later (see build).
export function check(d) {
  if (!d || typeof d !== "object") return { error: "Bad request." };
  if (d.website2) return { error: "Bad request." }; // honeypot
  const about = String(d.about ?? "").trim().slice(0, 700), cardId = String(d.cardId ?? "").trim().slice(0, 9).toUpperCase();
  if (!about) return { error: "Please write your short presentation." };
  if (!/^\d{2}[A-Z]{2}\d{5}$/.test(cardId)) return { error: "The card ID is not valid." };
  if (words(about) > 60) return { error: "The presentation is too long: 60 words at most." };
  const instagram = url(d.instagram, "instagram.com"), linkedin = url(d.linkedin, "linkedin.com"), website = url(d.website);
  if (instagram === null) return { error: "The Instagram link must be a https://...instagram.com link." };
  if (linkedin === null) return { error: "The LinkedIn link must be a https://...linkedin.com link." };
  if (website === null) return { error: "The website link must start with https://." };
  const skills = (Array.isArray(d.skills) ? d.skills : []).map((x) => String(x).trim().slice(0, 30)).filter(Boolean).slice(0, 6);
  let photo = "";
  if (d.photo) {
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(d.photo));
    if (!m || m[1].length > 900000) return { error: "The photo is not valid or too big." };
    photo = m[1];
  }
  return { fields: { about, skills, instagram, linkedin, website }, photo, cardId };
}

// validates the "Join the alumni" form; returns { fields, photo, cardId } or { error }
export function checkAlumni(d) {
  if (!d || typeof d !== "object") return { error: "Bad request." };
  if (d.website2) return { error: "Bad request." }; // honeypot
  const cardId = String(d.cardId ?? "").trim().toUpperCase();
  if (!/^\d{2}[A-Z]{2}\d{5}$/.test(cardId)) return { error: "The card ID is not valid." };
  const field = String(d.field ?? "").trim().slice(0, 40);
  if (!field) return { error: "Please enter your field." };
  const degree = String(d.degree ?? "").trim().slice(0, 40);
  const university = String(d.university ?? "").trim().slice(0, 60);
  const year = String(d.year ?? "").trim();
  if (year && (!/^\d{4}$/.test(year) || Number(year) < 1990 || Number(year) > 2100)) {
    return { error: "The graduation year must be 4 digits between 1990 and 2100." };
  }
  const now = String(d.now ?? "").trim().slice(0, 60);
  const helpWith = String(d.helpWith ?? "").trim().slice(0, 60);
  const linkedin = url(String(d.linkedin ?? "").trim(), "linkedin.com");
  if (linkedin === null) return { error: "The LinkedIn link must be a https://...linkedin.com link." };
  let photo = "";
  if (d.photo) {
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(d.photo));
    if (!m || m[1].length > 900000) return { error: "The photo is not valid or too big." };
    photo = m[1];
  }
  return { fields: { field, degree, university, year, now, helpWith, linkedin }, photo, cardId };
}

// validates the "Offer a service" form; returns { fields, photo } or { error }
export function checkService(d) {
  if (!d || typeof d !== "object") return { error: "Bad request." };
  if (d.website2) return { error: "Bad request." }; // honeypot
  const name = String(d.name ?? "").trim();
  if (name.length < 2 || name.length > 80) return { error: "Please enter your name (2 to 80 characters)." };
  const category = String(d.category ?? "").trim();
  if (!SERVICE_CATEGORIES.includes(category)) return { error: "Please choose a valid category." };
  const description = String(d.description ?? "").trim();
  if (description.length < 10 || description.length > 160) return { error: "Please write a short description (10 to 160 characters)." };
  const contactType = String(d.contactType ?? "").trim();
  if (!SERVICE_CONTACTS.includes(contactType)) return { error: "Please choose a valid contact type." };
  const contact = String(d.contact ?? "").trim();
  if (!contact || contact.length > 120) return { error: "Please enter your contact (120 characters at most)." };
  if (contactType === "email" && !contact.includes("@")) return { error: "Please enter a valid e-mail address." };
  if (contactType === "link" && !contact.startsWith("https://")) return { error: "The website link must start with https://." };
  if (contactType === "whatsapp") {
    const digits = contact.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 15) return { error: "Please enter a valid WhatsApp number (8 to 15 digits)." };
  }
  if (d.consent !== true) return { error: "Please tick the box to agree." };
  let photo = "";
  if (d.photo) {
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(d.photo));
    if (!m || m[1].length > 900000) return { error: "The photo is not valid or too big." };
    photo = m[1];
  }
  return { fields: { name, category, description, contactType, contact }, photo };
}

const title = (s) => String(s).toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());

// reads the member behind the card ID; null if there is none
export async function lookup(env, cardId) {
  const r = await fetch(`${env.SUPABASE_URL}/rest/v1/members?member_code=eq.${encodeURIComponent(cardId)}&select=name,surname,department,university&limit=1`, {
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
  });
  if (!r.ok) throw new Error("members " + r.status);
  const [m] = await r.json();
  return m || null;
}

// hidden card (consent:false) built from the member record and what they typed
export function build(m, { fields: f }) {
  const item = { consent: false, name: title(`${m.name} ${m.surname}`), field: title(m.department) };
  if (m.university) item.headline = `${title(m.department)}, ${title(m.university)}`;
  item.about = f.about;
  if (f.skills.length) item.skills = f.skills;
  if (f.website) item.website = f.website;
  if (f.linkedin) item.linkedin = f.linkedin;
  if (f.instagram) item.instagram = f.instagram;
  return item;
}

// hidden alumni profile (consent:false) built from the member record and what they typed
export function buildAlumni(m, { fields: f, cardId }) {
  const item = {
    consent: false,
    name: title(`${m.name} ${m.surname}`),
    firstName: title(m.name),
    surname: title(m.surname),
    field: f.field,
  };
  if (f.degree) item.degree = f.degree;
  const university = f.university || (m.university ? title(m.university) : "");
  if (university) item.university = university;
  if (f.year) item.year = f.year;
  if (f.now) item.now = f.now;
  if (f.helpWith) item.helpWith = f.helpWith;
  if (cardId) item.countryCode = cardId.slice(2, 4).toLowerCase(); // card ID = year + country code + digits
  if (f.linkedin) item.linkedin = f.linkedin;
  return item;
}

// hidden service entry (approved:false) built from what the applicant typed
export function buildService({ fields: f }) {
  return {
    approved: false,
    name: f.name,
    category: f.category,
    description: f.description,
    contactType: f.contactType,
    contact: f.contact,
  };
}

async function gh(env, path, init) {
  const r = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/contents/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "uenit-forms", "X-GitHub-Api-Version": "2022-11-28", ...(init && init.headers) },
  });
  return r;
}

export async function save(env, { item, photo, cardId }, { file = FILE, dir = "img/portfolios", label = "Portfolio" } = {}) {
  const ref = env.GITHUB_BRANCH || "main";
  if (photo) {
    const path = `${dir}/${slug(item.name)}-${Date.now()}.jpg`;
    const r = await gh(env, path, { method: "PUT", body: JSON.stringify({ message: `${label} photo: ${item.name}`, content: photo, branch: ref }) });
    if (!r.ok) throw new Error("photo upload " + r.status);
    item.photo = "/" + path;
  }
  for (let t = 0; t < 2; t++) {
    const g = await gh(env, `${file}?ref=${ref}`);
    if (!g.ok) throw new Error("read " + g.status);
    const f = await g.json();
    const data = JSON.parse(unb64(f.content));
    data.items = Array.isArray(data.items) ? data.items : [];
    const key = (x) => `${String(x.name).toLowerCase()}|${String(x.category || "").toLowerCase()}`;
    if (data.items.some((x) => key(x) === key(item))) throw new Error("exists");
    data.items.push(item);
    const p = await gh(env, file, {
      method: "PUT",
      body: JSON.stringify({ message: `${label} request: ${item.name} (card ${cardId})`, content: b64(JSON.stringify(data, null, 2) + "\n"), sha: f.sha, branch: ref }),
    });
    if (p.ok) return;
    if (p.status !== 409 && p.status !== 422) throw new Error("write " + p.status);
  }
  throw new Error("busy");
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const ok = origin === new URL(req.url).origin || (env.ALLOWED_ORIGINS || "").split(",").map((x) => x.trim()).includes(origin);
    const cors = { "Access-Control-Allow-Origin": ok ? origin : "null", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" };
    const out = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", ...cors } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST" || !ok) return out({ ok: false, error: "Not allowed." }, 403);
    if (Number(req.headers.get("Content-Length") || 0) > 1500000) return out({ ok: false, error: "The request is too big." }, 413);
    let d;
    try { d = await req.json(); } catch { return out({ ok: false, error: "Bad request." }, 400); }
    const kind = d && typeof d === "object" ? d.kind : "";
    const alumni = kind === "alumni";
    const service = kind === "service";
    const c = service ? checkService(d) : alumni ? checkAlumni(d) : check(d);
    if (c.error) return out({ ok: false, error: c.error }, 400);
    try {
      if (service) {
        const item = buildService(c);
        await save(env, { item, photo: c.photo, cardId: "none" }, { file: SERVICES_FILE, dir: "img/services", label: "Service" });
      } else {
        const m = await lookup(env, c.cardId);
        if (!m) return out({ ok: false, error: "We do not find this card ID. Please check it." }, 400);
        const item = alumni ? buildAlumni(m, c) : build(m, c);
        const target = alumni ? { file: ALUMNI_FILE, dir: "img/alumni", label: "Alumni" } : undefined;
        await save(env, { item, photo: c.photo, cardId: c.cardId }, target);
      }
    } catch (e) {
      if (e.message === "exists") {
        return out({
          ok: false,
          error: service
            ? "This service is already listed. Write to uenitniger@gmail.com to change it."
            : alumni
              ? "An alumni profile already exists for this card. Write to uenitniger@gmail.com to change it."
              : "A portfolio already exists for this card. Write to uenitniger@gmail.com to change it.",
        }, 409);
      }
      console.log(service ? "service form:" : alumni ? "alumni form:" : "portfolio form:", e.message);
      return out({ ok: false, error: "We could not save your request. Please try again later." }, 502);
    }
    return out({ ok: true });
  },
};
