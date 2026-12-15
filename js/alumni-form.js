// "Join the alumni" form: checks the fields, shrinks the photo, sends the request to the form Worker.
(function () {
  // Address of the form Worker (worker/portfolio-form). Empty until the Worker is online.
  // same Worker as the site; empty on a local test server (python http.server has no /api)
  var ENDPOINT = /^(localhost|127.0.0.1)$/.test(location.hostname) ? "" : "/api/forms";
  var f = document.getElementById("alReq");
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
    var card = f.cardId.value.trim().toUpperCase();
    var field = f.field.value.trim();
    var degree = f.degree.value.trim();
    var university = f.university.value.trim();
    var year = f.year.value.trim();
    var now = f.now.value.trim();
    var helpWith = f.helpWith.value.trim();
    var linkedin = f.linkedin.value.trim();
    if (!field) return say("Please fill the fields marked *.", true);
    if (!/^\d{2}[A-Z]{2}\d{5}$/.test(card)) return say("The card ID looks like 26GH04217 (2 digits, 2 letters, 5 digits).", true);
    if (field.length > 40) return say("The field is too long: 40 characters at most.", true);
    if (degree.length > 40) return say("The degree is too long: 40 characters at most.", true);
    if (university.length > 60) return say("The university is too long: 60 characters at most.", true);
    if (year && (!/^\d{4}$/.test(year) || Number(year) < 1990 || Number(year) > 2100)) return say("The graduation year must be 4 digits between 1990 and 2100.", true);
    if (now.length > 60) return say("The Now field is too long: 60 characters at most.", true);
    if (helpWith.length > 60) return say("The Can help with field is too long: 60 characters at most.", true);
    if (!f.consent.checked) return say("Please tick the box to agree.", true);
    var file = f.photo.files[0];
    if (file && file.size > 8 * 1024 * 1024) return say("The photo is too big (8 MB at most).", true);
    var data = {
      kind: "alumni", cardId: card, field: field, degree: degree, university: university,
      year: year, now: now, helpWith: helpWith, linkedin: linkedin, website2: f.website2.value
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
      say(r.test ? "Test mode: nothing was sent. When the site is online, your request goes to the board." : "Thank you. We check your request and your profile will appear on the Alumni page.", false);
    }).catch(function (err) {
      say(err.message === "offline" ? "This form is not online yet. Please try again later or write to uenitniger@gmail.com." : (err.message === "photo" ? "We could not read this photo. Try another JPG or PNG." : "Sorry, something went wrong. " + (err.message && err.message !== "failed" ? err.message + " " : "") + "Please try again."), true);
    }).then(function () { btn.disabled = false; });
  });
})();
