// UENIT site script: theme, mobile menu, and data-driven blocks.
(function () {
  var root = document.documentElement;

  // theme: light by default in HTML, dark available via toggle and remembered
  var saved = null;
  try { saved = localStorage.getItem("uenit-theme"); } catch (e) {}
  if (saved === "light" || saved === "dark") root.setAttribute("data-theme", saved);
  var tbtn = document.getElementById("theme");
  var ICON = 'width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
  var MOON = '<svg ' + ICON + '><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/></svg>';
  var SUN = '<svg ' + ICON + '><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  function paint() { var s = root.getAttribute("data-theme") === "dark" ? SUN : MOON; tbtn.innerHTML = s; var st = document.getElementById("sheetTheme"); if (st) st.innerHTML = s; }
  paint();
  tbtn.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("uenit-theme", next); } catch (e) {}
    paint();
  });

  // mobile menu: a drawer from the left, closed by the X, the dimmed page, Escape or a link
  var burger = document.getElementById("burger"), sheet = document.getElementById("sheet"), scrim = document.getElementById("scrim");
  var sheetTheme = document.getElementById("sheetTheme");
  function setMenu(open) {
    sheet.classList.toggle("open", open); scrim.hidden = !open;
    sheet.setAttribute("aria-hidden", open ? "false" : "true");
    burger.setAttribute("aria-expanded", open);
    document.body.style.overflow = open ? "hidden" : "";
    if (open) document.getElementById("sheetClose").focus();
  }
  burger.addEventListener("click", function () { setMenu(true); });
  document.getElementById("sheetClose").addEventListener("click", function () { setMenu(false); burger.focus(); });
  scrim.addEventListener("click", function () { setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && sheet.classList.contains("open")) { setMenu(false); burger.focus(); } });
  sheet.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  sheetTheme.addEventListener("click", function () { tbtn.click(); });

  // hero: hover (or focus, or tap) a photo to bring its slide, with its own text, over the video
  function initHero() {
  var stage = document.getElementById("stage"); if (!stage) return;
  var slides = [].slice.call(stage.querySelectorAll(".slide"));
  var thumbs = document.getElementById("thumbs"), pinned = 0;
  var videos = slides.map(function (s) { return s.querySelector("video"); }); // one optional video per slide
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still) videos.forEach(function (v) { if (v) { v.removeAttribute("autoplay"); v.pause(); } });
  function show(n) {
    slides.forEach(function (s, i) {
      s.classList.toggle("on", i === n);
      s.setAttribute("aria-hidden", i === n ? "false" : "true");
      [].forEach.call(s.querySelectorAll("a"), function (a) { a.tabIndex = i === n ? 0 : -1; });
    });
    [].forEach.call(thumbs.children, function (b, i) { b.classList.toggle("on", i === n); });
    if (!still) videos.forEach(function (v, i) { if (!v) return; if (i === n) { v.preload = "auto"; v.play().catch(function () {}); } else v.pause(); });
  }
  [].forEach.call(thumbs.children, function (b, i) {
    b.addEventListener("mouseenter", function () { show(i); });
    b.addEventListener("focus", function () { show(i); });
    b.addEventListener("click", function () { pinned = i; show(i); });
  });
  thumbs.addEventListener("mouseleave", function () { show(pinned); });
  thumbs.addEventListener("focusout", function () { show(pinned); });
  var x0 = null;
  stage.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) { pinned = (pinned + (dx < 0 ? 1 : slides.length - 1)) % slides.length; show(pinned); }
  });
  show(0);
  // slideshow: next slide every 6 s, paused while the pointer or focus is on the banner, and for reduced motion
  var timer = null;
  function stop() { clearInterval(timer); timer = null; }
  function start() {
    if (still || slides.length < 2 || timer) return;
    timer = setInterval(function () { if (!document.hidden && !window.uenitEditOn) { pinned = (pinned + 1) % slides.length; show(pinned); } }, 6000);
  }
  stage.addEventListener("mouseenter", stop);
  stage.addEventListener("focusin", stop);
  stage.addEventListener("mouseleave", function () { stop(); start(); });
  stage.addEventListener("focusout", function () { stop(); start(); });
  stage.addEventListener("touchend", function () { stop(); start(); }, { passive: true });
  start();
  }
  getJSON("data/home/hero.json").then(function (d) {
    var stage = document.getElementById("stage"), slides = ((d && d.slides) || []).filter(function (s) { return s.title && (s.image || s.video); });
    if (!stage || !slides.length) return;
    [].slice.call(stage.querySelectorAll(".slide")).forEach(function (s) { s.remove(); });
    var thumbs = document.getElementById("thumbs"); thumbs.innerHTML = "";
    var POS = { top: "center 20%", center: "center", lower: "center 62%", bottom: "center 85%" };
    slides.forEach(function (s, i) {
      var sl = el("div", "slide" + (i ? "" : " on")); sl.dataset.i = i; if (i) sl.setAttribute("aria-hidden", "true");
      var bg;
      if (s.video) {
        bg = el("video", "bg"); bg.muted = true; bg.loop = true; bg.playsInline = true; bg.autoplay = !i; bg.preload = i ? "none" : "auto";
        if (s.image) bg.poster = rel(s.image); bg.setAttribute("aria-hidden", "true");
        var so = el("source"); so.src = rel(s.video); so.type = "video/mp4"; bg.appendChild(so);
      } else { bg = el("img", "bg"); bg.src = rel(s.image); bg.alt = ""; if (i) bg.loading = "lazy"; }
      bg.style.objectPosition = POS[s.focus] || "center";
      sl.appendChild(bg);
      var copy = el("div", "copy"), hl = el(i ? "h2" : "h1", "hl");
      s.title.split("\n").forEach(function (line, k) { if (k) hl.appendChild(el("br")); hl.appendChild(document.createTextNode(line)); });
      copy.appendChild(hl);
      if (s.tagline) copy.appendChild(el("p", "tagline", s.tagline));
      if (s.text) copy.appendChild(el("p", "lead", s.text));
      var cta = el("div", "cta");
      if (s.button1Label && s.button1Link) { var b1 = el("a", "btn primary", s.button1Label); b1.href = s.button1Link; cta.appendChild(b1); }
      if (s.button2Label && s.button2Link) { var b2 = el("a", "btn glass", s.button2Label); b2.href = s.button2Link; cta.appendChild(b2); }
      if (cta.children.length) copy.appendChild(cta);
      sl.appendChild(copy);
      stage.insertBefore(sl, stage.querySelector(".shade"));
      var tb = el("button"); tb.type = "button"; tb.setAttribute("aria-label", s.title.replace("\n", " "));
      var ti = el("img"); ti.src = rel(s.thumb || s.image); ti.alt = ""; ti.width = 64; ti.height = 64; tb.appendChild(ti); thumbs.appendChild(tb);
    });
  }).catch(function () {}).then(initHero);

  // helpers (text goes through textContent, never innerHTML, because the data comes from the CMS)
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  // posters and portrait photos: show the whole picture on a blurred copy of itself instead of cropping it
  function fitImg(wrap, img) {
    function check() {
      if (img.naturalWidth && img.naturalWidth / img.naturalHeight < 1.3) {
        wrap.classList.add("contain"); wrap.style.setProperty("--bg", 'url("' + img.src + '")');
      }
    }
    if (img.complete) check(); else img.addEventListener("load", check);
  }
  function rel(p) { return (p || "").replace(/^\//, ""); }
  // icons the board can pick in the admin (same drawings as before)
  var PICK = {
    // three drawings taken from the member portal (owner 2026-12-08)
    student: '<path d="m3 9 9-4 9 4-9 4z"/><path d="M7 11v4.5c0 1 2.2 2.5 5 2.5s5-1.5 5-2.5V11M21 9v5"/>',
    document: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    member: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.7 7L4 20l1.1-4.2A8 8 0 1 1 21 12z"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
    book: '<path d="M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2zM22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z"/>',
    star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.1 1.2 6L12 16.4 6.6 19.4l1.2-6L3.3 9.3l6.1-.7z"/>',
    people: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4"/>',
    film: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 12h18M3 7.5h4M3 16.5h4M17 7.5h4M17 16.5h4"/>',
    building: '<path d="M2 10l10-7 10 7M5 21V10M19 21V10M9 21v-7M15 21v-7M3 21h18"/>',
    check: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>'
  };
  function pickIcon(name, size) {
    var s = el("span", "svc-ico");
    s.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (PICK[name] || PICK.star) + "</svg>";
    return s;
  }
  function getJSON(u) { return fetch(u, { cache: "no-cache" }).then(function (r) { return r.json(); }); }
  function items(raw) { return Array.isArray(raw) ? raw : (raw && raw.items) || []; }

  // about page: milestones from data/achievements/achievements.json, oldest first
  if (document.getElementById("journeyList")) getJSON("data/achievements/achievements.json").then(function (d) {
    var box = document.getElementById("journeyList");
    var MONTHS = ["january","february","march","april","may","june","july","august","september","october","november","december"];
    var key = function (it) { var m = /\d{4}/.exec(it.yearLabel || ""); return (m ? +m[0] : 9999) * 12 + Math.max(0, MONTHS.indexOf((it.month || "").toLowerCase())); };
    ((d && d.items) || []).slice().sort(function (x, y) { return key(x) - key(y); }).forEach(function (it) {
      var li = el("li"), y = el("div", "yr"), t = el("div"), h = el("h3"), p = el("p");
      if (it.month) { var mo = el("span", "mo"); mo.textContent = it.month.toLowerCase(); y.appendChild(mo); }
      y.appendChild(document.createTextNode(it.yearLabel || "")); h.textContent = it.title || ""; p.textContent = it.description || "";
      t.appendChild(h); t.appendChild(p); li.appendChild(y); li.appendChild(t); box.appendChild(li);
    });
  }).catch(function () {});

  // home: live numbers from the member portal (data/home/stats.json); stays hidden if turned off or fetch fails
  (function () {
    var sec = document.getElementById("stats");
    if (!sec) return;
    var loadedScripts = {};
    function loadScript(src) {
      if (loadedScripts[src]) return loadedScripts[src];
      loadedScripts[src] = new Promise(function (resolve, reject) {
        var s = document.createElement("script");
        s.src = src;
        s.async = false;
        s.onload = resolve;
        s.onerror = function () { reject(new Error("Failed to load " + src)); };
        document.head.appendChild(s);
      });
      return loadedScripts[src];
    }
    function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
    function parseColor(str, fallback) {
      var s = (str || "").trim();
      var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
      if (m) {
        var h = m[1];
        if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
      }
      var r = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s);
      if (r) return [+r[1], +r[2], +r[3]];
      return fallback;
    }
    function mixRgb(a, b, t) {
      return [
        Math.round(a[0] + (b[0] - a[0]) * t),
        Math.round(a[1] + (b[1] - a[1]) * t),
        Math.round(a[2] + (b[2] - a[2]) * t)
      ];
    }
    function rgbStr(c) { return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"; }

    getJSON("data/home/stats.json").then(function (cfg) {
      if (!cfg || cfg.show === false || !cfg.apiUrl) return;
      return fetch(location.hostname === "localhost" ? "http://localhost:3000/api/public/stats" : cfg.apiUrl).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      }).then(function (data) {
        var m = Number(data && data.members), c = Number(data && data.countries), u = Number(data && data.universities);
        if (!isFinite(m) || !isFinite(c) || !isFinite(u)) return;
        function setText(id, val) { var n = document.getElementById(id); if (n && val) n.textContent = val; }
        setText("statsTitle", cfg.title);
        setText("statsMembersLabel", cfg.membersLabel);
        setText("statsCountriesLabel", cfg.countriesLabel);
        setText("statsUniversitiesLabel", cfg.universitiesLabel);
        setText("statsCountriesTitle", cfg.countriesTitle);
        setText("statsFootnote", cfg.footnote);
        var link = document.getElementById("statsLink");
        if (link) {
          if (cfg.linkText) link.textContent = cfg.linkText;
          if (cfg.linkUrl) link.href = cfg.linkUrl;
        }
        var verifyLink = document.getElementById("statsVerifyLink");
        if (verifyLink) {
          if (cfg.verifyText) verifyLink.textContent = cfg.verifyText;
          if (cfg.verifyUrl) verifyLink.href = cfg.verifyUrl;
        }
        var memberWord = cfg.memberWord || "member";
        var membersWord = cfg.membersWord || "members";
        var resetLabel = cfg.resetLabel || "Re-centre on Africa";
        var pinLabel = cfg.pinLabel || "Turquie";
        var pinTooltip = cfg.pinTooltip || "UENIT";
        var resetBtn = document.getElementById("statsGlobeReset");
        if (resetBtn && cfg.resetLabel) {
          var freshBtn = resetBtn.cloneNode(true);
          freshBtn.setAttribute("aria-label", resetLabel);
          freshBtn.title = resetLabel;
          resetBtn.parentNode.replaceChild(freshBtn, resetBtn);
          resetBtn = freshBtn;
        }
        var chipsBox = document.getElementById("statsCountries");
        var chipsWrap = document.getElementById("statsCountriesWrap");
        var globeBox = document.getElementById("statsGlobeBox");
        var stage = document.getElementById("statsGlobeStage");
        var canvas = document.getElementById("statsGlobe");
        var tip = document.getElementById("statsGlobeTip");
        var list = (Array.isArray(data.byCountry) ? data.byCountry : []).filter(function (x) { return x && x.name && Number(x.count) > 0; });
        var byCode = {}, byName = {}, maxCount = 0;
        if (chipsBox && chipsWrap && list.length) {
          chipsBox.innerHTML = "";
          list.forEach(function (x) {
            var count = Math.round(Number(x.count)) || 0;
            if (count > maxCount) maxCount = count;
            var code = String(x.code || "").trim().toUpperCase();
            if (code) {
              if (!byCode[code]) byCode[code] = { count: 0, name: String(x.name) };
              byCode[code].count += count;
            }
            byName[String(x.name).trim().toLowerCase()] = { count: count, name: String(x.name) };
            var li = el("li");
            li.appendChild(el("span", null, String(x.name)));
            li.appendChild(document.createTextNode(" "));
            li.appendChild(el("b", null, String(x.count)));
            chipsBox.appendChild(li);
          });
          chipsWrap.hidden = false;
        }
        var newEl = document.getElementById("statsNew");
        if (newEl) {
          var nc = data.newCountry;
          var ncCode = nc && nc.code ? String(nc.code).trim().toUpperCase() : "";
          var ncName = (ncCode && byCode[ncCode] && byCode[ncCode].name) || (nc && nc.name ? String(nc.name).trim() : "");
          if (ncName) {
            var welcomeLabel = (cfg.welcomeLabel || "Welcome,").trim();
            newEl.innerHTML = "";
            newEl.appendChild(el("span", null, welcomeLabel));
            newEl.appendChild(document.createTextNode(" "));
            newEl.appendChild(el("span", null, ncName));
            newEl.hidden = false;
          } else {
            newEl.innerHTML = "";
            newEl.hidden = true;
          }
        }
        var targets = [
          [document.getElementById("statsMembers"), Math.round(m)],
          [document.getElementById("statsCountriesCount"), Math.round(c)],
          [document.getElementById("statsUniversities"), Math.round(u)]
        ].filter(function (pair) { return pair[0]; });
        var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
        if (reduced || !("IntersectionObserver" in window)) {
          targets.forEach(function (pair) { pair[0].textContent = String(pair[1]); });
          sec.hidden = false;
        } else {
          targets.forEach(function (pair) { pair[0].textContent = "0"; });
          sec.hidden = false;
          var started = false;
          function countUp() {
            if (started) return;
            started = true;
            var dur = 800, t0 = null;
            function step(ts) {
              if (t0 === null) t0 = ts;
              var p = Math.min(1, (ts - t0) / dur);
              var ease = 1 - Math.pow(1 - p, 3);
              targets.forEach(function (pair) {
                pair[0].textContent = String(p < 1 ? Math.round(pair[1] * ease) : pair[1]);
              });
              if (p < 1) requestAnimationFrame(step);
            }
            requestAnimationFrame(step);
          }
          var obs = new IntersectionObserver(function (entries) {
            if (entries.some(function (e) { return e.isIntersecting; })) {
              obs.disconnect();
              countUp();
            }
          }, { threshold: 0.15 });
          obs.observe(sec);
        }

        if (!list.length || !globeBox || !stage || !canvas) return;
        function fallbackToChips() {
          globeBox.hidden = true;
        }
        globeBox.hidden = false;

        var globeLoading = false;
        function startGlobe() {
          if (globeLoading) return;
          globeLoading = true;
          var scripts = loadScript("lib/geo/d3-array.min.js")
            .then(function () { return loadScript("lib/geo/d3-geo.min.js"); })
            .then(function () { return loadScript("lib/geo/topojson-client.min.js"); });
          var africaReq = fetch("data/geo/africa-50m.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
          var landReq = fetch("data/geo/land-110m.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
          Promise.all([scripts, africaReq, landReq]).then(function (res) {
            mountGlobe(res[1], res[2]);
          }).catch(fallbackToChips);
        }

        function mountGlobe(africaTopo, landTopo) {
          if (!window.d3 || !d3.geoOrthographic || !d3.geoPath || !d3.geoGraticule10 || !d3.geoContains || !window.topojson || !topojson.feature) {
            throw new Error("Geo libraries missing");
          }
          var ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("No 2D canvas context");
          var africa = topojson.feature(africaTopo, africaTopo.objects.countries);
          var africaFeatures = africa && africa.features ? africa.features : [];
          var worldLand = topojson.feature(landTopo, landTopo.objects.land);
          if (!africaFeatures.length) throw new Error("Empty geo features");
          var graticule = d3.geoGraticule10();

          var START_ROT = [75, -12], START_ZOOM = 1.0;
          var AFRICA_ROT = [-17, -2], AFRICA_ZOOM = 1.22;
          var MIN_ZOOM = 1.0, MAX_ZOOM = 2.5;
          var PIN_COORDS = [30.5206, 39.7767], PULSE_MS = 2400, PIN_TIP = {};
          var rot = reduced ? AFRICA_ROT.slice() : START_ROT.slice();
          var zoom = reduced ? AFRICA_ZOOM : START_ZOOM;
          var size = 0, dpr = 1, cx = 0, cy = 0, discRadius = 0;
          var activeFeat = null, lastTipFeat = null;
          var animRaf = 0, drawRaf = 0, pulseRaf = 0, dirty = false;
          var globeInView = false, introPlayed = reduced, userInteracted = false;

          var projection = d3.geoOrthographic().clipAngle(90);
          var path = d3.geoPath(projection, ctx);

          function countryInfo(feat) {
            var p = (feat && feat.properties) || {};
            var code = String(p.a2 || "").trim().toUpperCase();
            var hit = (code && byCode[code]) || (p.name && byName[String(p.name).trim().toLowerCase()]) || null;
            return { name: (hit && hit.name) || p.name || code || "", count: hit ? hit.count : 0 };
          }
          function getPalette() {
            var dark = root.getAttribute("data-theme") === "dark";
            var cs = getComputedStyle(root);
            var bgRgb = parseColor(cs.getPropertyValue("--bg"), dark ? [1, 30, 65] : [250, 250, 253]);
            var ocean = rgbStr(bgRgb);
            var brand = parseColor(cs.getPropertyValue("--accent"), dark ? [63, 168, 102] : [13, 99, 46]);
            if (dark) {
              return {
                c1: [24, 92, 62],
                c2: brand,
                c3: [172, 245, 200],
                ocean: ocean,
                rim: "rgba(255,255,255,0.11)",
                grat: "rgba(255,255,255,0.045)",
                otherLand: "#18283B",
                zero: "#2E3B4B",
                border: rgbStr(mixRgb(bgRgb, [0, 0, 0], 0.35)),
                hoverBorder: "#E6FFF0",
                pinRgb: [172, 245, 200],
                pinColor: rgbStr([172, 245, 200]),
                pinHalo: ocean
              };
            }
            return {
              c1: mixRgb(brand, [235, 249, 240], 0.56),
              c2: brand,
              c3: [14, 42, 34],
              ocean: ocean,
              rim: "rgba(14,42,34,0.10)",
              grat: "rgba(14,42,34,0.045)",
              otherLand: "#ECEAE6",
              zero: "#DDDAD2",
              border: "#FFFFFF",
              hoverBorder: "#0E2A22",
              pinRgb: [14, 42, 34],
              pinColor: "#0E2A22",
              pinHalo: "#FFFFFF"
            };
          }
          function pinScreenPos() {
            if (!size) return null;
            if (d3.geoDistance && d3.geoDistance(PIN_COORDS, [-rot[0], -rot[1]]) >= Math.PI / 2 - 0.05) return null;
            projection.translate([cx, cy]).scale(discRadius * zoom).rotate([rot[0], rot[1], 0]);
            var p = projection(PIN_COORDS);
            if (!p || !isFinite(p[0]) || !isFinite(p[1])) return null;
            var dx = p[0] - cx, dy = p[1] - cy;
            if (dx * dx + dy * dy > discRadius * discRadius) return null;
            return p;
          }
          function shouldPulse() {
            return !reduced && globeInView && !document.hidden && !animRaf && !!pinScreenPos();
          }
          function stopPulse() {
            if (pulseRaf) { cancelAnimationFrame(pulseRaf); pulseRaf = 0; }
          }
          function pulseTick(ts) {
            pulseRaf = 0;
            if (!shouldPulse()) {
              if (dirty) draw(ts);
              return;
            }
            draw(ts);
          }
          function syncPulse() {
            if (shouldPulse()) {
              if (!pulseRaf) pulseRaf = requestAnimationFrame(pulseTick);
            } else {
              stopPulse();
            }
          }
          function fillFor(count, pal) {
            if (count <= 0) return pal.zero;
            var t = maxCount > 1 ? Math.sqrt((count - 1) / (maxCount - 1)) : 0.5;
            var rgb = t <= 0.5 ? mixRgb(pal.c1, pal.c2, t * 2) : mixRgb(pal.c2, pal.c3, (t - 0.5) * 2);
            return rgbStr(rgb);
          }
          function draw(ts) {
            drawRaf = 0;
            dirty = false;
            if (!size) return;
            var now = typeof ts === "number" ? ts : (window.performance ? performance.now() : Date.now());
            var pal = getPalette();
            projection.translate([cx, cy]).scale(discRadius * zoom).rotate([rot[0], rot[1], 0]);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, size, size);

            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, discRadius, 0, Math.PI * 2);
            ctx.fillStyle = pal.ocean;
            ctx.fill();
            ctx.clip();

            ctx.beginPath();
            path(graticule);
            ctx.strokeStyle = pal.grat;
            ctx.lineWidth = 0.6;
            ctx.stroke();

            ctx.beginPath();
            path(worldLand);
            ctx.fillStyle = pal.otherLand;
            ctx.fill();

            ctx.lineJoin = "round";
            ctx.lineWidth = 0.6;
            ctx.strokeStyle = pal.border;
            for (var i = 0; i < africaFeatures.length; i++) {
              var f = africaFeatures[i];
              var info = countryInfo(f);
              ctx.beginPath();
              path(f);
              ctx.fillStyle = fillFor(info.count, pal);
              ctx.fill();
              ctx.stroke();
            }

            if (activeFeat) {
              ctx.beginPath();
              path(activeFeat);
              ctx.strokeStyle = pal.hoverBorder;
              ctx.lineWidth = 1.6;
              ctx.stroke();
            }

            var pinPos = pinScreenPos();
            if (pinPos) {
              var px = pinPos[0], py = pinPos[1];
              var pulseR, pulseAlpha;
              if (reduced) {
                pulseR = 10;
                pulseAlpha = 0.28;
              } else {
                var phase = (now % PULSE_MS) / PULSE_MS;
                pulseR = 6 + 10 * phase;
                pulseAlpha = 0.45 * (1 - phase);
              }
              ctx.beginPath();
              ctx.arc(px, py, pulseR, 0, Math.PI * 2);
              ctx.strokeStyle = "rgba(" + pal.pinRgb[0] + "," + pal.pinRgb[1] + "," + pal.pinRgb[2] + "," + pulseAlpha.toFixed(3) + ")";
              ctx.lineWidth = 1.5;
              ctx.stroke();

              ctx.beginPath();
              ctx.arc(px, py, 5, 0, Math.PI * 2);
              ctx.fillStyle = pal.pinColor;
              ctx.fill();
              ctx.lineWidth = 2;
              ctx.strokeStyle = pal.pinHalo;
              ctx.stroke();

              ctx.font = '600 13px "Instrument Sans", system-ui, -apple-system, sans-serif';
              ctx.textAlign = "left";
              ctx.textBaseline = "middle";
              ctx.lineJoin = "round";
              ctx.miterLimit = 2;
              ctx.lineWidth = 3;
              ctx.strokeStyle = pal.pinHalo;
              ctx.strokeText(pinLabel, px + 13, py);
              ctx.fillStyle = pal.pinColor;
              ctx.fillText(pinLabel, px + 13, py);
            }
            ctx.restore();

            ctx.beginPath();
            ctx.arc(cx, cy, discRadius, 0, Math.PI * 2);
            ctx.strokeStyle = pal.rim;
            ctx.lineWidth = 1;
            ctx.stroke();
            syncPulse();
          }
          function scheduleDraw() {
            dirty = true;
            if (!drawRaf && !pulseRaf && !animRaf) drawRaf = requestAnimationFrame(draw);
          }
          function resize() {
            var r = stage.getBoundingClientRect();
            var w = Math.round(r.width);
            if (!w) return;
            dpr = Math.min(window.devicePixelRatio || 1, 3);
            size = w;
            cx = size / 2;
            cy = size / 2;
            discRadius = size * 0.475;
            canvas.width = Math.round(size * dpr);
            canvas.height = Math.round(size * dpr);
            draw();
          }
          function stopAnim() {
            if (animRaf) { cancelAnimationFrame(animRaf); animRaf = 0; }
          }
          function animateTo(targetRot, targetZoom, dur) {
            stopAnim();
            stopPulse();
            if (reduced || dur <= 0) {
              rot = targetRot.slice();
              zoom = targetZoom;
              draw();
              return;
            }
            var fromRot = rot.slice(), fromZoom = zoom;
            var dLon = ((((targetRot[0] - fromRot[0] + 180) % 360) + 360) % 360) - 180;
            var dLat = targetRot[1] - fromRot[1];
            var dZoom = targetZoom - fromZoom;
            var t0 = null;
            function step(ts) {
              if (t0 === null) t0 = ts;
              var p = Math.min(1, (ts - t0) / dur);
              var ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
              rot[0] = fromRot[0] + dLon * ease;
              rot[1] = fromRot[1] + dLat * ease;
              zoom = fromZoom + dZoom * ease;
              if (p < 1) {
                animRaf = requestAnimationFrame(step);
                draw(ts);
              } else {
                animRaf = 0;
                draw(ts);
              }
            }
            animRaf = requestAnimationFrame(step);
          }

          function placeTip(px, py) {
            if (!tip || tip.hidden) return;
            var pad = 8;
            var w = tip.offsetWidth, h = tip.offsetHeight;
            var tx = clamp(px, w / 2 + pad, size - w / 2 - pad);
            var ty = py - 14;
            if (ty - h < pad) ty = Math.min(size - pad, py + 22 + h);
            tip.style.left = tx + "px";
            tip.style.top = ty + "px";
          }
          function showTip(feat, px, py) {
            if (!tip) return;
            if (feat !== lastTipFeat) {
              lastTipFeat = feat;
              var info = countryInfo(feat);
              tip.innerHTML = "";
              tip.appendChild(el("span", null, info.name));
              var sep = el("span", null, " \u00b7 ");
              sep.setAttribute("aria-hidden", "true");
              tip.appendChild(sep);
              tip.appendChild(el("span", null, String(info.count)));
              tip.appendChild(document.createTextNode(" "));
              tip.appendChild(el("span", null, info.count === 1 ? memberWord : membersWord));
            }
            tip.hidden = false;
            placeTip(px, py);
            if (window.uenitLang && window.uenitLang !== "en") {
              requestAnimationFrame(function () { placeTip(px, py); });
            }
          }
          function showPinTip(px, py) {
            if (!tip) return;
            if (lastTipFeat !== PIN_TIP) {
              lastTipFeat = PIN_TIP;
              tip.innerHTML = "";
              tip.appendChild(el("span", null, pinLabel));
              var sep = el("span", null, " \u00b7 ");
              sep.setAttribute("aria-hidden", "true");
              tip.appendChild(sep);
              tip.appendChild(el("span", null, pinTooltip));
            }
            tip.hidden = false;
            placeTip(px, py);
            if (window.uenitLang && window.uenitLang !== "en") {
              requestAnimationFrame(function () { placeTip(px, py); });
            }
          }
          function hideTip() {
            if (!tip) return;
            tip.hidden = true;
            lastTipFeat = null;
          }
          function pointInCanvas(e) {
            var r = canvas.getBoundingClientRect();
            return [e.clientX - r.left, e.clientY - r.top];
          }
          function hitPin(px, py) {
            var p = pinScreenPos();
            if (!p) return false;
            return Math.hypot(px - p[0], py - p[1]) <= 12;
          }
          function hitAfrica(px, py) {
            var dx = px - cx, dy = py - cy;
            if (dx * dx + dy * dy > discRadius * discRadius) return null;
            projection.translate([cx, cy]).scale(discRadius * zoom).rotate([rot[0], rot[1], 0]);
            var geo = projection.invert([px, py]);
            if (!geo || !isFinite(geo[0]) || !isFinite(geo[1])) return null;
            for (var i = 0; i < africaFeatures.length; i++) {
              if (d3.geoContains(africaFeatures[i], geo)) return africaFeatures[i];
            }
            return null;
          }

          var pointers = {};
          var dragId = null, dragStart = null, dragLocked = false, dragMoved = false;
          var pinchStartDist = 0, pinchStartZoom = 1, didPinch = false;
          function pointerIds() { return Object.keys(pointers); }
          function pinchDist() {
            var ids = pointerIds();
            if (ids.length < 2) return 0;
            var a = pointers[ids[0]], b = pointers[ids[1]];
            return Math.hypot(a.x - b.x, a.y - b.y);
          }

          canvas.addEventListener("pointerdown", function (e) {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            var pt = pointInCanvas(e);
            var dx = pt[0] - cx, dy = pt[1] - cy;
            if (dx * dx + dy * dy > discRadius * discRadius) return;
            pointers[e.pointerId] = { x: pt[0], y: pt[1], type: e.pointerType };
            var ids = pointerIds();
            if (ids.length === 1) {
              dragId = e.pointerId;
              dragMoved = false;
              didPinch = false;
              dragLocked = e.pointerType === "mouse";
              dragStart = { x: pt[0], y: pt[1], rot: rot.slice() };
              if (dragLocked) {
                userInteracted = true;
                stopAnim();
                syncPulse();
                try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
              }
            } else if (ids.length === 2) {
              userInteracted = true;
              stopAnim();
              syncPulse();
              didPinch = true;
              dragLocked = false;
              pinchStartDist = pinchDist();
              pinchStartZoom = zoom;
              hideTip();
            }
          });

          canvas.addEventListener("pointermove", function (e) {
            var pt = pointInCanvas(e);
            if (pointers[e.pointerId]) {
              pointers[e.pointerId].x = pt[0];
              pointers[e.pointerId].y = pt[1];
              var ids = pointerIds();
              if (ids.length >= 2 && pinchStartDist > 0) {
                var d = pinchDist();
                if (d > 0) {
                  zoom = clamp(pinchStartZoom * (d / pinchStartDist), MIN_ZOOM, MAX_ZOOM);
                  scheduleDraw();
                }
                return;
              }
              if (ids.length === 1 && dragId === e.pointerId && dragStart) {
                var dx = pt[0] - dragStart.x, dy = pt[1] - dragStart.y;
                if (!dragLocked) {
                  if (Math.hypot(dx, dy) > 8) {
                    if (Math.abs(dx) >= Math.abs(dy) * 0.85) {
                      dragLocked = true;
                      userInteracted = true;
                      stopAnim();
                      dragStart = { x: pt[0], y: pt[1], rot: rot.slice() };
                      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
                    } else {
                      delete pointers[e.pointerId];
                      dragId = null;
                      dragStart = null;
                      return;
                    }
                  } else {
                    return;
                  }
                }
                if (dragLocked) {
                  dx = pt[0] - dragStart.x;
                  dy = pt[1] - dragStart.y;
                  if (Math.hypot(dx, dy) > 4) {
                    dragMoved = true;
                    canvas.classList.add("is-dragging");
                    hideTip();
                    if (activeFeat) activeFeat = null;
                  }
                  var sens = 180 / (Math.PI * Math.max(1, discRadius) * zoom);
                  rot[0] = ((((dragStart.rot[0] + dx * sens + 180) % 360) + 360) % 360) - 180;
                  rot[1] = clamp(dragStart.rot[1] - dy * sens, -70, 70);
                  scheduleDraw();
                }
              }
              return;
            }
            if (e.pointerType === "mouse") {
              if (hitPin(pt[0], pt[1])) {
                if (activeFeat) {
                  activeFeat = null;
                  scheduleDraw();
                }
                showPinTip(pt[0], pt[1]);
              } else {
                var hit = hitAfrica(pt[0], pt[1]);
                if (hit !== activeFeat) {
                  activeFeat = hit;
                  scheduleDraw();
                }
                if (hit) showTip(hit, pt[0], pt[1]);
                else hideTip();
              }
            }
          });

          function endPointer(e) {
            var wasTracked = !!pointers[e.pointerId];
            var wasTap = wasTracked && e.type === "pointerup" && !dragMoved && !didPinch && dragId === e.pointerId;
            delete pointers[e.pointerId];
            if (wasTap) {
              var pt = pointInCanvas(e);
              if (hitPin(pt[0], pt[1])) {
                activeFeat = null;
                showPinTip(pt[0], pt[1]);
              } else {
                var hit = hitAfrica(pt[0], pt[1]);
                activeFeat = hit;
                if (hit) showTip(hit, pt[0], pt[1]);
                else hideTip();
              }
              scheduleDraw();
            }
            var ids = pointerIds();
            if (ids.length === 0) {
              dragId = null;
              dragStart = null;
              dragLocked = false;
              dragMoved = false;
              pinchStartDist = 0;
              canvas.classList.remove("is-dragging");
            } else if (ids.length === 1) {
              var rem = pointers[ids[0]];
              dragId = Number(ids[0]);
              dragStart = { x: rem.x, y: rem.y, rot: rot.slice() };
              pinchStartDist = 0;
            }
          }
          canvas.addEventListener("pointerup", endPointer);
          canvas.addEventListener("pointercancel", endPointer);
          canvas.addEventListener("pointerleave", function (e) {
            if (e.pointerType === "mouse" && pointerIds().length === 0) {
              if (activeFeat) { activeFeat = null; scheduleDraw(); }
              hideTip();
            }
          });
          canvas.addEventListener("touchmove", function (e) {
            if (e.touches && e.touches.length === 2) e.preventDefault();
          }, { passive: false });
          canvas.addEventListener("wheel", function (e) {
            var pt = pointInCanvas(e);
            var dx = pt[0] - cx, dy = pt[1] - cy;
            if (dx * dx + dy * dy > discRadius * discRadius) return;
            var factor = Math.exp(-e.deltaY * 0.0015);
            var next = clamp(zoom * factor, MIN_ZOOM, MAX_ZOOM);
            if (Math.abs(next - zoom) > 0.0005) {
              e.preventDefault();
              userInteracted = true;
              stopAnim();
              zoom = next;
              scheduleDraw();
            }
          }, { passive: false });
          document.addEventListener("pointerdown", function (e) {
            if (!stage.contains(e.target) && (activeFeat || lastTipFeat)) {
              activeFeat = null;
              hideTip();
              scheduleDraw();
            }
          });
          if (resetBtn) {
            resetBtn.addEventListener("click", function () {
              userInteracted = true;
              activeFeat = null;
              hideTip();
              animateTo(AFRICA_ROT, AFRICA_ZOOM, 700);
            });
          }

          resize();
          globeBox.classList.add("is-ready");

          if ("ResizeObserver" in window) new ResizeObserver(resize).observe(stage);
          else window.addEventListener("resize", resize);
          new MutationObserver(scheduleDraw).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
          if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleDraw);

          if (!reduced && "IntersectionObserver" in window) {
            var pulseObs = new IntersectionObserver(function (entries) {
              globeInView = entries.some(function (e) { return e.isIntersecting; });
              syncPulse();
            }, { threshold: 0 });
            pulseObs.observe(stage);
          } else if (!reduced) {
            globeInView = true;
            syncPulse();
          }
          document.addEventListener("visibilitychange", syncPulse);

          if (!reduced && "IntersectionObserver" in window) {
            var viewObs = new IntersectionObserver(function (entries) {
              if (entries.some(function (e) { return e.isIntersecting; })) {
                viewObs.disconnect();
                if (!introPlayed && !userInteracted) {
                  introPlayed = true;
                  animateTo(AFRICA_ROT, AFRICA_ZOOM, 1800);
                }
              }
            }, { threshold: 0.2 });
            viewObs.observe(stage);
          } else if (!reduced) {
            introPlayed = true;
            animateTo(AFRICA_ROT, AFRICA_ZOOM, 1800);
          }
        }

        if ("IntersectionObserver" in window) {
          var loadObs = new IntersectionObserver(function (entries) {
            if (entries.some(function (e) { return e.isIntersecting; })) {
              loadObs.disconnect();
              startGlobe();
            }
          }, { rootMargin: "400px 0px" });
          loadObs.observe(sec);
        } else {
          startGlobe();
        }
      });
    }).catch(function () {});
  })();

  // partners: a logo marquee
  getJSON("data/home/partners.json").then(function (d) {
    var track = document.getElementById("partners");
    if (!track) return;
    var list = items(d);
    if (!list.length) { var sec = document.getElementById("partners-sec"); if (sec) sec.hidden = true; return; }
    list.sort(function (a, b) { return (a.priority || 99) - (b.priority || 99); }).forEach(function (p) {
      var it = el("div", "pl");
      if (p.logo && !/default-logo/.test(p.logo)) {
        var im = el("img"); im.src = rel(p.logo); im.alt = p.name; im.title = p.name; im.loading = "lazy"; it.appendChild(im);
      } else {
        it.appendChild(el("span", null, p.name));
      }
      track.appendChild(it);
    });
    // repeat the logos until one set is wider than the screen, then copy that set once: the loop never shows a gap
    var originals = [].slice.call(track.children), box = track.parentNode;
    function copy(nodes) {
      nodes.forEach(function (n) {
        var c = n.cloneNode(true); c.setAttribute("aria-hidden", "true");
        c.querySelectorAll("img").forEach(function (i) { i.alt = ""; i.removeAttribute("title"); });
        track.appendChild(c);
      });
    }
    var guard = 0;
    while (originals.length && track.scrollWidth < box.clientWidth && guard++ < 20) copy(originals);
    copy([].slice.call(track.children));
    track.style.animationDuration = Math.max(20, track.scrollWidth / 2 / 40) + "s"; // about 40 px per second whatever the count
  }).catch(function () {});

  // home gallery: up to 3 photos picked in the admin (data/home/home-gallery.json); without a pick, the covers of the latest albums
  Promise.all([getJSON("data/home/home-gallery.json").catch(function () { return {}; }), getJSON("data/gallery/gallery.json").catch(function () { return {}; })]).then(function (r) {
    var box = document.getElementById("mosaic");
    if (!box) return;
    var picks = ((r[0] && r[0].photos) || []).filter(function (p) { return p.src; });
    if (!picks.length) picks = ((r[1] && r[1].events) || []).filter(function (a) { return a.images && a.images.length; })
      .sort(function (a, b) { return new Date(b.date || 0) - new Date(a.date || 0); })
      .map(function (a) { return { src: a.cover || a.images[0].src, title: a.title, album: a.id }; });
    picks = picks.slice(0, 3);
    if (!picks.length) { var gs = document.getElementById("gallery"); if (gs) gs.hidden = true; return; }
    box.style.setProperty("--n", picks.length);
    picks.forEach(function (p) {
      var c = el("a", "g-cover"); c.href = "gallery.html" + (p.album ? "#" + encodeURIComponent(p.album) : "");
      var i = el("img"); i.src = rel(p.src); i.alt = p.title || "UENIT"; i.loading = "lazy"; c.appendChild(i);
      if (p.title) { var t = el("div", "g-cover-t"); t.appendChild(el("h3", null, p.title)); c.appendChild(t); }
      box.appendChild(c);
    });
  });

  // president's word: shown only when a message exists (on localhost a marked placeholder shows the layout)
  // home: frequently asked questions (data/home/faq.json)
  getJSON("data/home/faq.json").then(function (d) {
    var box = document.getElementById("homeFaq"), faq = ((d && d.items) || []).filter(function (f) { return f.q && f.a; });
    if (!box) return;
    if (d.title) document.getElementById("homeFaqTitle").textContent = d.title;
    if (!faq.length) { document.getElementById("homeFaqSec").hidden = true; return; }
    box.innerHTML = "";
    faq.forEach(function (f, k) { var dt = el("details"); if (!k) dt.open = true; dt.appendChild(el("summary", null, f.q)); dt.appendChild(el("p", null, f.a)); box.appendChild(dt); });
  }).catch(function () {});

  // elections switch (data/home/elections.json): menu link on every page, banner on the home page; nothing when closed or on error
  getJSON("data/home/elections.json").then(function (d) {
    if (!d || d.open !== true || !d.url) return;
    [["nav.pill", ""], ["#sheet .sheet-links", ""]].forEach(function (q) {
      var box = document.querySelector(q[0]); if (!box) return;
      var links = box.querySelectorAll(":scope > a"), last = links[links.length - 1];
      var a = el("a"); a.href = d.url; a.textContent = d.label || "Elections";
      if (last) box.insertBefore(a, last); else box.appendChild(a);
    });
    var sec = document.getElementById("electionsBanner"); if (!sec) return;
    document.getElementById("elTitle").textContent = d.title || "";
    document.getElementById("elText").textContent = d.text || "";
    var b = document.getElementById("elBtn"); b.href = d.url; b.textContent = d.button || "See the elections";
    sec.hidden = false;
  }).catch(function () {});

  getJSON("data/home/president.json").then(function (d) {
    var sec = document.getElementById("president"), msg = (d && d.message || "").trim();
    if (!sec || !msg) return;
    if (d.photo) { document.getElementById("presPhoto").src = rel(d.photo); document.getElementById("presPhoto").alt = d.name || ""; }
    document.getElementById("presMsg").textContent = msg;
    document.getElementById("presName").textContent = d.name || "";
    document.getElementById("presRole").textContent = d.role || "";
    if (d.linkUrl) { var l = document.getElementById("presLink"); l.href = d.linkUrl; l.textContent = (d.linkLabel || "Read more") + " \u2192"; l.hidden = false; }
    if (d.sidePhoto) { var pic = document.getElementById("presPic"); pic.src = rel(d.sidePhoto); pic.alt = d.sidePhotoAlt || ""; document.getElementById("presPicBox").hidden = false; }
    sec.hidden = false;
  }).catch(function () {});

  // home: member of the month (data/home/member-of-month.json); hidden when empty or 45 days after the 1st of its month
  getJSON("data/home/member-of-month.json").then(function (d) {
    var box = document.getElementById("motm");
    if (!box) return;
    if (!(d && d.name && d.text)) return;
    var m = /^(\d{4})-(\d{2})/.exec(d.month || ""), start = m ? new Date(+m[1], +m[2] - 1, 1) : null;
    if (!start || Date.now() > start.getTime() + 45 * 864e5) return;
    document.getElementById("motmLabel").textContent = "The one who passed it on · " + start.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    document.getElementById("motmName").textContent = d.name;
    document.getElementById("motmMeta").textContent = [d.country, d.study].filter(Boolean).join(" · ");
    document.getElementById("motmText").textContent = d.text;
    if (d.photo) { var p = document.getElementById("motmPhoto"); p.src = rel(d.photo); p.alt = d.photoAlt || d.name; p.hidden = false; }
    else { var i = document.getElementById("motmInit"); i.textContent = d.name.split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join("").toUpperCase(); i.hidden = false; }
    if (d.linkUrl) { var l = document.getElementById("motmLink"); l.href = d.linkUrl; l.textContent = (d.linkLabel || "Read more") + " →"; l.hidden = false; }
    box.hidden = false;
  }).catch(function () {});

  // announcement page (announcement.html?id=...): an ended announcement stays closed, even by direct link
  getJSON("data/publications/publications.json").then(function (d) {
    var post = document.getElementById("annPost");
    if (!post) return;
    var id = new URLSearchParams(location.search).get("id");
    var a = items(d).filter(function (p) { return p.id === id && p.type !== "event" && annActive(p); })[0];
    if (!a) { document.getElementById("annMissing").hidden = false; document.getElementById("annTitle").textContent = "Announcement not available"; return; }
    var long = { day: "numeric", month: "long", year: "numeric" };
    document.title = a.title + " | UENIT";
    document.getElementById("annTitle").textContent = a.title;
    // info card like ASSEGTUR's event page: icon + value, two columns
    var ICON = {
      date: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
      time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      place: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
      pub: '<path d="M4 4h16v16H4z"/><path d="M8 8h8M8 12h8M8 16h5"/>'
    };
    var info = document.getElementById("annInfo");
    function row(k, label, value) {
      if (!value) return;
      var r = el("div", "post-row");
      r.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + "</svg>";
      var t = el("div"); t.appendChild(el("dt", "sr-only", label)); t.appendChild(el("dd", null, value)); r.appendChild(t); info.appendChild(r);
    }
    if (a.startDate) row("date", "Date", new Date(a.startDate).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
    row("time", "Time", a.timeText);
    row("place", "Place", a.location);
    row("pub", "Published", "Published " + new Date(a.publishedAt).toLocaleDateString("en-GB", long));
    var cover = a.images && a.images[0]; cover = cover && (typeof cover === "string" ? cover : cover.image || cover.src);
    if (cover) document.getElementById("annHero").classList.remove("plain");
    if (cover) document.getElementById("annHero").style.setProperty("--bg", "url(\"" + new URL(rel(cover), location.href).href + "\")"); // absolute: a url() inside a CSS variable resolves against the stylesheet folder
    var box = document.getElementById("annImgs");
    (a.images || []).forEach(function (f) {
      var src = typeof f === "string" ? f : f.image || f.src; if (!src) return;
      if ((a.body || "").indexOf(src) > -1) return; // an image already placed in the text is not repeated at the end (owner 2026-12-08)
      var l = el("a"); l.href = rel(src); l.target = "_blank"; l.rel = "noopener";
      var i = el("img"); i.src = rel(src); i.alt = ""; i.loading = "lazy"; l.appendChild(i); box.appendChild(l);
    });
    var b = document.getElementById("annBody");
    if (window.marked) b.innerHTML = marked.parse(a.body || a.summary || ""); else b.textContent = a.body || a.summary || "";
    document.getElementById("annImgsCard").hidden = !box.children.length;
    if (a.ctaUrl) { var c = document.getElementById("annCta"); c.href = a.ctaUrl; c.textContent = a.ctaText || "Open link"; c.hidden = false; }
    document.getElementById("shareWA").href = "https://wa.me/?text=" + encodeURIComponent(a.title + " " + location.href);
    var cp = document.getElementById("shareCopy");
    cp.addEventListener("click", function () {
      (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject()).then(function () { cp.textContent = "Link copied"; }, function () { cp.textContent = location.href; });
    });
    post.hidden = false;
  }).catch(function () { var m = document.getElementById("annMissing"); if (m) m.hidden = false; });

  // alumni page: only people marked as agreeing to appear; filter by field
  getJSON("data/alumni/alumni.json").then(function (d) {
    var box = document.getElementById("mList");
    if (!box) return;
    var list = items(d).filter(function (m) { return m.consent && m.name; }).sort(function (a, b) { return (a.field || "").localeCompare(b.field || "") || ((Number(b.year) || 0) - (Number(a.year) || 0)) || a.name.localeCompare(b.name); });
    if (!list.length) { document.getElementById("mNone").hidden = false; return; }
    list.forEach(function (m) {
      var c = el("article", "m-card"); c.dataset.field = m.field || "";
      // surname and first names from their own fields; without them, the last word of the name is the surname
      var parts = m.name.trim().split(/\s+/), sur = m.surname || (parts.length > 1 ? parts.pop() : ""), first = m.firstName || parts.join(" ");
      // design C chosen by the owner: the photo fills the card, the text sits on a dark fade at the bottom
      if (m.photo) { var i = el("img", "m-photo"); i.src = rel(m.photo); i.alt = first + " " + sur; i.loading = "lazy"; c.appendChild(i); }
      else { c.classList.add("m-nophoto"); c.appendChild(el("span", "m-initials", (first[0] || "") + (sur[0] || ""))); }
      if (m.linkedin) {
        var l = el("a", "m-in"); l.href = m.linkedin; l.target = "_blank"; l.rel = "noopener"; l.setAttribute("aria-label", first + " " + sur + " on LinkedIn");
        l.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.5c0-1.3 0-3-1.9-3s-2.2 1.4-2.2 2.9V21H9z"/></svg>';
        c.appendChild(l);
      }
      var t = el("div", "m-text");
      if (m.field) t.appendChild(el("span", "m-field", m.field));
      t.appendChild(el("h3", null, [first, sur].filter(Boolean).join(" ")));
      var deg = [m.degree, m.university, m.year].filter(Boolean).join(" \u00b7 ");
      if (deg) t.appendChild(el("p", null, deg));
      if (m.helpWith) t.appendChild(el("p", null, "Can help with: " + m.helpWith));
      // owner 2026-12-07: a flag instead of the country name (same flag source as the chronology)
      if (m.countryCode) { var fp = el("p", "m-more"), fl = el("img", "m-flag"); fl.src = "https://flagcdn.com/w40/" + m.countryCode.toLowerCase() + ".png"; fl.alt = fl.title = m.country || m.countryCode.toUpperCase(); fl.width = 24; fl.height = 18; fl.loading = "lazy"; fp.appendChild(fl); t.appendChild(fp); }
      else if (m.country) t.appendChild(el("p", "m-more", m.country));
      if (m.now) t.appendChild(el("p", "m-more", m.now));
      c.appendChild(t);
      box.appendChild(c);
    });
    var fields = list.map(function (m) { return m.field; }).filter(function (f, i, a) { return f && a.indexOf(f) === i; });
    if (fields.length > 1) {
      var chips = document.getElementById("mFields"); chips.hidden = false;
      ["All"].concat(fields).forEach(function (f, n) {
        var b = el("button", "chip" + (n ? "" : " on"), f); b.type = "button";
        b.addEventListener("click", function () {
          chips.querySelectorAll(".chip").forEach(function (x) { x.classList.toggle("on", x === b); });
          box.querySelectorAll(".m-card").forEach(function (c) { c.hidden = n > 0 && c.dataset.field !== f; });
        });
        chips.appendChild(b);
      });
    }
  }).catch(function () { var n = document.getElementById("mNone"); if (n) n.hidden = false; });

  // services page: only approved items; sort by category order then name; filter by category
  var sBox = document.getElementById("sList");
  if (sBox) {
    getJSON("data/services/services.json").then(function (d) {
      var intro = document.getElementById("sIntro");
      if (intro && d && d.intro) intro.textContent = d.intro;
      var cats = Array.isArray(d && d.categories) ? d.categories : [];
      var catIdx = function (c) { var i = cats.indexOf(c); return i === -1 ? cats.length : i; };
      var list = items(d).filter(function (s) { return s && s.approved === true && s.name; }).sort(function (a, b) {
        return (catIdx(a.category) - catIdx(b.category)) || String(a.name).localeCompare(String(b.name));
      });
      if (!list.length) { var n = document.getElementById("sNone"); if (n) n.hidden = false; return; }
      list.forEach(function (s) {
        var c = el("article", "ev"); c.dataset.category = s.category || "";
        var parts = String(s.name).trim().split(/\s+/);
        var init = parts.length > 1 ? (parts[0][0] || "") + (parts[parts.length - 1][0] || "") : String(s.name).trim().slice(0, 2);
        var pic = el("div", "ev-img");
        if (s.photo) { var i = el("img"); i.src = rel(s.photo); i.alt = ""; i.loading = "lazy"; pic.appendChild(i); }
        else pic.appendChild(el("span", "s-initials", init.toUpperCase()));
        c.appendChild(pic);
        var t = el("div", "ev-body");
        if (s.category) t.appendChild(el("span", "act-k", s.category));
        t.appendChild(el("h3", null, s.name));
        if (s.description) t.appendChild(el("p", null, s.description));
        var contact = String(s.contact || "").trim(), href = "", label = "";
        if (contact) {
          if (s.contactType === "whatsapp") {
            var digits = contact.replace(/\D/g, "");
            if (digits) { href = "https://wa.me/" + digits; label = "WhatsApp"; }
          } else if (s.contactType === "instagram") {
            var handle = contact.replace(/^@+/, "");
            if (handle) { href = /^https:\/\//.test(contact) ? contact : "https://instagram.com/" + handle; label = "Instagram"; }
          } else if (s.contactType === "email") {
            href = "mailto:" + contact; label = "E-mail";
          } else if (s.contactType === "link" && /^https:\/\//.test(contact)) {
            href = contact; label = "Website";
          }
        }
        if (href) {
          var a = el("a", "btn ghost", label);
          a.href = href;
          if (s.contactType !== "email") { a.target = "_blank"; a.rel = "noopener"; }
          t.appendChild(a);
        }
        c.appendChild(t);
        sBox.appendChild(c);
      });
      // photo left, then right, then left... counted on the visible cards only
      var flip = function () { var k = 0; sBox.querySelectorAll(".ev").forEach(function (c) { if (!c.hidden) c.classList.toggle("flip", k++ % 2 === 1); }); };
      flip();
      var used = list.map(function (s) { return s.category; }).filter(function (f, i, a) { return f && a.indexOf(f) === i; });
      // the 6 categories with the most services show first; the others wait behind "More"
      var count = function (f) { return list.filter(function (s) { return s.category === f; }).length; };
      used.sort(function (a, b) { return (count(b) - count(a)) || (catIdx(a) - catIdx(b)); });
      if (used.length > 1) {
        var chips = document.getElementById("sCats"); chips.hidden = false;
        ["All"].concat(used).forEach(function (f, n) {
          var b = el("button", "chip" + (n ? "" : " on"), f); b.type = "button";
          if (n > 6) { b.hidden = true; b.classList.add("chip-extra"); }
          b.addEventListener("click", function () {
            chips.querySelectorAll(".chip").forEach(function (x) { x.classList.toggle("on", x === b); });
            sBox.querySelectorAll(".ev").forEach(function (c) { c.hidden = n > 0 && c.dataset.category !== f; });
            flip();
          });
          chips.appendChild(b);
        });
        if (used.length > 6) {
          var more = el("button", "chip chip-more", "More"); more.type = "button"; more.setAttribute("aria-expanded", "false");
          more.addEventListener("click", function () {
            var open = more.getAttribute("aria-expanded") !== "true";
            chips.querySelectorAll(".chip-extra").forEach(function (x) { x.hidden = !open; });
            more.setAttribute("aria-expanded", open ? "true" : "false"); more.textContent = open ? "Less" : "More";
            chips.appendChild(more);
          });
          chips.appendChild(more);
        }
      }
    }).catch(function () { var n = document.getElementById("sNone"); if (n) n.hidden = false; });
  }

  // portfolios page: members who agreed to appear present their skills; filter by field
  var pfBox = document.getElementById("pfList");
  if (pfBox) getJSON("data/portfolios/portfolios.json").then(function (d) {
    if (d && d.intro) document.getElementById("pfIntro").textContent = d.intro;
    var list = items(d).filter(function (m) { return m.consent && m.name; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    if (!list.length) { document.getElementById("pfNone").hidden = false; return; }
    var PI = {
      web: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
      cv: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg>',
      ig: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
      in: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.5c0-1.3 0-3-1.9-3s-2.2 1.4-2.2 2.9V21H9z"/></svg>'
    };
    function link(t, icon, label, href) { var a = el("a", "pf-link"); a.href = href; a.target = "_blank"; a.rel = "noopener"; a.title = label; a.setAttribute("aria-label", label + ": " + a.href.replace(/^https?:\/\//, "")); a.innerHTML = PI[icon]; t.appendChild(a); }
    list.forEach(function (m) {
      var c = el("article", "pf"); c.dataset.field = m.field || "";
      var ph = el("div", "pf-ph");
      if (m.photo) { var i = el("img"); i.src = rel(m.photo); i.alt = m.name; i.loading = "lazy"; ph.appendChild(i); }
      else ph.appendChild(el("span", null, m.name.split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join("")));
      c.appendChild(ph);
      var t = el("div", "pf-text");
      if (m.field) t.appendChild(el("span", "pf-field", m.field));
      t.appendChild(el("h3", null, m.name));
      if (m.headline) t.appendChild(el("p", "pf-head", m.headline));
      if (m.about) t.appendChild(el("p", "pf-about", m.about));
      var sk = (m.skills || []).map(function (x) { return typeof x === "string" ? x : x && x.skill; }).filter(Boolean);
      if (sk.length) { var ul = el("ul", "pf-skills"); sk.forEach(function (x) { ul.appendChild(el("li", null, x)); }); t.appendChild(ul); }
      var ln = el("div", "pf-links");
      if (m.cv) link(ln, "cv", "Download CV", rel(m.cv));
      if (m.website) link(ln, "web", "Website", m.website);
      if (m.linkedin) link(ln, "in", "LinkedIn", m.linkedin);
      if (m.instagram) link(ln, "ig", "Instagram", m.instagram);
      if (ln.children.length) ph.appendChild(ln);
      c.appendChild(t);
      pfBox.appendChild(c);
    });
    function more() {
      pfBox.querySelectorAll(".pf-about").forEach(function (p) {
        var w = p.parentNode;
        if (!w.classList.contains("pf-abt")) { w = el("div", "pf-abt"); p.parentNode.insertBefore(w, p); w.appendChild(p); }
        var b = w.querySelector(".pf-more");
        if (!p.classList.contains("open")) p.classList.toggle("short", p.scrollHeight <= p.clientHeight + 1);
        if (p.classList.contains("short") && !b) return;
        if (!b) {
          b = el("button", "pf-more", "Read more"); b.type = "button"; b.setAttribute("aria-expanded", "false");
          b.addEventListener("click", function () { var o = p.classList.toggle("open"); b.textContent = o ? "Show less" : "Read more"; b.setAttribute("aria-expanded", o); });
          w.appendChild(b);
        }
        b.hidden = p.classList.contains("short");
      });
    }
    more(); window.addEventListener("resize", more);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(more);
    var fields = list.map(function (m) { return m.field; }).filter(function (f, i, a) { return f && a.indexOf(f) === i; });
    if (fields.length > 1) {
      var chips = document.getElementById("pfFields"); chips.hidden = false;
      ["All"].concat(fields).forEach(function (f, n) {
        var b = el("button", "chip" + (n ? "" : " on"), f); b.type = "button";
        b.addEventListener("click", function () {
          chips.querySelectorAll(".chip").forEach(function (x) { x.classList.toggle("on", x === b); });
          pfBox.querySelectorAll(".pf").forEach(function (c) { c.hidden = n > 0 && c.dataset.field !== f; });
        });
        chips.appendChild(b);
      });
    }
  }).catch(function () { var n = document.getElementById("pfNone"); if (n) n.hidden = false; });

  // resources page: grouped by category, in the order the board entered them
  getJSON("data/resources/resources.json").then(function (d) {
    var box = document.getElementById("rList");
    if (!box) return;
    var groups = {}, order = [];
    items(d).filter(function (r) { return r.title && (r.url || r.file); }).forEach(function (r) {
      var k = r.category || "Other"; if (!groups[k]) { groups[k] = []; order.push(k); } groups[k].push(r);
    });
    if (!order.length) { box.appendChild(el("p", "empty-note", "Bientôt disponible.")); return; }
    order.forEach(function (k) {
      var g = el("div", "r-group"); if (order.length > 1) g.appendChild(el("h2", null, k)); // one category: no title (owner 2026-12-07)
      var ul = el("div", "svc r-cards"); // owner 2026-12-07: cards in the "Our values" style
      groups[k].forEach(function (r) {
        var a = el("a", "svc-card r-card"); a.href = r.file ? rel(r.file) : r.url;
        if (/^https?:/.test(a.getAttribute("href"))) { a.target = "_blank"; a.rel = "noopener"; }
        a.appendChild(pickIcon(r.icon || "book", 30)); a.appendChild(el("h3", null, r.title)); if (r.description) a.appendChild(el("p", null, r.description));
        ul.appendChild(a);
      });
      g.appendChild(ul); box.appendChild(g);
    });
  }).catch(function () {});

  // team page: one block per body, same photo cards as the alumni page; an empty body is not shown
  (function () {
    var box = document.getElementById("tList");
    if (!box) return;
    var ICONS = {
      instagram: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
      linkedin: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.5c0-1.3 0-3-1.9-3s-2.2 1.4-2.2 2.9V21H9z"/></svg>'
    };
    Promise.all(["executive-board", "council-elders", "council-delegates"].map(function (k) {
      return getJSON("data/team/" + k + ".json").catch(function () { return null; });
    })).then(function (groups) {
      groups.forEach(function (g) {
        var people = ((g && g.members) || []).filter(function (m) { return m.name; });
        if (!people.length) return;
        var sec = el("div", "t-group");
        var h = el("h2", null, g.title || ""); if (g.term) h.appendChild(el("span", "t-term", g.term)); sec.appendChild(h);
        // pyramid when members have a "level" (1 = top row), else one centred grid
        var rows = {}, levels = [];
        people.forEach(function (m) { var k = m.level || 0; if (!rows[k]) { rows[k] = []; levels.push(k); } rows[k].push(m); });
        levels.sort(function (a, b) { return a - b; });
        levels.forEach(function (k) {
          var grid = el("div", "t-row lv" + Math.min(k || 2, 5));
          rows[k].forEach(function (m) {
            // team card: photo on top, text below so nothing covers a face
            var c = el("article", "t-card" + (m.small ? " sm" : "")), words = m.name.trim().split(/\s+/), ph = el("div", "t-ph");
            if (m.photo) { var i = el("img"); i.src = rel(m.photo); i.alt = m.name; i.loading = "lazy"; ph.appendChild(i); }
            else ph.appendChild(el("span", "m-initials", (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase()));
            var links = el("div", "m-links");
            ["linkedin", "instagram"].forEach(function (s) {
              if (!m[s]) return;
              var a = el("a", "m-in"); a.href = m[s]; a.target = "_blank"; a.rel = "noopener"; a.setAttribute("aria-label", m.name + " on " + (s === "linkedin" ? "LinkedIn" : "Instagram")); a.innerHTML = ICONS[s]; links.appendChild(a);
            });
            if (links.children.length) ph.appendChild(links);
            c.appendChild(ph);
            var t = el("div", "t-body");
            if (m.role) t.appendChild(el("p", "t-role", m.role));
            t.appendChild(el("h3", null, m.name));
            if (m.country) t.appendChild(el("p", "t-country", m.country));
            c.appendChild(t); grid.appendChild(c);
          });
          sec.appendChild(grid);
        });
        box.appendChild(sec);
      });
      if (!box.children.length) { box.appendChild(el("p", "empty-note", "Bientôt disponible.")); return; }
      // owner's rule: same rows on every screen; on a narrow screen the whole chart is zoomed out instead of wrapping
      function fit() {
        box.querySelectorAll(".t-rows").forEach(function (r) {
          r.style.zoom = 1;
          // width a row needs = its cards + the gaps between them (scrollWidth misses what a centred row spills on the left)
          var need = Math.max.apply(null, [].map.call(r.children, function (row) {
            var cs = getComputedStyle(row), gap = parseFloat(cs.columnGap) || 0;
            // a wrapping row counts only its first 3 cards (owner 2026-12-08: on a phone a row of exactly 4 cards stays on one line with narrower cards)
            var cards = [].slice.call(row.children, 0, cs.flexWrap === "wrap" ? 3 : row.children.length);
            return cards.reduce(function (s, c) { return s + c.offsetWidth; }, 0) + gap * (cards.length - 1);
          }));
          r.style.zoom = Math.min(1, r.clientWidth / need);
        });
      }
      box.querySelectorAll(".t-group").forEach(function (g) {
        var rows = el("div", "t-rows");
        [].slice.call(g.querySelectorAll(".t-row")).forEach(function (row) { rows.appendChild(row); });
        g.appendChild(rows);
      });
      fit(); addEventListener("resize", fit);
    });
  })();

  // gallery page: a grid of album covers (newest first); a click (#album-id) shows that album's photos, then a lightbox
  getJSON("data/gallery/gallery.json").then(function (d) {
    var box = document.getElementById("gList");
    if (!box) return;
    var albums = ((d && d.events) || []).filter(function (a) { return a.images && a.images.length; })
      .sort(function (a, b) { return new Date(b.date || 0) - new Date(a.date || 0); });
    if (!albums.length) { box.innerHTML = ""; box.appendChild(el("p", "empty-note", "Bientôt disponible.")); var gc = document.getElementById("gChips"); if (gc) gc.hidden = true; return; }
    var all = [], lb = document.getElementById("lb"), img = document.getElementById("lbImg"), cap = document.getElementById("lbCap"), cur = 0, last = null, chips = document.getElementById("gChips"), year = "";
    function yr(a) { return a.date ? String(new Date(a.date).getFullYear()) : ""; }
    function show(n) {
      cur = (n + all.length) % all.length; var p = all[cur];
      lb.classList.add("busy"); img.onload = img.onerror = function () { lb.classList.remove("busy"); };
      img.src = rel(p.src); img.alt = p.alt || p.album;
      cap.textContent = (p.caption || p.album) + " \u00b7 " + (cur + 1) + " / " + all.length;
      [cur + 1, cur - 1].forEach(function (k) { var q = all[(k + all.length) % all.length]; if (q) new Image().src = rel(q.src); });
    }
    function open(n) { last = document.activeElement; show(n); lb.hidden = false; document.body.style.overflow = "hidden"; document.getElementById("lbClose").focus(); }
    function close() { lb.hidden = true; document.body.style.overflow = ""; if (last) last.focus(); }
    function covers() {
      all = []; box.innerHTML = ""; chips.hidden = chips.children.length < 2;
      var grid = el("div", "g-covers");
      albums.forEach(function (a) {
        if (year && yr(a) !== year) return;
        var c = el("a", "g-cover"); c.href = "#" + encodeURIComponent(a.id);
        var i = el("img"); i.src = rel(a.cover || a.images[0].thumb || a.images[0].src); i.alt = ""; i.loading = "lazy"; c.appendChild(i);
        var t = el("div", "g-cover-t"); t.appendChild(el("h3", null, a.title));
        var when = a.date ? new Date(a.date).toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : "";
        t.appendChild(el("p", null, [when, a.images.length + " photos"].filter(Boolean).join(" \u00b7 ")));
        c.appendChild(t); grid.appendChild(c);
      });
      box.appendChild(grid);
    }
    function album(a) {
      all = []; box.innerHTML = ""; chips.hidden = true;
      var back = el("a", "more g-back", "\u2190 All albums"); back.href = "#"; box.appendChild(back);
      var h = el("div", "g-head"), t = el("div");
      t.appendChild(el("h2", null, a.title));
      var when = a.date ? new Date(a.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
      var meta = [when, a.location].filter(Boolean).join(" \u00b7 ");
      if (meta) t.appendChild(el("p", null, meta));
      h.appendChild(t);
      if (a.albumLink) { var l = el("a", "more", "Full album \u2192"); l.href = a.albumLink; l.target = "_blank"; l.rel = "noopener"; h.appendChild(l); }
      box.appendChild(h);
      var grid = el("div", "g-grid");
      a.images.forEach(function (p) {
        var n = all.length; all.push({ src: p.src, alt: p.alt, caption: p.caption, album: a.title });
        var b = el("button", "g-tile"); b.type = "button"; b.setAttribute("aria-label", "Open photo " + (n + 1) + " of " + a.title);
        var i = el("img"); i.src = rel(p.thumb || p.src); i.alt = p.alt || ""; i.loading = "lazy";
        i.onerror = function () { b.remove(); };
        b.appendChild(i); b.addEventListener("click", function () { open(n); }); grid.appendChild(b);
      });
      box.appendChild(grid);
    }
    function route() {
      var id = decodeURIComponent(location.hash.slice(1)), a = albums.filter(function (x) { return x.id === id; })[0];
      if (a) album(a); else covers();
      window.scrollTo(0, 0);
    }
    var years = []; albums.forEach(function (a) { var y = yr(a); if (y && years.indexOf(y) < 0) years.push(y); });
    if (albums.length > 12 && years.length > 1) {
      ["All"].concat(years).forEach(function (y, k) {
        var b = el("button", "chip" + (k ? "" : " on"), y); b.type = "button";
        b.addEventListener("click", function () { year = k ? y : ""; chips.querySelectorAll(".chip").forEach(function (x) { x.classList.toggle("on", x === b); }); covers(); });
        chips.appendChild(b);
      });
    }
    window.addEventListener("hashchange", route); route();
    document.getElementById("lbClose").addEventListener("click", close);
    document.getElementById("lbPrev").addEventListener("click", function () { show(cur - 1); });
    document.getElementById("lbNext").addEventListener("click", function () { show(cur + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    var sx = null;
    lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1)); });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") close(); else if (e.key === "ArrowLeft") show(cur - 1); else if (e.key === "ArrowRight") show(cur + 1);
    });
  }).catch(function () {});

  // African symbols drawn for the activity cards (Adinkra, Zulu beadwork, Amazigh)
  var SYM = {
    "african-sun": "<circle cx=\"50\" cy=\"50\" r=\"24\" fill=\"currentColor\"/>",
    "sema-tawy": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"5\" stroke-linecap=\"round\"><path d=\"M50 14V64\"/><path d=\"M50 60C40 56 32 48 28 32\"/><path d=\"M50 60C60 56 68 48 72 32\"/><path d=\"M50 54C44 50 40 44 38 36\"/><path d=\"M50 54C56 50 60 44 62 36\"/><path d=\"M16 88H84\"/></g><g fill=\"currentColor\"><path d=\"M50 60C38 60 30 68 32 80C33 86 40 88 50 84C60 88 67 86 68 80C70 68 62 60 50 60Z\"/><rect x=\"43\" y=\"56\" width=\"14\" height=\"7\" rx=\"2\"/><path d=\"M28 32L18 14L26 18L28 8L31 18L38 14Z\"/><path d=\"M72 32C60 30 60 14 64 10C68 14 70 12 72 6C74 12 76 14 80 10C84 14 84 30 72 32Z\"/><circle cx=\"50\" cy=\"12\" r=\"4\"/></g>",
    "maasai": "<g fill=\"none\" stroke=\"currentColor\" stroke-width=\"6\"><circle cx=\"50\" cy=\"50\" r=\"16\"/><circle cx=\"50\" cy=\"50\" r=\"34\"/></g><g fill=\"currentColor\"><circle cx=\"75.0\" cy=\"50.0\" r=\"3.1\"/><circle cx=\"72.5\" cy=\"60.8\" r=\"3.1\"/><circle cx=\"65.6\" cy=\"69.5\" r=\"3.1\"/><circle cx=\"55.6\" cy=\"74.4\" r=\"3.1\"/><circle cx=\"44.4\" cy=\"74.4\" r=\"3.1\"/><circle cx=\"34.4\" cy=\"69.5\" r=\"3.1\"/><circle cx=\"27.5\" cy=\"60.8\" r=\"3.1\"/><circle cx=\"25.0\" cy=\"50.0\" r=\"3.1\"/><circle cx=\"27.5\" cy=\"39.2\" r=\"3.1\"/><circle cx=\"34.4\" cy=\"30.5\" r=\"3.1\"/><circle cx=\"44.4\" cy=\"25.6\" r=\"3.1\"/><circle cx=\"55.6\" cy=\"25.6\" r=\"3.1\"/><circle cx=\"65.6\" cy=\"30.5\" r=\"3.1\"/><circle cx=\"72.5\" cy=\"39.2\" r=\"3.1\"/><circle cx=\"93.5\" cy=\"50.0\" r=\"2.8\"/><circle cx=\"92.0\" cy=\"61.3\" r=\"2.8\"/><circle cx=\"87.7\" cy=\"71.8\" r=\"2.8\"/><circle cx=\"80.8\" cy=\"80.8\" r=\"2.8\"/><circle cx=\"71.8\" cy=\"87.7\" r=\"2.8\"/><circle cx=\"61.3\" cy=\"92.0\" r=\"2.8\"/><circle cx=\"50.0\" cy=\"93.5\" r=\"2.8\"/><circle cx=\"38.7\" cy=\"92.0\" r=\"2.8\"/><circle cx=\"28.3\" cy=\"87.7\" r=\"2.8\"/><circle cx=\"19.2\" cy=\"80.8\" r=\"2.8\"/><circle cx=\"12.3\" cy=\"71.8\" r=\"2.8\"/><circle cx=\"8.0\" cy=\"61.3\" r=\"2.8\"/><circle cx=\"6.5\" cy=\"50.0\" r=\"2.8\"/><circle cx=\"8.0\" cy=\"38.7\" r=\"2.8\"/><circle cx=\"12.3\" cy=\"28.3\" r=\"2.8\"/><circle cx=\"19.2\" cy=\"19.2\" r=\"2.8\"/><circle cx=\"28.2\" cy=\"12.3\" r=\"2.8\"/><circle cx=\"38.7\" cy=\"8.0\" r=\"2.8\"/><circle cx=\"50.0\" cy=\"6.5\" r=\"2.8\"/><circle cx=\"61.3\" cy=\"8.0\" r=\"2.8\"/><circle cx=\"71.8\" cy=\"12.3\" r=\"2.8\"/><circle cx=\"80.8\" cy=\"19.2\" r=\"2.8\"/><circle cx=\"87.7\" cy=\"28.2\" r=\"2.8\"/><circle cx=\"92.0\" cy=\"38.7\" r=\"2.8\"/></g>",
    "nea-onnim": "<svg width=\"100\" height=\"100\" viewBox=\"290 180 961 1075\"><g fill=\"currentColor\"><g id=\"nqq\"><g id=\"nqt\"><rect x=\"315\" y=\"213\" width=\"337\" height=\"66\" rx=\"20\"/><rect x=\"331\" y=\"346\" width=\"321\" height=\"65\" rx=\"20\"/><rect x=\"588\" y=\"213\" width=\"64\" height=\"304\" rx=\"0\"/><rect x=\"743\" y=\"206\" width=\"65\" height=\"311\" rx=\"20\"/></g><use href=\"#nqt\" transform=\"translate(1541 0) scale(-1 1)\"/></g><use href=\"#nqq\" transform=\"translate(0 1435) scale(1 -1)\"/><path fill-rule=\"evenodd\" d=\"M335 517H1206a20 20 0 0 1 20 20V900a20 20 0 0 1-20 20H335a20 20 0 0 1-20-20V537a20 20 0 0 1 20-20ZM399 582h32a20 20 0 0 1 20 20v233a20 20 0 0 1-20 20h-32a20 20 0 0 1-20-20v-233a20 20 0 0 1 20-20ZM535 582h33a20 20 0 0 1 20 20v233a20 20 0 0 1-20 20h-33a20 20 0 0 1-20-20v-233a20 20 0 0 1 20-20ZM672 582h196a20 20 0 0 1 20 20v64a20 20 0 0 1-20 20h-196a20 20 0 0 1-20-20v-64a20 20 0 0 1 20-20ZM672 751h196a20 20 0 0 1 20 20v64a20 20 0 0 1-20 20h-196a20 20 0 0 1-20-20v-64a20 20 0 0 1 20-20ZM973 582h32a20 20 0 0 1 20 20v233a20 20 0 0 1-20 20h-32a20 20 0 0 1-20-20v-233a20 20 0 0 1 20-20ZM1109 582h33a20 20 0 0 1 20 20v233a20 20 0 0 1-20 20h-33a20 20 0 0 1-20-20v-233a20 20 0 0 1 20-20Z\"/></g></svg>",
    "adinkrahene": "<svg width=\"100\" height=\"100\" viewBox=\"66 66 480 480\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"32\"><circle cx=\"306\" cy=\"306\" r=\"216\"/><circle cx=\"306\" cy=\"306\" r=\"154\"/></g><circle cx=\"306\" cy=\"306\" r=\"62\" fill=\"currentColor\"/><path d=\"M306 306L306 218M306 306L382 262M306 306L382 350M306 306L306 394M306 306L230 350M306 306L230 262\" stroke=\"currentColor\" stroke-width=\"54\" stroke-linecap=\"round\"/><circle cx=\"306\" cy=\"306\" r=\"32\" fill=\"var(--sym-bg)\"/></svg>",
    "nkonsonkonson": "<svg width=\"100\" height=\"100\" viewBox=\"310 205 1005 1205\"><ellipse cx=\"596\" cy=\"808\" rx=\"270\" ry=\"587\" fill=\"currentColor\"/><ellipse cx=\"1029\" cy=\"808\" rx=\"270\" ry=\"587\" fill=\"currentColor\"/><path id=\"nkw\" fill=\"var(--sym-bg)\" d=\"M766 587C740 490 680 375 596 375C520 375 433 480 433 605C433 700 480 780 578 807C480 840 420 930 420 1000C420 1100 500 1241 596 1241C660 1241 710 1170 740 1104H668C635 1104 618 1088 636 1065L725 960C760 918 780 880 780 848C780 800 740 730 670 668C640 635 610 605 640 590C660 584 690 587 700 587Z\"/><use href=\"#nkw\" transform=\"translate(1625 0) scale(-1 1)\"/></svg>",
    "sankofa-heart": "<svg width=\"100\" height=\"100\" viewBox=\"300 110 1352 1650\"><g id=\"shh\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"82\" stroke-linecap=\"round\"><path d=\"M976 250C900 160 780 152 690 155C500 160 380 260 357 405C332 565 420 760 600 950C760 1120 905 1250 976 1300\"/><path d=\"M976 255C940 300 930 360 932 425C935 505 880 570 800 600C720 630 640 580 636 500C632 440 672 380 722 380C762 380 790 405 802 420\"/><path d=\"M976 1300C930 1355 895 1420 868 1472C842 1520 792 1532 742 1520C672 1502 632 1432 632 1372C632 1322 682 1292 732 1292C772 1296 800 1320 810 1345\"/></g><use href=\"#shh\" transform=\"translate(1952 0) scale(-1 1)\"/><path fill=\"currentColor\" d=\"M862 1545L800 1685L890 1665L976 1745L1062 1665L1153 1685L1092 1545L976 1520Z\"/></svg>",
    "funtunfunefu": "<svg width=\"100\" height=\"100\" viewBox=\"240 90 1080 1070\"><g fill=\"currentColor\"><path d=\"M770 105L840 215L812 395L728 395L700 225Z\"/><path d=\"M260 600L365 530L552 555L552 642L360 668Z\"/><path d=\"M778 825L842 832C822 950 790 1000 786 1060C783 1100 790 1130 795 1145C770 1130 742 1060 750 980C755 930 772 880 778 825Z\"/><path d=\"M975 588C1060 578 1110 573 1160 573C1220 572 1290 610 1300 620C1270 610 1240 607 1200 607C1110 607 1060 652 990 667Z\"/></g><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"50\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M772 390L786 790M550 600L985 625\"/><path d=\"M705 455L945 700M842 445L600 665M735 775L935 545M860 787L607 553\"/><path d=\"M705 455C620 415 560 355 548 290C545 265 600 255 650 255\"/><path d=\"M842 445C930 405 1000 345 1003 295C1003 255 940 245 905 250\"/><path d=\"M607 553C570 460 510 385 440 372C410 380 400 430 418 470\"/><path d=\"M600 665C560 750 510 820 455 830C410 820 395 750 420 725\"/><path d=\"M735 775C660 790 610 830 608 880C610 930 660 960 690 965\"/><path d=\"M860 787C940 800 978 840 978 880C975 930 920 975 880 940\"/><path d=\"M935 545C950 480 980 440 1035 435C1080 440 1120 480 1105 520\"/><path d=\"M945 700C965 760 1000 800 1040 800C1090 795 1130 740 1105 690\"/></g></svg>",
    "mmara-krado": "<svg width=\"100\" height=\"100\" viewBox=\"353 110 799 1158\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"70\"><g id=\"mk\"><path d=\"M408 600V455C470 340 600 165 752 165S1034 340 1097 455V600\"/><path d=\"M547 600V525C590 440 660 315 752 315S914 440 957 525V600\"/><path d=\"M672 600C690 540 720 495 752 495S814 540 832 600\"/></g><use href=\"#mk\" transform=\"translate(0 1378) scale(1 -1)\"/></g><rect x=\"373\" y=\"597\" width=\"759\" height=\"184\" fill=\"currentColor\"/><g fill=\"var(--sym-bg)\"><rect x=\"340\" y=\"668\" width=\"172\" height=\"42\" rx=\"21\"/><rect x=\"992\" y=\"668\" width=\"172\" height=\"42\" rx=\"21\"/><rect x=\"582\" y=\"668\" width=\"340\" height=\"42\" rx=\"21\"/></g></svg>",
    "nyansapo": "<svg width=\"100\" height=\"100\" viewBox=\"360 80 870 1330\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"56\" stroke-linejoin=\"round\"><path d=\"M693 110V655M888 110V650M705 865V1375M900 860V1375\"/><path d=\"M693 365C520 400 424 500 424 615C424 665 450 720 470 767C450 812 436 860 436 905C436 1050 560 1140 705 1162Q800 1178 900 1162C1040 1135 1150 1050 1168 900C1168 860 1150 812 1122 760C1140 720 1157 660 1157 605C1157 480 1050 400 888 365\"/><path d=\"M693 648L485 767L705 875M888 645L1105 757L900 868\"/></g></svg>",
    "akoben": "<svg width=\"100\" height=\"100\" viewBox=\"430 80 620 1200\"><path fill=\"currentColor\" d=\"M528 100C560 90 690 160 750 200C880 285 975 410 1010 545C1060 760 990 850 858 853C900 865 948 890 948 922C948 960 890 985 838 993C900 1003 950 1015 950 1050C950 1080 900 1108 852 1115C930 1128 995 1150 980 1190C965 1235 880 1250 840 1254C760 1260 700 1263 650 1263C580 1263 530 1240 510 1205C490 1165 550 1135 603 1122C560 1108 520 1090 522 1063C525 1035 580 1012 627 998C580 988 522 965 522 922C522 898 570 875 600 860C540 840 466 818 466 773C466 725 540 700 600 698C700 690 855 700 868 590C880 430 800 330 565 145C520 108 522 100 528 100Z\"/></svg>",
    "akoma-ntoso": "<svg width=\"100\" height=\"100\" viewBox=\"-625 -625 1250 1250\"><g fill=\"currentColor\" transform=\"rotate(34.5)\"><g transform=\"rotate(0)\"><path d=\"M-51 0V-348H-173C-170-480-130-596-45-600C55-604 176-510 173-348H51V0Z\"/></g><g transform=\"rotate(90)\"><path d=\"M-51 0V-348H-173C-140-500-110-590-50-598C40-605 150-470 173-348H51V0Z\"/></g><g transform=\"rotate(180)\"><path d=\"M-51 0V-348H-173C-140-500-110-590-50-598C40-605 150-470 173-348H51V0Z\"/></g><g transform=\"rotate(270)\"><path d=\"M-51 0V-348H-173C-140-500-110-590-50-598C40-605 150-470 173-348H51V0Z\"/></g><circle r=\"172\"/></g></svg>",
    "sankofa": "<svg width=\"100\" height=\"100\" viewBox=\"430 110 1190 1680\"><path fill=\"currentColor\" d=\"M1400 320C1360 200 1250 138 1095 138C800 138 520 350 470 620C430 830 430 1050 520 1180C590 1290 700 1300 840 1355C950 1375 1050 1370 1170 1345C1450 1270 1590 1050 1588 805L1505 880C1545 840 1545 760 1535 730C1500 800 1460 820 1440 815C1475 770 1480 710 1460 665C1320 860 1150 930 990 928C850 928 720 860 692 740C650 560 680 400 920 315C1000 290 1080 310 1112 330C1160 390 1220 455 1300 448L1320 445C1380 495 1460 560 1475 548C1480 530 1420 440 1390 378C1405 360 1410 340 1400 320Z\"/><path d=\"M868 1355L718 1612M1150 1350L1308 1612\" stroke=\"currentColor\" stroke-width=\"50\"/><path id=\"sfoot\" fill=\"currentColor\" d=\"M555 1628C600 1590 680 1592 720 1610C760 1630 790 1670 773 1760C750 1700 720 1665 690 1665C655 1665 630 1700 607 1760C600 1700 615 1660 640 1650C610 1630 580 1630 555 1628Z\"/><use href=\"#sfoot\" transform=\"translate(2026 0) scale(-1 1)\"/></svg>",
    "bogolan": "<g fill=\"currentColor\"><path d=\"M8 6h84v9H8zM8 85h84v9H8zM8 34l14-12 14 12 14-12 14 12 14-12 14 12v9l-14-12-14 12-14-12-14 12-14-12-14 12zM8 66l14 12 14-12 14 12 14-12 14 12 14-12v-9l-14 12-14-12-14 12-14-12-14 12-14-12z\"/><circle cx=\"20\" cy=\"50\" r=\"5\"/><circle cx=\"35\" cy=\"50\" r=\"5\"/><circle cx=\"50\" cy=\"50\" r=\"5\"/><circle cx=\"65\" cy=\"50\" r=\"5\"/><circle cx=\"80\" cy=\"50\" r=\"5\"/></g>",
    "mate-masie": "<svg width=\"100\" height=\"100\" viewBox=\"290 103 1064 1264\"><g fill=\"currentColor\"><path fill-rule=\"evenodd\" d=\"M309 441a258 318 0 1 0 516 0a258 318 0 1 0-516 0ZM389 441a178 220 0 1 0 356 0a178 220 0 1 0-356 0Z\"/><ellipse cx=\"567\" cy=\"587\" rx=\"86\" ry=\"94\"/><path d=\"M507 651H627V731H507Z\"/><path fill-rule=\"evenodd\" d=\"M806 441a258 318 0 1 0 516 0a258 318 0 1 0-516 0ZM886 441a178 220 0 1 0 356 0a178 220 0 1 0-356 0Z\"/><ellipse cx=\"1064\" cy=\"587\" rx=\"86\" ry=\"94\"/><path d=\"M1004 651H1124V731H1004Z\"/><path fill-rule=\"evenodd\" d=\"M320 1026a258 318 0 1 0 516 0a258 318 0 1 0-516 0ZM400 1026a178 220 0 1 0 356 0a178 220 0 1 0-356 0Z\"/><ellipse cx=\"578\" cy=\"1172\" rx=\"86\" ry=\"94\"/><path d=\"M518 1236H638V1316H518Z\"/><path fill-rule=\"evenodd\" d=\"M816 1026a258 318 0 1 0 516 0a258 318 0 1 0-516 0ZM896 1026a178 220 0 1 0 356 0a178 220 0 1 0-356 0Z\"/><ellipse cx=\"1074\" cy=\"1172\" rx=\"86\" ry=\"94\"/><path d=\"M1014 1236H1134V1316H1014Z\"/></g></svg>",
    "agadez": "<g fill=\"currentColor\" fill-rule=\"evenodd\"><path d=\"M50 4a14 14 0 1 1 0 28 14 14 0 1 1 0-28zm0 7a7 7 0 1 0 0 14 7 7 0 1 0 0-14z\"/><path d=\"M46 30h8v12h-8zM16 44h68v10H16zM14 36h10v26H14zM76 36h10v26H76z\"/><path d=\"M50 50l20 24-20 24-20-24zm0 14l-8 10 8 10 8-10z\"/></g>",
    "yaz": "<path fill=\"none\" stroke=\"currentColor\" stroke-width=\"13\" stroke-linecap=\"round\" d=\"M50 8V92M22 12C22 44 78 44 78 12M22 88C22 56 78 56 78 88\"/>"
  };
  // name, origin and meaning shown under each symbol
  var SYM_INFO = {
    "african-sun": ["African Union Sun", "AU", "Together in UENIT."],
    "sema-tawy": ["Sema-tawy", "Egypt", "Union of the Two Lands: papyrus and lotus tied together around one stem, the sign of unity."],
    "maasai": ["Maasai collar", "Kenya, Tanzania", "Worn to dance and celebrate: each colour carries a meaning, and the collar maps the village."],
    "nea-onnim": ["Nea onnim no sua a, ohu", "Ghana", "He who does not know can know from learning: knowledge and lifelong learning."],
    "funtunfunefu": ["Funtunfunefu Denkyemfunefu", "Ghana", "Siamese crocodiles: unity, because infighting harms us all."],
    "adinkrahene": ["Adinkrahene", "Ghana", "Chief of the Adinkra symbols: greatness, charisma and leadership."],
    "nkonsonkonson": ["Nkonsonkonson", "Ghana", "Chain links: unity, community and the bonds between people."],
    "sankofa-heart": ["Sankofa", "Ghana", "Go back and get it: learn from the past."],
    "mmara-krado": ["Mmara krado", "Ghana", "Seal of law: justice, fairness and respect for the rules."],
    "nyansapo": ["Nyansapo", "Ghana", "Wisdom knot: wisdom, ingenuity and patience."],
    "akoben": ["Akoben", "Ghana", "War horn: stay alert and ready."],
    "akoma-ntoso": ["Akoma ntoso", "Ghana", "Linked hearts: understanding and agreement, harmony and togetherness."],
    "sankofa": ["Sankofa", "Ghana", "Go back and get it: learn from the past, keep what is worth carrying forward."],
    "bogolan": ["Bogolan", "Mali", "Cloth dyed with river mud, worn for important moments."],
    "mate-masie": ["Mate masie", "Ghana", "What I hear, I keep: wisdom, knowledge and prudence."],
    "agadez": ["Agadez cross", "Niger", "Given to the young who leave home: go to the four corners of the world."],
    "yaz": ["Yaz", "Amazigh", "The free man."]
  };
  // one Adinkra symbol under the title of some pages, with its meaning (data/home/page-symbols.json)
  // faint symbol drawn large behind a band (owner idea, 2026-12-11)
  function bgSym(name) { var b = el("div", "ph-bg"); b.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">' + SYM[name] + "</svg>"; return b; }
  (function () {
    document.querySelectorAll("section#join, section#pfJoin").forEach(function (s) { if (SYM["akoma-ntoso"]) s.appendChild(bgSym("akoma-ntoso")); });
    var head = document.querySelector(".page-head .wrap"); if (!head) return;
    // tall white sections of inner pages get one faint symbol too, alternating sides
    // shortcut: waits 1 s after load for the JSON-filled lists; a section filled later than that gets no symbol
    window.addEventListener("load", function () { setTimeout(function () {
      // owner 2026-12-11: no Sankofa bird here, the first tall section stays empty
      var deco = ["", "mate-masie", "nea-onnim", "yaz", "sema-tawy", "maasai"], k = 0;
      document.querySelectorAll("main > section:not(.page-head):not(#join):not(#pfJoin)").forEach(function (s) {
        if (s.hidden || s.offsetHeight < 600) return;
        if (!SYM[deco[k % deco.length]]) { k++; return; }
        var b = bgSym(deco[k % deco.length]); b.className += " sec-bg" + (k % 2 ? " left" : ""); s.appendChild(b); k++;
      });
    }, 1000); });
    var page = (location.pathname.split("/").pop() || "index.html").replace(".html", "");
    getJSON("data/home/page-symbols.json").then(function (d) {
      var p = ((d && d.pages) || []).filter(function (x) { return x.page === page; })[0];
      if (!p || !SYM[p.symbol]) return;
      // owner 2026-12-11: the symbol alone, large and faint behind the page title, no caption
      head.parentNode.appendChild(bgSym(p.symbol));
    }).catch(function () {});
  })();
  var SYM_NOTE = {"akoma-ntoso": "Linked hearts: understanding and agreement, harmony and togetherness.", "sankofa": "Go back and get it: learn from the past, keep what is worth carrying forward.", "mate-masie": "What I hear, I keep: wisdom, knowledge and prudence.", "yaz": "The free man, standing upright: freedom and resistance, feet on the land.", "nea-onnim": "He who does not know can know from learning: knowledge and lifelong learning.", "maasai": "Worn to dance and celebrate: each colour carries a meaning, and the collar maps the village.", "sema-tawy": "Union of the Two Lands: papyrus and lotus tied together around one stem, the sign of unity.", "african-sun": "Together in UENIT."};
  function pickSym(name) {
    var s = el("span", "svc-sym"), info = SYM_INFO[name];
    s.innerHTML = '<span class="svc-sym-box"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true">' + SYM[name] + "</svg></span>";
    if (info) {
      var cap = el("small", "svc-sym-name"), nm = el("span", null, info[0]); nm.setAttribute("translate", "no");
      cap.appendChild(nm); cap.appendChild(document.createTextNode(" · ")); cap.appendChild(el("span", null, info[1]));
      cap.title = info[2]; s.appendChild(cap);
    }
    return s;
  }

  // home: activity cards (data/home/services.json)
  getJSON("data/home/services.json").then(function (d) {
    var box = document.getElementById("svcList"), cards = ((d && d.cards) || []).filter(function (c) { return c.title; });
    if (!box) return;
    if (!cards.length) { var sec = document.getElementById("activities"); if (sec) sec.hidden = true; return; }
    if (d.title) document.getElementById("svcTitle").textContent = d.title;
    box.innerHTML = "";
    cards.forEach(function (c) {
      var a = el("a", "svc-card"); a.href = c.link || "#";
      if (c.photo) { // photo card: real picture, title, one precise line
        box.className = "svc-ph";
        a.appendChild(SYM[c.symbol] ? pickSym(c.symbol) : el("span", "svc-shape"));
        if (SYM_NOTE[c.symbol]) a.appendChild(el("span", "svc-sym-note", SYM_NOTE[c.symbol])); // Adinkra meaning (adinkra.art): left edge of the title, centred on the symbol
        a.appendChild(el("h3", null, c.title)); if (c.text) a.appendChild(el("p", null, c.text));
        var im = document.createElement("img"); im.src = c.photo; im.alt = ""; im.loading = "lazy"; a.appendChild(im);
      } else { a.appendChild(pickIcon(c.icon, 30)); a.appendChild(el("h3", null, c.title)); }
      box.appendChild(a);
    });
    // touch screens have no hover: only the card nearest the middle of the screen shows its photo
    if (box.className === "svc-ph" && window.matchMedia("(hover: none) and (pointer: coarse)").matches) {
      var tick = false, pick = function () {
        tick = false; var mid = innerHeight / 2, best = null, bd = innerHeight * 0.25;
        [].forEach.call(box.children, function (a) { var r = a.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = a; } });
        [].forEach.call(box.children, function (a) { a.classList.toggle("in", a === best); });
      };
      addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(pick); } }, { passive: true }); pick();
    }
  }).catch(function () {});

  // values block, shared by the about page and the home page
  function renderValues(d) {
    txt0("abValuesTitle", d.valuesTitle);
    var vals = (d.values || []).filter(function (v) { return v.title; }), box = document.getElementById("abValues");
    if (!box) return;
    if (!vals.length) { var vs = document.getElementById("values"); if (vs) vs.hidden = true; return; }
    box.className = "val-ph"; box.innerHTML = "";
    vals.forEach(function (v) { // one member photo per value, the word on it, the sentence on hover
      var r = el("div", "val"); r.tabIndex = 0;
      if (v.photo) { var im = el("img"); im.src = v.photo; im.alt = ""; im.loading = "lazy"; r.appendChild(im); }
      var cap = el("div", "val-cap"); cap.appendChild(el("h3", "val-w", v.title));
      if (v.text) cap.appendChild(el("p", "val-t", v.text));
      r.appendChild(cap); box.appendChild(r);
    });
    if (window.matchMedia("(max-width: 900px)").matches) { // touch screens: open the photo nearest the middle, or the one tapped
      var vt = false, vpick = function () { vt = false; var mid = innerHeight / 2, best = null, bd = Infinity;
        [].forEach.call(box.children, function (a) { var q = a.getBoundingClientRect(), dd = Math.abs(q.top + q.height / 2 - mid); if (dd < bd) { bd = dd; best = a; } });
        [].forEach.call(box.children, function (a) { a.classList.toggle("in", a === best); }); };
      addEventListener("scroll", function () { if (!vt) { vt = true; requestAnimationFrame(vpick); } }, { passive: true });
      [].forEach.call(box.children, function (a) { a.addEventListener("click", function () { [].forEach.call(box.children, function (b) { b.classList.toggle("in", b === a); }); }); });
      vpick();
    }
  }
  function txt0(id, v) { var n = document.getElementById(id); if (n && v) n.textContent = v; }
  if (!document.getElementById("abTitle") && document.getElementById("abValues")) getJSON("data/about/about.json").then(function (d) { if (d) renderValues(d); }).catch(function () {});

  // about page texts, values and activity grid (data/about/about.json)
  getJSON("data/about/about.json").then(function (d) {
    if (!d || !document.getElementById("abTitle")) return;
    function txt(id, v) { var n = document.getElementById(id); if (n && v) n.textContent = v; }
    txt("abTitle", d.title); txt("abIntro", d.intro); txt("abWhat", d.whatText);
    // presentation text: one paragraph per item, the first replaces the static one
    var story = (d.story || []).map(function (s) { return typeof s === "string" ? s : s.text; }).filter(Boolean);
    if (story.length) {
      var first = document.getElementById("abWhat"), after = first;
      first.textContent = story[0];
      story.slice(1).forEach(function (s) { var p = el("p", "lead ab-more", s); after.parentNode.insertBefore(p, after.nextSibling); after = p; });
    }
    var abq = document.getElementById("abQuote");
    if (abq) { if (d.quote) abq.textContent = "\u201c" + d.quote + "\u201d"; else abq.hidden = true; }
    txt("abValuesTitle", d.valuesTitle); txt("abJourneyTitle", d.journeyTitle);
    var abImg = document.getElementById("abPhoto");
    if (abImg) { if (d.photo) abImg.src = rel(d.photo); else if (abImg.parentNode) abImg.parentNode.hidden = true; }
    renderValues(d);
    var acts = (d.activities || []).filter(function (a) { return a.title; });
    if (!acts.length) { var jy = document.getElementById("journey"); if (jy) jy.hidden = true; }
    if (acts.length) getJSON("data/achievements/achievements.json").catch(function () { return {}; }).then(function (ach) {
      // owner 2026-12-11: "Our journey" as a timeline grouped by year (year taken from the green line, e.g. "Since May 2024")
      var MONTHS = ["january","february","march","april","may","june","july","august","september","october","november","december"];
      var ICON_SYM = { chat: "mate-masie", mic: "nyansapo", building: "akoma-ntoso", check: "mmara-krado" };
      var groups = {}, order = [];
      function add(key, it) { if (!groups[key]) { groups[key] = []; order.push(key); } groups[key].push(it); }
      ((ach && ach.items) || []).forEach(function (m) { var y = /\d{4}/.exec(m.yearLabel || ""); add(y ? y[0] : (m.yearLabel || ""), { ms: m, mo: MONTHS.indexOf((m.month || "").toLowerCase()) }); });
      acts.forEach(function (a) {
        var y = /\d{4}/.exec(a.label || ""), low = (a.label || "").toLowerCase(), mo = -1;
        MONTHS.forEach(function (m, i) { if (low.indexOf(m) > -1) mo = i; });
        add(y ? y[0] : (a.label || ""), { act: a, mo: mo });
      });
      order.sort(function (x, y) { var a = /^\d{4}$/.test(x) ? +x : 99999, b = /^\d{4}$/.test(y) ? +y : 99999; return a - b; });
      var ab = document.getElementById("abActs"); ab.innerHTML = ""; ab.className = "jy-list";
      var tl = document.getElementById("journeyList"); if (tl) tl.hidden = true;
      order.forEach(function (key) {
        var row = el("div", "jy"), yr = el("div", "jy-yr" + (/^\d{4}$/.test(key) ? "" : " word"), key), body = el("div", "jy-body"), cards = el("div", "jy-cards");
        groups[key].sort(function (x, y) { return (x.ms ? -1 : 0) - (y.ms ? -1 : 0) || x.mo - y.mo; }).forEach(function (it) {
          if (it.ms) { var m = el("div", "jy-ms"); m.appendChild(el("h3", null, it.ms.title)); if (it.ms.description) m.appendChild(el("p", null, it.ms.description)); body.appendChild(m); return; }
          var a = it.act, c = el("article", "jy-card" + (a.photo ? " ph" : ""));
          if (a.photo) { var i = el("img"); i.src = rel(a.photo); i.alt = a.title; i.loading = "lazy"; c.appendChild(i); }
          else { var sy = el("div", "jy-sym"); sy.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">' + (SYM[ICON_SYM[a.icon]] || SYM["adinkrahene"]) + "</svg>"; c.appendChild(sy); }
          var t = el("div", "jy-t");
          if (it.mo > -1) t.appendChild(el("span", "jy-k", MONTHS[it.mo]));
          t.appendChild(el("h3", null, a.title));
          if (a.subtitle) t.appendChild(el("p", null, a.subtitle));
          c.appendChild(t); cards.appendChild(c);
        });
        if (cards.children.length) body.appendChild(cards);
        row.appendChild(yr); row.appendChild(body); ab.appendChild(row);
      });
    });
  }).catch(function () {});

  // about page: chronology of the presidents (data/about/chronology.json)
  getJSON("data/about/chronology.json").then(function (d) {
    var box = document.getElementById("chrono");
    if (!box) return;
    var items = ((d && d.items) || []).filter(function (p) { return p.name; });
    if (!items.length) { document.getElementById("chronology").hidden = true; return; }
    if (d.title) document.getElementById("chronoTitle").textContent = d.title;
    box.innerHTML = "";
    items.forEach(function (p) {
      var row = el("div", "ch"), card = el("div", "ch-card");
      if (p.period) card.appendChild(el("span", "ch-y", p.period));
      var h3 = el("h3", null, p.name);
      if (p.countryCode) {
        var fl = el("img", "ch-flag");
        fl.src = "https://flagcdn.com/w40/" + p.countryCode.toLowerCase() + ".png";
        fl.alt = p.country || "";
        fl.width = 21; fl.height = 16; fl.loading = "lazy";
        h3.appendChild(fl);
      }
      card.appendChild(h3);
      if (p.title) card.appendChild(el("p", null, p.title));
      if (p.current) card.appendChild(el("span", "ch-now", "In office"));
      if (p.bio) {
        var btn = el("button", "ch-more");
        btn.type = "button";
        btn.setAttribute("aria-expanded", "false");
        btn.innerHTML = '<span>Read the biography</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
        btn.addEventListener("click", function () {
          row.classList.toggle("open");
          btn.setAttribute("aria-expanded", row.classList.contains("open") ? "true" : "false");
        });
        card.appendChild(btn);
        card.appendChild(el("div", "ch-bio", p.bio));
      }
      row.appendChild(card);
      var av = el("div", "ch-av");
      if (p.photo) { var im = el("img"); im.src = rel(p.photo); im.alt = p.name; av.appendChild(im); }
      else { var w = p.name.trim().split(/\s+/); av.textContent = (w[0][0] + w[w.length - 1][0]).toUpperCase(); }
      row.appendChild(av);
      box.appendChild(row);
    });
  }).catch(function () {});

  // contact channel icons, shared by the contact page and the footer (data/contact/contact.json)
  var CH_ICONS = {
    email: ['s', '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'],
    instagram: ['s', '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/>'],
    facebook: ['f', '<path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5H17V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.4H8v3.2h2.6v8z"/>'],
    linkedin: ['f', '<path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.5c0-1.3 0-3-1.9-3s-2.2 1.4-2.2 2.9V21H9z"/>'],
    tiktok: ['f', '<path d="M16.6 3c.4 2.4 1.9 3.9 4.4 4.1v3.3c-1.5.1-2.9-.4-4.3-1.3v6.2c0 3.9-3.2 6.7-6.9 6.1-2.6-.4-4.6-2.6-4.8-5.3-.3-3.6 2.8-6.6 6.4-6.1v3.4c-1.3-.4-2.9.3-3.2 1.7-.4 1.5.7 3 2.2 3.1 1.5.1 2.6-1 2.6-2.5V3z"/>'],
    youtube: ['f', '<path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.8 15.1V8.9l5.8 3.1z"/>'],
    whatsapp: ['s', '<path d="M3 21l1.7-4.6A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 9.5c.3 2 1.5 3.4 3.5 4.3l1.2-1.1 2 .8c-.2 1-.9 1.6-2 1.6-3 0-6-3-6-6 0-1.1.6-1.8 1.6-2l.8 2z"/>'],
    phone: ['s', '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.8 2z"/>'],
    link: ['s', '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>']
  };
  function chIcon(name, size) {
    var ic = CH_ICONS[name] || CH_ICONS.link;
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" ' + (ic[0] === "f" ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"') + ' aria-hidden="true">' + ic[1] + "</svg>";
  }
  // footer: round social icons (under the logo on desktop, on the bottom line on tablet and phone)
  var fsBoxes = document.querySelectorAll(".foot-social");
  if (fsBoxes.length) getJSON("data/contact/contact.json").then(function (d) {
    var list = ((d && d.channels) || []).filter(function (c) { return c.name && c.url && c.icon !== "email"; });
    [].forEach.call(fsBoxes, function (fs) {
      list.forEach(function (c) {
        var a = el("a"); a.href = c.url; a.setAttribute("aria-label", c.name); a.title = c.name; a.target = "_blank"; a.rel = "noopener"; a.innerHTML = chIcon(c.icon, 18); fs.appendChild(a);
      });
    });
  }).catch(function () {});

  // statutes page: the two PDFs, adoption line and questions (data/statutes/statutes.json)
  if (document.getElementById("stMeta")) getJSON("data/statutes/statutes.json").then(function (d) {
    function link(id, url) { var n = document.getElementById(id); if (n && url) n.href = rel(url); }
    link("stEnView", d.pdf_en); link("stTrView", d.pdf_tr);
    if (d.last_adopted) document.getElementById("stMeta").textContent = "Adopted " + d.last_adopted;
    var olds = ((d && d.versions) || []).filter(function (v) { return v.label && v.pdf; });
    if (olds.length) {
      var ul = document.getElementById("stOldList");
      olds.forEach(function (v) {
        var li = el("li"), t = el("div"), a = el("a", "btn ghost", "View");
        t.appendChild(el("b", null, v.label)); if (v.date) t.appendChild(el("span", null, v.date));
        a.href = rel(v.pdf); a.target = "_blank"; a.rel = "noopener";
        li.appendChild(t); li.appendChild(a); ul.appendChild(li);
      });
      document.getElementById("stOld").hidden = false;
    }
    var faq = ((d && d.faq) || []).filter(function (f) { return f.q && f.a; }), box = document.getElementById("stFaq");
    if (faq.length) {
      box.innerHTML = "";
      faq.forEach(function (f, k) { var dt = el("details"); if (!k) dt.open = true; dt.appendChild(el("summary", null, f.q)); dt.appendChild(el("p", null, f.a)); box.appendChild(dt); });
    }
  }).catch(function () {});

  // join page (data/join/join.json): steps, fee (hidden while empty), apply link
  if (document.getElementById("jList")) getJSON("data/join/join.json").then(function (d) {
    if (d.title) document.getElementById("jTitle").textContent = d.title;
    if (d.intro) document.getElementById("jIntro").textContent = d.intro;
    var steps = (d.steps || []).filter(function (x) { return x.title; }), ol = document.getElementById("jList");
    ol.innerHTML = "";
    if (!steps.length) { ol.appendChild(el("p", "empty-note", "Bientôt disponible.")); }
    steps.forEach(function (x, k) { var c = el("div", "svc-card val"); c.appendChild(pickIcon(x.icon || "check", 30)); c.appendChild(el("span", "j-step", "Step " + (k + 1))); c.appendChild(el("h3", null, x.title)); if (x.text) c.appendChild(el("p", null, x.text)); ol.appendChild(c); });
    if (d.fee) {
      document.getElementById("jFeeAmount").textContent = d.fee;
      document.getElementById("jFeeNote").textContent = d.feeNote || "";
      if (d.iban) { document.getElementById("jIbanVal").textContent = d.iban; document.getElementById("jIban").hidden = false; }
      document.getElementById("jFee").hidden = false;
    }
    if (d.cardNote) { var jc = document.getElementById("jCard"); jc.textContent = d.cardNote; jc.hidden = false; }
    if (d.applyUrl) document.getElementById("jApply").href = d.applyUrl;
  }).catch(function () {});

  // contact page: ways to reach UENIT (data/contact/contact.json)
  getJSON("data/contact/contact.json").then(function (d) {
    var box = document.getElementById("ctChannels");
    if (!box) return;
    if (d.intro) document.getElementById("ctIntro").textContent = d.intro;
    ((d && d.channels) || []).filter(function (c) { return c.name && c.url; }).forEach(function (c) {
      var a = el("a", "ct-ch"); a.href = c.url; if (/^https?:/.test(c.url)) { a.target = "_blank"; a.rel = "noopener"; }
      var s = el("span", "ct-ico"); s.innerHTML = chIcon(c.icon, 20);
      a.appendChild(s);
      var t = el("span"); t.appendChild(el("b", null, c.name)); if (c.handle) t.appendChild(el("small", null, c.handle)); a.appendChild(t);
      box.appendChild(a);
    });
  }).catch(function () {});

  // home "What's new": the most recently published item still running (upcoming event, "both", or live announcement); only that one is shown (owner, 2026-12-08).
  // A "both" publication is one card: its date is the event date, it links to the announcement page.
  getJSON("data/publications/publications.json").then(function (d) {
    var box = document.getElementById("news");
    if (!box) return;
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var all = items(d), cards = [];
    all.filter(function (p) { var t = new Date(p.endDate || p.startDate); return p.type !== "announcement" && p.startDate && !isNaN(t) && t >= today; })
      .sort(function (a, b) { return new Date(a.startDate) - new Date(b.startDate); })
      .forEach(function (p) { cards.push({ when: p.startDate, p: p, href: p.type === "both" ? "announcement.html?id=" + encodeURIComponent(p.id) : "event.html" }); });
    all.filter(function (p) { return p.type === "announcement" && annActive(p); })
      .sort(function (a, b) { return new Date(b.publishedAt) - new Date(a.publishedAt); })
      .forEach(function (p) { cards.push({ when: p.publishedAt, p: p, href: "announcement.html?id=" + encodeURIComponent(p.id) }); });
    // newest publication first; an event without publishedAt counts from its start date
    cards.forEach(function (k) { k.pub = new Date(k.p.publishedAt || k.p.startDate); });
    cards = cards.sort(function (a, b) { return b.pub - a.pub; }).slice(0, 1);
    if (!cards.length) { document.getElementById("latest").hidden = true; return; }
    cards.forEach(function (k) {
      var c = el("a", "card news-card"), img = firstImg(k.p); c.href = k.href;
      if (img) { var w = el("div", "news-img"), i = el("img"); i.src = rel(img); i.alt = ""; i.loading = "lazy"; w.appendChild(i); fitImg(w, i); c.appendChild(w); }
      var body = el("div", "news-body"), when = new Date(k.when);
      body.appendChild(el("span", "date", isNaN(when) ? "" : when.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })));
      body.appendChild(el("h3", null, k.p.title));
      if (k.p.summary) body.appendChild(el("p", "news-sum", k.p.summary));
      c.appendChild(body); box.appendChild(c);
    });
    var more = el("a", "svc-card"); more.href = "announcements.html";
    var ico = el("span", "svc-ico"); ico.innerHTML = '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    more.appendChild(ico); more.appendChild(el("h3", null, "All announcements")); box.appendChild(more);
  }).catch(function () {});
  // an announcement is shown until its "show until" day, else 30 days after publication; a "both" until its event day
  function annActive(a) { var d = a.showUntil || (a.type === 'both' ? (a.endDate || a.startDate) : ''); var t = d ? new Date(d) : new Date(new Date(a.publishedAt).getTime() + 30 * 864e5); if (d) t.setHours(23, 59, 59, 999); return !isNaN(t) && t >= new Date(); }
  function firstImg(a) { var f = a.images && a.images[0]; return f && (typeof f === "string" ? f : f.image || f.src); }

  // announcements page: the notices still running, newest first, with a search field and tag chips
  getJSON("data/publications/publications.json").then(function (d) {
    var box = document.getElementById("annList");
    if (!box) return;
    var live = items(d).filter(function (p) { return p.type !== "event" && p.title && annActive(p); })
      .sort(function (a, b) { return new Date(b.publishedAt) - new Date(a.publishedAt); });
    if (!live.length) { var at = document.querySelector(".ann-tools"); if (at) at.hidden = true; document.getElementById("annNone").hidden = false; return; }
    var tags = [];
    live.forEach(function (p) { (p.tags || []).forEach(function (t) { if (t && tags.indexOf(t) < 0) tags.push(t); }); });
    tags.sort();
    var chips = document.getElementById("annTags"), q = document.getElementById("annQ"), noMatch = document.getElementById("annNoMatch"), tag = "";
    function addChip(label, value, on) {
      var b = el("button", "chip" + (on ? " on" : ""), label); b.type = "button"; b.dataset.tag = value;
      b.addEventListener("click", function () { tag = value; chips.querySelectorAll(".chip").forEach(function (c) { c.classList.toggle("on", c === b); }); draw(); });
      chips.appendChild(b);
    }
    if (tags.length > 1) { chips.hidden = false; addChip("All", "", true); tags.forEach(function (t) { addChip(t, t, false); }); }
    function card(p) {
      var c = el("a", "ann-item"); c.href = "announcement.html?id=" + encodeURIComponent(p.id);
      var img = firstImg(p);
      if (img) { var w = el("div", "ann-thumb"), i = el("img"); i.src = rel(img); i.alt = ""; i.loading = "lazy"; w.appendChild(i); fitImg(w, i); c.appendChild(w); }
      var b = el("div", "ann-body"), meta = el("div", "ann-meta"), when = new Date(p.publishedAt);
      if (!isNaN(when)) meta.appendChild(el("time", null, when.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })));
      b.appendChild(meta);
      b.appendChild(el("h2", null, p.title));
      var ts = (p.tags || []).filter(Boolean);
      if (ts.length) { var tr = el("div", "ann-tags"); ts.forEach(function (t) { tr.appendChild(el("span", "ann-tag", t)); }); b.appendChild(tr); }
      if (p.summary) b.appendChild(el("p", null, p.summary));
      c.appendChild(b);
      var foot = el("div", "ann-foot"); foot.appendChild(el("span", "btn primary", "Read more")); c.appendChild(foot);
      return c;
    }
    function draw() {
      var s = q.value.trim().toLowerCase(), shown = 0;
      box.innerHTML = "";
      live.forEach(function (p) {
        if (tag && (p.tags || []).indexOf(tag) < 0) return;
        if (s && [p.title, p.summary, p.body].join(" ").toLowerCase().indexOf(s) < 0) return;
        box.appendChild(card(p)); shown++;
      });
      noMatch.hidden = shown !== 0;
    }
    q.addEventListener("input", draw);
    draw();
  }).catch(function () {});

  // articles: posts shown on the site (published is not false), newest first (data/blogs/blogs.json)
  function artPosts(d) {
    return ((d && d.posts) || []).filter(function (p) { return p.id && p.title && p.published !== false; })
      .sort(function (a, b) { return new Date(b.publishedAt) - new Date(a.publishedAt); });
  }
  function artMeta(p) {
    var when = new Date(p.publishedAt);
    return [p.category, p.author, isNaN(when) ? "" : when.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }), p.readingMinutes ? p.readingMinutes + " min read" : ""].filter(Boolean).join(" · ");
  }
  // articles list page
  getJSON("data/blogs/blogs.json").then(function (d) {
    var box = document.getElementById("artList");
    if (!box) return;
    var live = artPosts(d);
    if (!live.length) { var bt = document.querySelector(".ann-tools"); if (bt) bt.hidden = true; document.getElementById("artNone").hidden = false; return; }
    var tags = [];
    live.forEach(function (p) { if (p.category && tags.indexOf(p.category) < 0) tags.push(p.category); });
    tags.sort();
    var chips = document.getElementById("artTags"), q = document.getElementById("artQ"), noMatch = document.getElementById("artNoMatch"), tag = "";
    function addChip(label, value, on) {
      var b = el("button", "chip" + (on ? " on" : ""), label); b.type = "button";
      b.addEventListener("click", function () { tag = value; chips.querySelectorAll(".chip").forEach(function (c) { c.classList.toggle("on", c === b); }); draw(); });
      chips.appendChild(b);
    }
    if (tags.length) { chips.hidden = false; addChip("All", "", true); tags.forEach(function (t) { addChip(t, t, false); }); }
    function card(p) {
      var c = el("a", "ann-item art-card"); c.href = "blog.html?id=" + encodeURIComponent(p.id);
      if (p.image) { var w = el("div", "ann-thumb"), i = el("img"); i.src = rel(p.image); i.alt = ""; i.loading = "lazy"; w.appendChild(i); fitImg(w, i); c.appendChild(w); }
      var b = el("div", "ann-body"), when = new Date(p.publishedAt);
      b.appendChild(el("div", "ann-meta", [p.category, isNaN(when) ? "" : when.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })].filter(Boolean).join(" · ")));
      b.appendChild(el("h2", null, p.title.trim()));
      c.appendChild(b);
      return c;
    }
    function draw() {
      var s = q.value.trim().toLowerCase(), shown = 0;
      box.innerHTML = "";
      live.forEach(function (p) {
        if (tag && p.category !== tag) return;
        if (s && [p.title, p.category, p.excerpt, p.body, p.author].join(" ").toLowerCase().indexOf(s) < 0) return;
        box.appendChild(card(p)); shown++;
      });
      noMatch.hidden = shown !== 0;
    }
    q.addEventListener("input", draw);
    draw();
  }).catch(function () {});

  // one article (blog.html?id=...): centered reading column, cover under the title, author line, older/newer links
  getJSON("data/blogs/blogs.json").then(function (d) {
    var post = document.getElementById("artPost");
    if (!post) return;
    var id = new URLSearchParams(location.search).get("id"), all = artPosts(d), at = -1;
    all.forEach(function (x, k) { if (x.id === id) at = k; });
    var p = all[at];
    if (!p) { document.getElementById("artMissing").hidden = false; document.getElementById("artTitle").textContent = "Article not available"; return; }
    var LANG = { en: "English", tr: "Turkish", fr: "French" };
    document.title = p.title.trim() + " | UENIT";
    document.getElementById("artTitle").textContent = p.title.trim();
    if (p.category) { var cat = document.getElementById("artCat"); cat.textContent = p.category; cat.hidden = false; }
    var when = new Date(p.publishedAt), lang = p.lang || "fr";
    var info = [isNaN(when) ? "" : when.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }), p.readingMinutes ? p.readingMinutes + " min read" : "", lang !== "fr" ? "Text in " + (LANG[lang] || lang) : ""].filter(Boolean).join(" \u00b7 ");
    document.getElementById("artAuthor").textContent = p.author || "UENIT";
    document.getElementById("artInfo").textContent = info;
    if (p.authorAvatar) { var av = document.getElementById("artAvatar"); av.src = rel(p.authorAvatar); av.hidden = false; av.onerror = function () { av.hidden = true; }; }
    document.getElementById("artBy").hidden = false;
    if (p.image) { var im = document.getElementById("artImg"); im.src = rel(p.image); im.onerror = function () { document.getElementById("artCover").hidden = true; }; document.getElementById("artCover").hidden = false; }
    var b = document.getElementById("artBody");
    b.lang = lang;
    if (window.marked) b.innerHTML = marked.parse(p.body || p.excerpt || "", { breaks: true }); else b.textContent = p.body || p.excerpt || ""; // breaks: the line breaks typed by the author are kept (speeches, poems)
    document.getElementById("artSignBy").textContent = p.signedBy || p.author || "UENIT"; // the author is who published; signedBy is who signs the text
    document.getElementById("artSignDate").textContent = isNaN(when) ? "" : when.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    document.getElementById("artWA").href = "https://wa.me/?text=" + encodeURIComponent(p.title.trim() + " " + location.href);
    var cp = document.getElementById("artCopy");
    cp.addEventListener("click", function () {
      (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject()).then(function () { cp.textContent = "Link copied"; }, function () { cp.textContent = location.href; });
    });
    var nav = document.getElementById("artNav");
    function nlink(x, label, cls) { var a = el("a", cls); a.href = "blog.html?id=" + encodeURIComponent(x.id); a.appendChild(el("span", null, label)); a.appendChild(el("b", null, x.title.trim())); nav.appendChild(a); }
    if (all[at + 1]) nlink(all[at + 1], "\u2190 Older", "prev");
    if (all[at - 1]) nlink(all[at - 1], "Newer \u2192", "next");
    if (!nav.children.length) { var back = el("a", "prev", "\u2190 All articles"); back.href = "blogs.html"; nav.appendChild(back); }
    post.hidden = false;
  }).catch(function () { var m = document.getElementById("artMissing"); if (m) m.hidden = false; });

  // events page: upcoming first (soonest first), then past (latest first)
  getJSON("data/publications/publications.json").then(function (d) {
    var past = document.getElementById("evPast"), next = document.getElementById("evNext");
    if (!next) return; // events page (past + upcoming) and home (upcoming only)
    var now = new Date(), fmt = { day: "numeric", month: "long", year: "numeric" };
    var end = function (e) { var t = new Date(e.endDate || e.startDate); t.setHours(23, 59, 59); return t; };
    var list = items(d).filter(function (e) { return e.type !== "announcement" && e.startDate && !isNaN(new Date(e.startDate)); });
    var up = list.filter(function (e) { return end(e) >= now; }).sort(function (a, b) { return new Date(a.startDate) - new Date(b.startDate); });
    var old = list.filter(function (e) { return end(e) < now; }).sort(function (a, b) { return new Date(b.startDate) - new Date(a.startDate); });
    function card(e, big) {
      var c = el("article", "ev"), m = el("div", "ev-img");
      // owner's choice: upcoming cards show the big day; past cards show their photo when they have one
      if (!big && firstImg(e)) { var i = el("img"); i.src = rel(firstImg(e)); i.alt = ""; i.loading = "lazy"; m.appendChild(i); }
      else { var s = new Date(e.startDate); m.className += " ev-day"; m.appendChild(el("b", null, String(s.getDate()))); m.appendChild(el("span", null, s.toLocaleDateString("en-GB", { month: "long", year: "numeric" }))); }
      c.appendChild(m);
      var b = el("div", "ev-body");
      b.appendChild(el("span", "act-k", new Date(e.startDate).toLocaleDateString("en-GB", fmt)));
      b.appendChild(el("h3", null, e.title));
      if (e.summary) b.appendChild(el("p", null, e.summary));
      var where = [e.location, e.timeText].filter(Boolean).join(" · ");
      if (where) b.appendChild(el("p", "ev-meta", where));
      if (e.type === "both") { var ra = el("a", "more", "Read the announcement \u2192"); ra.href = "announcement.html?id=" + encodeURIComponent(e.id); b.appendChild(ra); }
      if (e.ctaUrl) { var r = el("a", "btn primary", e.ctaText || "Register"); r.href = e.ctaUrl; r.rel = "noopener"; b.appendChild(r); }
      c.appendChild(b); return c;
    }
    if (!past) { // home: only the latest event already held (upcoming ones are in "What's new")
      if (old[0]) next.appendChild(card(old[0])); else document.getElementById("events").hidden = true;
      return;
    }
    up.forEach(function (e) { next.appendChild(card(e, true)); });
    document.getElementById("evNone").hidden = up.length > 0;
    if (!old.length) { var ps = document.getElementById("past"); if (ps) ps.hidden = true; }
    old.slice(0, 3).forEach(function (e) { past.appendChild(card(e)); });
  }).catch(function () {});

})();

// navbar "Community" menu: opens on hover (CSS) and on click or tap; Escape or a click elsewhere closes it
(function () {
  var dds = document.querySelectorAll(".nav-dd");
  function close() { dds.forEach(function (d) { d.classList.remove("open"); d.querySelector(".nav-dd-btn").setAttribute("aria-expanded", "false"); }); }
  dds.forEach(function (d) {
    var b = d.querySelector(".nav-dd-btn");
    b.addEventListener("click", function (e) { e.stopPropagation(); var o = !d.classList.contains("open"); close(); d.classList.toggle("open", o); b.setAttribute("aria-expanded", o ? "true" : "false"); });
  });
  document.addEventListener("click", close);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
})();
