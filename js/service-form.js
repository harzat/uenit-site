// "Offer a service" form: checks the fields, shrinks the photo, sends the request to the form Worker.
(function () {
  // Address of the form Worker (worker/portfolio-form). Empty until the Worker is online.
  // same Worker as the site; empty on a local test server (python http.server has no /api)
  var ENDPOINT = /^(localhost|127.0.0.1)$/.test(location.hostname) ? "" : "/api/forms";
  var CATS = ["Braids and hair", "Barber", "Makeup and nails", "Fashion and tailoring", "Photo and video", "Design", "Music and DJ", "Event planning", "African food", "Cakes and pastries", "African products", "Tutoring and lessons", "Translation", "Jobs and CV", "Paperwork help", "IT and phone repair", "Moving and transport", "Cleaning", "Other"];
  var TYPES = ["whatsapp", "instagram", "email", "link"];
  var f = document.getElementById("svReq");
  if (!f) return;
  var msg = document.getElementById("rqMsg");
  var say = function (t, bad) { msg.textContent = t; msg.className = "pf-msg" + (bad ? " bad" : " ok"); };

  // JPG/PNG -> JPEG, 900 px tall at most (keeps the request small)
  function shrink(file) {
    return new Promise(function (ok, no) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, 900 / img.height, 720 / img.width), c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = function () { URL.revokeObjectURL(url); no(new Error("photo")); };
      img.src = url;
    });
  }

  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = f.name.value.trim();
    var category = f.category.value.trim();
    var description = f.description.value.trim();
    var contactType = f.contactType.value.trim();
    var contact = f.contact.value.trim();
    if (!name || !category || !description || !contactType || !contact) return say("Please fill the fields marked *.", true);
    if (name.length < 2 || name.length > 80) return say("Your name must be between 2 and 80 characters.", true);
    if (CATS.indexOf(category) === -1) return say("Please choose a valid category.", true);
    if (description.length < 10 || description.length > 160) return say("Your description must be between 10 and 160 characters.", true);
    if (TYPES.indexOf(contactType) === -1) return say("Please choose a valid contact type.", true);
    if (contact.length > 120) return say("Your contact is too long: 120 characters at most.", true);
    if (contactType === "email" && contact.indexOf("@") === -1) return say("Please enter a valid e-mail address.", true);
    if (contactType === "link" && contact.indexOf("https://") !== 0) return say("The website link must start with https://.", true);
    if (contactType === "whatsapp") {
      var digits = contact.replace(/\D/g, "");
      if (digits.length < 8 || digits.length > 15) return say("Please enter a valid WhatsApp number (8 to 15 digits).", true);
    }
    if (!f.consent.checked) return say("Please tick the box to agree.", true);
    var file = f.photo.files[0];
    if (file && file.size > 8 * 1024 * 1024) return say("The photo is too big (8 MB at most).", true);
    var data = {
      kind: "service", name: name, category: category, description: description,
      contactType: contactType, contact: contact, consent: true, website2: f.website2.value
    };
    var btn = f.querySelector("button[type=submit]"); btn.disabled = true; say("Sending...", false);
    (file ? shrink(file) : Promise.resolve("")).then(function (photo) {
      data.photo = photo;
      if (!ENDPOINT) {
        // not online yet: on a test machine show the result, anywhere else say so
        if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return { ok: true, test: true };
        throw new Error("offline");
      }
      return fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }).then(function (r) { return r.json(); });
    }).then(function (r) {
      if (!r.ok) throw new Error(r.error || "failed");
      f.reset();
      say(r.test ? "Test mode: nothing was sent. When the site is online, your request goes to the board." : "Thank you. We check your request and your service will appear on the Services page.", false);
    }).catch(function (err) {
      say(err.message === "offline" ? "This form is not online yet. Please try again later or write to uenitniger@gmail.com." : (err.message === "photo" ? "We could not read this photo. Try another JPG or PNG." : "Sorry, something went wrong. " + (err.message && err.message !== "failed" ? err.message + " " : "") + "Please try again."), true);
    }).then(function () { btn.disabled = false; });
  });
})();
