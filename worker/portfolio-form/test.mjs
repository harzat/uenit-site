// node worker/portfolio-form/test.mjs : checks the rules, the member lookup and the GitHub write with fakes
import w, { check, build, checkAlumni, buildAlumni, checkService, buildService, save } from "./index.js";
import assert from "node:assert";
const good = { cardId: "26gh04217", about: "Short text.", skills: ["a", "b"], instagram: "https://www.instagram.com/ada", linkedin: "https://www.linkedin.com/in/ada", website: "" };
assert.equal(check(good).cardId, "26GH04217");
assert.equal(check({ ...good, cardId: "x" }).error, "The card ID is not valid.");
assert.ok(check({ ...good, about: "" }).error);
assert.ok(check({ ...good, about: "w ".repeat(61) }).error.includes("60 words"));
assert.ok(check({ ...good, linkedin: "https://evil.com/x" }).error);
assert.ok(check({ ...good, instagram: "https://evil.com/x" }).error);
assert.ok(check({ ...good, website: "http://x.com" }).error);
assert.ok(check({ ...good, website2: "spam" }).error);
assert.ok(check({ ...good, photo: "data:image/png;base64,AAAA" }).error);
const item = build({ name: "NOUMOUTCHÈ", surname: "TRAORÉ", department: "ECONOMICS", university: "ANADOLU UNIVERSITY" }, check(good));
assert.deepEqual([item.consent, item.name, item.field, item.headline], [false, "Noumoutchè Traoré", "Economics", "Economics, Anadolu University"]);

let put, putUrl, members = { "26GH04217": { name: "ADA", surname: "LOVELACE", department: "LAW", university: "ANADOLU UNIVERSITY" } }, existing = [{ name: "Old" }];
globalThis.fetch = async (u, i) => {
  if (String(u).includes("/rest/v1/members")) { const code = new URL(u).searchParams.get("member_code").slice(3); return new Response(JSON.stringify(members[code] ? [members[code]] : [])); }
  if (!i || !i.method) return new Response(JSON.stringify({ sha: "s1", content: btoa(JSON.stringify({ intro: "x", items: existing })) }));
  putUrl = String(u); put = JSON.parse(i.body); return new Response("{}", { status: 200 });
};
const env = { GITHUB_TOKEN: "t", GITHUB_REPO: "o/r", SUPABASE_URL: "https://s", SUPABASE_SERVICE_ROLE_KEY: "k", ALLOWED_ORIGINS: "https://eskaf.org" };
const req = (o, body) => new Request("https://w/", { method: "POST", headers: { Origin: o, "Content-Type": "application/json" }, body: JSON.stringify(body) });
assert.equal((await w.fetch(req("https://evil.com", good), env)).status, 403);
assert.equal((await w.fetch(req("https://eskaf.org", { ...good, cardId: "26GH99999" }), env)).status, 400); // unknown card
const r = await w.fetch(req("https://eskaf.org", good), env);
assert.equal((await r.json()).ok, true);
const saved = JSON.parse(atob(put.content.replace(/\n/g, "")));
assert.equal(saved.items.length, 2); assert.equal(saved.items[1].consent, false); assert.equal(saved.items[1].name, "Ada Lovelace"); assert.equal(put.sha, "s1");
assert.ok(put.message.includes("26GH04217"));
existing = [{ name: "Ada Lovelace" }]; // same person again
assert.equal((await w.fetch(req("https://eskaf.org", good), env)).status, 409);

// Alumni checks, builder and save
const goodAlumni = { kind: "alumni", cardId: "26gh04217", field: "Economics", degree: "Master's", university: "", year: "2024", now: "Analyst, Istanbul", linkedin: "https://www.linkedin.com/in/ada" };
const checkedAlumni = checkAlumni(goodAlumni);
assert.equal(checkedAlumni.cardId, "26GH04217");
assert.equal(checkedAlumni.fields.field, "Economics");
assert.equal(checkedAlumni.fields.year, "2024");
assert.equal(checkAlumni({ ...goodAlumni, cardId: "x" }).error, "The card ID is not valid.");
assert.ok(checkAlumni({ ...goodAlumni, field: "" }).error);
assert.ok(checkAlumni({ ...goodAlumni, year: "1989" }).error);
assert.ok(checkAlumni({ ...goodAlumni, year: "2101" }).error);
assert.ok(checkAlumni({ ...goodAlumni, year: "202" }).error);
assert.ok(checkAlumni({ ...goodAlumni, linkedin: "https://evil.com/x" }).error);
assert.ok(checkAlumni({ ...goodAlumni, website2: "spam" }).error);
assert.equal(checkAlumni({ ...goodAlumni, helpWith: "  Master's applications, internships  " }).fields.helpWith, "Master's applications, internships");
assert.equal(checkAlumni({ ...goodAlumni, helpWith: "a".repeat(80) }).fields.helpWith, "a".repeat(60));
assert.equal(checkAlumni({ ...goodAlumni, helpWith: "   " }).fields.helpWith, "");

const alMinimal = buildAlumni(
  { name: "NOUMOUTCHÈ", surname: "TRAORÉ", department: "ECONOMICS", university: "ANADOLU UNIVERSITY" },
  checkAlumni({ cardId: "26gh04217", field: "Economics" })
);
assert.deepEqual(
  [alMinimal.consent, alMinimal.name, alMinimal.firstName, alMinimal.surname, alMinimal.field, alMinimal.university],
  [false, "Noumoutchè Traoré", "Noumoutchè", "Traoré", "Economics", "Anadolu University"]
);
assert.equal("degree" in alMinimal, false);
assert.equal("year" in alMinimal, false);
assert.equal("now" in alMinimal, false);
assert.equal("helpWith" in alMinimal, false);
assert.equal("linkedin" in alMinimal, false);

const alWithHelp = buildAlumni(
  members["26GH04217"],
  checkAlumni({ ...goodAlumni, helpWith: "  Master's applications, internships  " })
);
assert.equal(alWithHelp.helpWith, "Master's applications, internships");
assert.equal(Object.keys(alWithHelp).indexOf("helpWith"), Object.keys(alWithHelp).indexOf("now") + 1);
assert.equal(
  buildAlumni(members["26GH04217"], checkAlumni({ ...goodAlumni, helpWith: "a".repeat(80) })).helpWith,
  "a".repeat(60)
);
assert.equal(
  "helpWith" in buildAlumni(members["26GH04217"], checkAlumni({ ...goodAlumni, helpWith: "   " })),
  false
);

const alNoUni = buildAlumni(
  { name: "ADA", surname: "LOVELACE", department: "LAW", university: "" },
  checkAlumni({ cardId: "26gh04217", field: "Law" })
);
assert.equal("university" in alNoUni, false);

existing = [{ name: "Old" }];
put = null; putUrl = "";
await save(
  env,
  { item: buildAlumni(members["26GH04217"], checkedAlumni), photo: "", cardId: checkedAlumni.cardId },
  { file: "data/alumni/alumni.json", dir: "img/alumni", label: "Alumni" }
);
assert.ok(putUrl.endsWith("/contents/data/alumni/alumni.json"));
const savedAlumni = JSON.parse(atob(put.content.replace(/\n/g, "")));
assert.equal(savedAlumni.items.length, 2);
assert.equal(savedAlumni.items[1].consent, false);
assert.equal(savedAlumni.items[1].name, "Ada Lovelace");
assert.equal(savedAlumni.items[1].university, "Anadolu University");
assert.ok(put.message.includes("Alumni") && put.message.includes("26GH04217"));

put = null; putUrl = "";
const ra = await w.fetch(req("https://eskaf.org", goodAlumni), env);
assert.equal((await ra.json()).ok, true);
assert.ok(putUrl.endsWith("/contents/data/alumni/alumni.json"));
existing = [{ name: "Ada Lovelace" }];
const raDup = await w.fetch(req("https://eskaf.org", goodAlumni), env);
assert.equal(raDup.status, 409);
assert.ok((await raDup.json()).error.includes("An alumni profile already exists"));

// Service checks, builder and save
const goodService = {
  kind: "service",
  name: "Amina Braids",
  category: "Braids and hair",
  description: "Box braids and cornrows in Tepebasi, by appointment.",
  contactType: "whatsapp",
  contact: "+90 555 123 45 67",
  consent: true,
};
const checkedService = checkService(goodService);
assert.equal(checkedService.fields.name, "Amina Braids");
assert.equal(checkedService.fields.category, "Braids and hair");
assert.equal(checkedService.fields.contactType, "whatsapp");
assert.equal(checkedService.photo, "");
assert.ok(checkService({ ...goodService, contactType: "instagram", contact: "@aminabraids" }).fields);
assert.ok(checkService({ ...goodService, contactType: "email", contact: "amina@example.com" }).fields);
assert.ok(checkService({ ...goodService, contactType: "link", contact: "https://example.com" }).fields);
assert.ok(checkService({ ...goodService, website2: "spam" }).error);
assert.ok(checkService({ ...goodService, name: "A" }).error);
assert.ok(checkService({ ...goodService, name: "a".repeat(81) }).error);
assert.ok(checkService({ ...goodService, category: "Unknown" }).error);
assert.ok(checkService({ ...goodService, description: "Too short" }).error);
assert.ok(checkService({ ...goodService, description: "a".repeat(161) }).error);
assert.ok(checkService({ ...goodService, contactType: "phone" }).error);
assert.ok(checkService({ ...goodService, contact: "" }).error);
assert.ok(checkService({ ...goodService, contact: "a".repeat(121) }).error);
assert.ok(checkService({ ...goodService, contactType: "email", contact: "not-an-email" }).error);
assert.ok(checkService({ ...goodService, contactType: "link", contact: "http://example.com" }).error);
assert.ok(checkService({ ...goodService, contactType: "whatsapp", contact: "1234567" }).error);
assert.ok(checkService({ ...goodService, contactType: "whatsapp", contact: "1234567890123456" }).error);
assert.ok(checkService({ ...goodService, consent: false }).error);
assert.ok(checkService({ ...goodService, consent: undefined }).error);
assert.ok(checkService({ ...goodService, photo: "data:image/png;base64,AAAA" }).error);

const builtService = buildService(checkedService);
assert.deepEqual(builtService, {
  approved: false,
  name: "Amina Braids",
  category: "Braids and hair",
  description: "Box braids and cornrows in Tepebasi, by appointment.",
  contactType: "whatsapp",
  contact: "+90 555 123 45 67",
});

existing = [{ name: "Amina Braids", category: "African food" }]; // same person, different category is allowed
put = null; putUrl = "";
const rs = await w.fetch(req("https://eskaf.org", goodService), env);
assert.equal((await rs.json()).ok, true);
assert.ok(putUrl.endsWith("/contents/data/services/services.json"));
const savedService = JSON.parse(atob(put.content.replace(/\n/g, "")));
assert.equal(savedService.items.length, 2);
assert.equal(savedService.items[1].approved, false);
assert.equal(savedService.items[1].name, "Amina Braids");
assert.ok(put.message.includes("Service") && put.message.includes("card none"));

existing = [{ name: "Amina Braids", category: "Braids and hair" }]; // same name + same category is rejected
const rsDup = await w.fetch(req("https://eskaf.org", goodService), env);
assert.equal(rsDup.status, 409);
assert.equal((await rsDup.json()).error, "This service is already listed. Write to info@eskaf.org to change it.");

console.log("worker tests ok");
