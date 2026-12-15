// Edit mode: change texts and photos directly on the page, then publish them to GitHub.
// Open any page with ?edit. Sign-in uses the same GitHub OAuth App as /admin
// (worker/oauth.js); only accounts with write access to the repo can publish.
// How it works: every text shown on the site comes from a data/*.json file. This script loads those files,
// finds the element whose text equals a value of a file, and remembers where that value lives (file + path).
// In French or Turkish the page shows translations from data/i18n/<lang>.json: editing there changes the
// translation only, never the English text. A changed English text shows in English on FR/TR until translated.
// shortcut: the same text used in two places of a file changes in both; lists (add/remove/reorder) stay in /admin.
(function () {
  if (window.uenitEditOn) return; // loaded once per page
  window.uenitEditOn = true;
  var REPO = "harzat/uenit-site", API = "https://api.github.com/repos/" + REPO, TOKEN_KEY = "uenit-edit-token";
  var LANG = window.uenitLang || "fr", branch = "main", token = null;
  try { token = sessionStorage.getItem(TOKEN_KEY); } catch (e) {}
  var changes = []; // { refs:[{file,path}], value, el }
  var uploads = {}; // repo path -> base64 content, sent at publish time

  // ---------- small helpers ----------
  var norm = function (s) { return String(s).replace(/\s+/g, ""); };
  var b64 = function (s) { var b = ""; new TextEncoder().encode(s).forEach(function (c) { b += String.fromCharCode(c); }); return btoa(b); };
  var unb64 = function (s) { var bin = atob(s.replace(/\n/g, "")), a = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new TextDecoder().decode(a); };
  function gh(path, init) {
    init = init || {};
    init.headers = Object.assign({ Authorization: "Bearer " + token, Accept: "application/vnd.github+json" }, init.headers || {});
    return fetch(API + path, init).then(function (r) { if (!r.ok) throw new Error("GitHub " + r.status); return r.json(); });
  }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  // ---------- styles ----------
  var css = el("style");
  css.textContent =
    "[data-ed]{outline:2px dashed rgba(37,99,235,.55);outline-offset:3px;cursor:text;border-radius:2px}" +
    "[data-ed]:hover{outline-color:#2563eb}[data-ed][contenteditable]{outline:2px solid #2563eb;background:rgba(37,99,235,.08)}" +
    "[data-ed].ed-done{outline-color:#16a34a}img[data-ed]{cursor:pointer}" +
    ".ed-bar{position:fixed;z-index:99999;left:50%;bottom:16px;transform:translateX(-50%);display:flex;gap:8px;align-items:center;" +
    "background:#111;color:#fff;font:15px/1.3 system-ui,sans-serif;padding:10px 12px;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.3);width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box}" +
    ".ed-bar button{font:inherit;border:0;border-radius:10px;padding:10px 14px;min-height:44px;cursor:pointer;background:#333;color:#fff}" +
    ".ed-bar button.main{background:#2563eb}.ed-bar button:disabled{opacity:.5;cursor:default}.ed-bar .msg{padding:0 6px;flex:1 1 auto;min-width:0;font-size:14px}";
  document.head.appendChild(css);

  // ---------- bottom bar ----------
  var bar = el("div", "ed-bar"), msg = el("span", "msg"), pub = el("button", "main", "Publish"), quit = el("button", "", "Exit");
  bar.setAttribute("translate", "no"); bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Edit mode");
  bar.append(msg, pub, quit);
  function say(t) { msg.textContent = t; }
  function count() { var n = changes.length + Object.keys(uploads).length; pub.disabled = !n; say(n ? n + " change(s) not published" : "Edit mode: click a text or a photo"); }
  quit.onclick = function () {
    if ((changes.length || Object.keys(uploads).length) && !confirm("Leave without publishing your changes?")) return;
    try { sessionStorage.removeItem(TOKEN_KEY); } catch (e) {}
    location.href = location.pathname;
  };

  // ---------- sign-in (same hand-shake as Decap/Sveltia, see worker/oauth.js) ----------
  function signIn() {
    var b = el("button", "main", "Sign in with GitHub to edit");
    bar.replaceChildren(b, quit); document.body.appendChild(bar);
    b.onclick = function () {
      var w = window.open("/api/auth?provider=github", "uenit-auth", "width=600,height=700");
      window.addEventListener("message", function on(e) {
        if (e.origin !== location.origin || typeof e.data !== "string") return;
        if (e.data === "authorizing:github") return w && w.postMessage(e.data, e.origin);
        var m = /^authorization:github:(success|error):([\s\S]*)$/.exec(e.data);
        if (!m) return;
        window.removeEventListener("message", on);
        var d = JSON.parse(m[2]);
        if (m[1] !== "success" || !d.token) return alert(d.message || "Sign-in failed.");
        token = d.token;
        try { sessionStorage.setItem(TOKEN_KEY, token); } catch (err) {}
        bar.replaceChildren(msg, pub, quit); start();
      });
    };
  }

  // ---------- index: text value -> where it lives ----------
  var index = {}; // norm(text) -> { refs:[{file,path}], raw }
  function add(text, ref) {
    if (typeof text !== "string" || text.trim().length < 2) return;
    var k = norm(text); (index[k] = index[k] || { refs: [], raw: text }).refs.push(ref);
  }
  function walkJSON(v, file, path) {
    if (typeof v === "string") return add(v, { file: file, path: path });
    if (v && typeof v === "object") Object.keys(v).forEach(function (k) { walkJSON(v[k], file, path.concat(Array.isArray(v) ? +k : k)); });
  }
  function load() {
    return fetch("/admin/config.yml", { cache: "no-cache" }).then(function (r) { return r.text(); }).then(function (y) {
      var m = /^\s*branch:\s*([\w.\/-]+)/m.exec(y); if (m) branch = m[1];
      return gh("/git/trees/" + encodeURIComponent(branch) + "?recursive=1");
    }).then(function (t) {
      var files = t.tree.map(function (x) { return x.path; }).filter(function (p) { return /^data\/.+\.json$/.test(p) && !/^data\/i18n\//.test(p); });
      var jobs = files.map(function (f) { return fetch("/" + f, { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (d) { walkJSON(d, f, []); }).catch(function () {}); });
      if (LANG !== "en") jobs.push(fetch("/data/i18n/" + LANG + ".json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (d) { dict = d; }));
      return Promise.all(jobs);
    });
  }
  var dict = null; // translations of the shown language (fr/tr)

  // In fr/tr, a shown text is either a translation (edit that translation) or an untranslated English text
  // (add its translation). Either way only data/i18n/<lang>.json changes.
  function refsFor(text) {
    var k = norm(text);
    if (LANG === "en") return index[k] ? index[k].refs : null;
    if (!dict) return null;
    for (var en in dict) if (norm(dict[en]) === k) return [{ file: "data/i18n/" + LANG + ".json", path: [en] }];
    if (index[k]) return [{ file: "data/i18n/" + LANG + ".json", path: [index[k].raw.replace(/\s+/g, " ").trim()] }];
    return null;
  }

  // ---------- mark editable elements ----------
  var SKIP = "script,style,noscript,select,option,.ed-bar,[data-ed]";
  function textOf(e) { // keeps line breaks written as <br>
    var s = ""; e.childNodes.forEach(function (c) { s += c.nodeName === "BR" ? "\n" : c.nodeType === 3 ? c.nodeValue : textOf(c); }); return s;
  }
  function mark(root) {
    if (!root || root.nodeType !== 1 || root.closest(".ed-bar")) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), seen = [], n;
    while ((n = w.nextNode())) {
      var p = n.parentElement; if (!p || seen.indexOf(p) >= 0 || p.closest(SKIP) || !n.nodeValue.trim()) continue;
      seen.push(p);
      // the smallest element whose whole text is a stored value (span inside a heading, the heading itself...)
      for (var e = p, up = 0; e && e !== document.body && up < 3; e = e.parentElement, up++) {
        if (e.querySelector("img,video,input,textarea,select")) break;
        var refs = refsFor(textOf(e));
        if (refs) { e.dataset.ed = ""; e._ed = refs; break; }
      }
    }
    root.querySelectorAll("img").forEach(function (img) {
      if (img.dataset.ed != null || img.closest(".ed-bar")) return;
      var src = img.getAttribute("src") || ""; if (/^(https?:|data:)/.test(src)) return;
      var hit = index[norm("/" + src.replace(/^\.?\//, ""))] || index[norm(src)];
      if (hit) { img.dataset.ed = ""; img._ed = hit.refs; }
    });
  }

  // ---------- editing ----------
  function onClick(e) {
    var t = e.target.closest("[data-ed]");
    if (!t) { if (e.target.closest("a") && !e.target.closest(".ed-bar")) e.preventDefault(); return; } // no navigation while editing
    e.preventDefault(); e.stopPropagation();
    t._ed = narrow(t);
    if (t._ed.some(function (r) { return r.file !== t._ed[0].file; })) { say("This text is used on several pages: change it in /admin."); return; }
    if (t.tagName === "IMG") return pickPhoto(t);
    if (t.isContentEditable) return;
    var before = textOf(t);
    try { t.contentEditable = "plaintext-only"; } catch (err) { t.contentEditable = "true"; }
    if (!t.isContentEditable) t.contentEditable = "true";
    t.focus();
    t.addEventListener("keydown", function key(k) { if (k.key === "Escape") { t.textContent = before; t.blur(); } if (k.key === "Enter" && !k.shiftKey && !/^H[1-6]$/.test(t.tagName) && t.tagName !== "P") { k.preventDefault(); t.blur(); } });
    t.addEventListener("blur", function done() {
      t.removeEventListener("blur", done); t.removeAttribute("contenteditable");
      var now = textOf(t).replace(/\u00a0/g, " ").trim(); // textContent, not innerText: CSS uppercase must not be saved
      if (!now || norm(now) === norm(before)) { if (!now) t.textContent = before; return; }
      changes = changes.filter(function (c) { return c.el !== t; });
      changes.push({ el: t, refs: t._ed, value: now, old: before });
      t.classList.add("ed-done"); count();
    });
  }
  // A text used in several places ("Join UENIT" on several pages) must change only where it
  // was clicked: keep the place that shares the longest path with its neighbours (same file, same slide...).
  function narrow(t) {
    if (t._ed.length < 2) return t._ed;
    for (var box = t.parentElement, up = 0; box && up < 5; box = box.parentElement, up++) {
      var near = [].filter.call(box.querySelectorAll("[data-ed]"), function (n) { return n !== t && n._ed && n._ed.length === 1; });
      if (!near.length) continue;
      var best = -1, keep = [];
      t._ed.forEach(function (r) {
        var s = 0;
        near.forEach(function (n) {
          var o = n._ed[0]; if (o.file !== r.file) return;
          for (var i = 0; i < Math.min(o.path.length, r.path.length) && o.path[i] === r.path[i]; i++);
          s = Math.max(s, i + 1);
        });
        if (s > best) { best = s; keep = [r]; } else if (s === best) keep.push(r);
      });
      return best > 0 ? keep : t._ed; // only the closest neighbours count
    }
    return t._ed;
  }
  function pickPhoto(img) {
    var inp = el("input"); inp.type = "file"; inp.accept = "image/jpeg,image/png,image/webp";
    inp.onchange = function () {
      var f = inp.files[0]; if (!f) return;
      if (f.size > 3 * 1024 * 1024) return alert("This photo is too big (max 3 MB). Please make it smaller first.");
      var name = f.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+/, ""), path = "img/uploads/" + Date.now().toString(36) + "-" + name;
      var r = new FileReader();
      r.onload = function () {
        uploads[path] = String(r.result).split(",")[1];
        img.src = r.result; img.removeAttribute("srcset"); img.classList.add("ed-done");
        changes = changes.filter(function (c) { return c.el !== img; });
        changes.push({ el: img, refs: img._ed, value: "/" + path });
        count();
      };
      r.readAsDataURL(f);
    };
    inp.click();
  }

  // ---------- publish ----------
  function setAt(obj, path, v) { var o = obj; for (var i = 0; i < path.length - 1; i++) o = o[path[i]]; o[path[path.length - 1]] = v; }
  function publish() {
    pub.disabled = true; say("Publishing...");
    var byFile = {};
    changes.forEach(function (c) { c.refs.forEach(function (r) { (byFile[r.file] = byFile[r.file] || []).push({ path: r.path, value: c.value }); }); });
    var q = Object.keys(uploads).map(function (p) {
      return function () { return gh("/contents/" + p, { method: "PUT", body: JSON.stringify({ message: "Photo from the site editor", content: uploads[p], branch: branch }) }); };
    });
    Object.keys(byFile).forEach(function (file) {
      q.push(function () {
        return gh("/contents/" + file + "?ref=" + encodeURIComponent(branch)).then(function (cur) {
          var raw = unb64(cur.content), d = JSON.parse(raw), touched = false;
          byFile[file].forEach(function (op) {
            setAt(d, op.path, op.value); touched = true;
          });
          if (!touched) return;
          var out = JSON.stringify(d, null, 2) + (raw.slice(-1) === "\n" ? "\n" : "");
          return gh("/contents/" + file, { method: "PUT", body: JSON.stringify({ message: "Edit " + file + " from the site editor", content: b64(out), sha: cur.sha, branch: branch }) });
        });
      });
    });
    // one file after the other: GitHub refuses parallel commits on the same branch
    q.reduce(function (p, job) { return p.then(job); }, Promise.resolve()).then(function () {
      var en = LANG === "en" && changes.some(function (c) { return c.el.tagName !== "IMG"; });
      changes = []; uploads = {};
      document.querySelectorAll(".ed-done").forEach(function (e) { e.classList.remove("ed-done"); });
      pub.disabled = true; say("Published. The site updates in 1 to 2 minutes." + (en ? " New English texts show in English on FR and TR until you translate them there." : ""));
    }).catch(function (err) {
      pub.disabled = false;
      say("Not published (" + err.message + "). Nothing was lost: try again.");
    });
  }
  pub.onclick = publish;
  window.addEventListener("beforeunload", function (e) { if (changes.length || Object.keys(uploads).length) { e.preventDefault(); e.returnValue = ""; } });

  // ---------- start ----------
  function start() {
    document.body.appendChild(bar); say("Loading...");
    gh("").then(function (repo) { if (!repo.permissions || !repo.permissions.push) { say("This GitHub account cannot edit the site."); pub.disabled = true; } }).catch(function () {});
    load().then(function () {
      mark(document.body); count();
      new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) mark(n); else if (n.parentElement) mark(n.parentElement); }); }); })
        .observe(document.body, { childList: true, subtree: true });
      document.addEventListener("click", onClick, true);
    }).catch(function (err) {
      if (/401/.test(err.message)) { try { sessionStorage.removeItem(TOKEN_KEY); } catch (e) {} return signIn(); }
      say("Could not load the site data (" + err.message + ").");
    });
  }
  if (token) start(); else signIn();
})();
