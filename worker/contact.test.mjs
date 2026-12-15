// node worker/contact.test.mjs : checks the contact form rules and the e-mail it builds
import assert from "node:assert";
import { checkContact, buildMime } from "./contact.js";
const fd = (o) => { const f = new FormData(); for (const k in o) f.set(k, o[k]); return f; };
const good = { name: "Ada\r\nBcc: x@evil.com", email: "ada@example.com", phone: "", message: "Merhaba, çok güzel." };
assert.equal(checkContact(fd({ ...good, website: "spam" })).error, "spam");
assert.ok(checkContact(fd({ ...good, email: "nope" })).error);
assert.ok(checkContact(fd({ ...good, message: " " })).error);
const c = checkContact(fd(good));
assert.equal(c.fields.name, "Ada Bcc: x@evil.com"); // no header injection: one line
const mime = buildMime(c.fields, "website@eskaf.org", "to@example.com");
const [head, body] = mime.split("\r\n\r\n");
assert.equal(head.split("\r\n").filter((l) => l.startsWith("Bcc")).length, 0);
assert.ok(head.includes("Reply-To: <ada@example.com>"));
assert.ok(Buffer.from(body.replace(/\r\n/g, ""), "base64").toString().includes("çok güzel"));
console.log("contact OK");
