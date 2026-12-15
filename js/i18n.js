// Site languages: French (default) and Turkish for the fixed texts.
// data/i18n/fr.json and tr.json map base texts to their translations.
// The official name is marked translate="no" so browser translation never changes it.
(function () {
  var LANGS = ["fr", "tr"], KEY = "uenit-lang", NAME = "Union des Étudiants Nigériens en Turquie";
  var root = document.documentElement, lang = null, dict = null;
  try { lang = localStorage.getItem(KEY); } catch (e) {}
  if (LANGS.indexOf(lang) < 0) {
    var b = (navigator.language || "fr").slice(0, 2).toLowerCase();
    lang = b === "tr" ? "tr" : "fr";
  }
  // edit mode (js/edit.js): open a page with ?edit; it stays on while the editor browses in the same tab
  window.uenitLang = lang;
  var editing = /[?&]edit\b/.test(location.search);
  try { editing = editing || !!sessionStorage.getItem("uenit-edit-token"); } catch (e) {}
  if (editing) { var es = document.createElement("script"); es.src = "/js/edit.js?v=4"; es.defer = true; document.head.appendChild(es); }

  // language menu next to the theme button
  var sel = document.createElement("select");
  sel.className = "lang-sel"; sel.setAttribute("aria-label", "Language"); sel.setAttribute("translate", "no");
  LANGS.forEach(function (l) { var o = document.createElement("option"); o.value = l; o.textContent = l.toUpperCase(); sel.appendChild(o); });
  sel.value = lang;
  var theme = document.getElementById("theme");
  if (theme) theme.parentNode.insertBefore(sel, theme);
  sel.addEventListener("change", function () { try { localStorage.setItem(KEY, sel.value); } catch (e) {} location.reload(); });

  var SKIP = "script,style,noscript,svg,select,[translate=no],#artBody";
  function tr(text) {
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text), k = m[2].replace(/\s+/g, " ");
    return dict && dict[k] ? m[1] + dict[k] + m[3] : null;
  }
  function protect(n) { // wrap the official name so browsers do not translate it
    var i = n.nodeValue.indexOf(NAME), par = n.parentNode;
    if (i < 0) {
      if (/Nigériens|Turquie/.test(n.nodeValue) && par && par.textContent.replace(/\s+/g, "").indexOf(NAME.replace(/ /g, "")) >= 0 && par.textContent.length < NAME.length + 40) par.setAttribute("translate", "no");
      return;
    }
    var rest = n.splitText(i), after = rest.splitText(NAME.length), span = document.createElement("span");
    span.setAttribute("translate", "no"); rest.parentNode.replaceChild(span, rest); span.appendChild(rest);
    protect(after);
  }
  function walk(el) {
    if (el.nodeType === 3) el = el.parentNode;
    if (!el || el.nodeType !== 1 || el.closest(SKIP)) return;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), list = [], n;
    while ((n = w.nextNode())) if (!n.parentNode.closest(SKIP)) list.push(n);
    list.forEach(function (t) { var v = tr(t.nodeValue); if (v) t.nodeValue = v; protect(t); });
    if (!dict) return;
    [el].concat([].slice.call(el.querySelectorAll("[placeholder],[aria-label],[title],img[alt]"))).forEach(function (e) {
      ["placeholder", "aria-label", "title", "alt"].forEach(function (a) { var v = e.getAttribute && e.getAttribute(a); if (v && dict[v.trim()]) e.setAttribute(a, dict[v.trim()]); });
    });
  }
  function start() {
    walk(document.body);
    if (dict && dict[document.title]) document.title = dict[document.title];
    // texts added later by the page scripts (data from the admin)
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { [].forEach.call(m.addedNodes, walk); });
      if (dict && dict[document.title]) document.title = dict[document.title];
    }).observe(document.body, { childList: true, subtree: true });
  }
  root.lang = lang;
  fetch("/data/i18n/" + lang + ".json?v=1").then(function (r) { return r.json(); })
    .then(function (d) { dict = d; }).catch(function () {}).then(start);
})();
