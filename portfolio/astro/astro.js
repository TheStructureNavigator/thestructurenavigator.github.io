/* Galeria astrofotografii: statyczna, bez zależności. Dane: data/gallery.json (ścieżki względne). */
(function () {
  "use strict";

  var STORAGE_KEY = "tsn-language"; // ten sam klucz co reszta serwisu (assets/js/i18n.js)
  var UI = {
    en: {
      back: "← Portfolio", heading: "Astrophotography",
      lead: "Deep-sky images. Open a photo to zoom, pan and optionally show object markers.",
      title: "Astrophotography | TSN | TheStructureNavigator",
      markers: "Markers", info: "Info", close: "Close",
      markersOff: "Markers unavailable", loadErr: "Could not load the gallery.",
      hd: "Loading full resolution…", about: "About", equipment: "Equipment", size: "Size", scale: "Scale",
      field: "Field of view", focal: "Focal length", objects: "Objects",
      catSize: "catalog size", names: "also", fine: "Marker positions come from catalogue coordinates and show approximate locations, not the outlines of extended objects.",
      verified: "Marker positions verified against {n} stars in the image (rms {r} px).",
      noMarkers: "Object markers are not available for this image (no verified astrometric solution).",
      sources: "Sources", srcCat: "Objects: OpenNGC (CC BY-SA 4.0).", srcStar: "52 Cygni: Gaia DR3.",
      types: { SNR: "Supernova remnant", "*": "Star" }, flag: "Switch language to Polski", other: "pl", unit: "px"
    },
    pl: {
      back: "← Portfolio", heading: "Astrofotografia",
      lead: "Zdjęcia głębokiego nieba. Otwórz zdjęcie, aby przybliżać, przesuwać i opcjonalnie włączyć oznaczenia obiektów.",
      title: "Astrofotografia | TSN | TheStructureNavigator",
      markers: "Oznaczenia", info: "Info", close: "Zamknij",
      markersOff: "Brak oznaczeń", loadErr: "Nie udało się wczytać galerii.",
      hd: "Ładowanie pełnej rozdzielczości…", about: "O zdjęciu", equipment: "Sprzęt", size: "Rozmiar", scale: "Skala",
      field: "Pole widzenia", focal: "Ogniskowa", objects: "Obiekty",
      catSize: "rozmiar katalogowy", names: "także",
      fine: "Pozycje oznaczeń pochodzą ze współrzędnych katalogowych i wskazują przybliżone miejsca, a nie kontury obiektów rozległych.",
      verified: "Pozycje oznaczeń zweryfikowano na {n} gwiazdach w kadrze (rms {r} px).",
      noMarkers: "Oznaczenia obiektów nie są dostępne dla tego zdjęcia (brak zweryfikowanego rozwiązania astrometrycznego).",
      sources: "Źródła", srcCat: "Obiekty: OpenNGC (CC BY-SA 4.0).", srcStar: "52 Cygni: Gaia DR3.",
      types: { SNR: "Pozostałość po supernowej", "*": "Gwiazda" }, flag: "Switch language to English", other: "en", unit: "px"
    }
  };

  var $ = function (id) { return document.getElementById(id); };
  var lang = detectLang();
  var data = null;
  var cur = null;           // bieżące zdjęcie
  var pushed = false;       // czy wpis w historii zrobiliśmy my
  var lastFocus = null;

  function detectLang() {
    var s = null;
    try { s = (localStorage.getItem(STORAGE_KEY) || "").toLowerCase().split("-")[0]; } catch (e) {}
    if (s === "pl" || s === "en") return s;
    var l = (navigator.languages && navigator.languages[0]) || navigator.language || "en";
    return l.toLowerCase().indexOf("pl") === 0 ? "pl" : "en";
  }
  function t(k) { return UI[lang][k]; }
  function tr(o) { return (o && (o[lang] || o.en)) || ""; }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------- strona i język ---------- */
  function applyLang() {
    document.documentElement.lang = lang;
    document.title = t("title");
    document.querySelectorAll("[data-i18n]").forEach(function (n) { n.textContent = t(n.getAttribute("data-i18n")); });
    var sw = $("lang");
    sw.innerHTML = "";
    var b = el("button", "language-switcher__button");
    b.type = "button";
    b.setAttribute("aria-label", t("flag"));
    var img = el("img", "language-switcher__flag");
    img.src = "../../images/flags/" + t("other") + ".svg";
    img.alt = "";
    b.appendChild(img);
    b.addEventListener("click", function () {
      lang = t("other");
      try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
      applyLang();
      renderGrid();
      if (cur) { renderViewerText(); renderInfo(); renderMarkerLabels(); }
    });
    sw.appendChild(b);
    $("b-markers").textContent = t("markers");
    $("b-info").textContent = t("info");
    $("b-close").setAttribute("aria-label", t("close"));
  }

  function renderGrid() {
    var ul = $("grid");
    ul.innerHTML = "";
    if (!data) return;
    data.photos.forEach(function (p) {
      var li = el("li");
      var a = el("a", "card");
      a.href = "#" + p.id;
      var im = el("img");
      im.src = p.images.thumb.src;
      im.width = p.images.thumb.w;
      im.height = p.images.thumb.h;
      im.loading = "lazy";
      im.decoding = "async";
      im.alt = tr(p.title);
      var cap = el("span", null, tr(p.title));
      a.appendChild(im);
      a.appendChild(cap);
      li.appendChild(a);
      ul.appendChild(li);
    });
  }

  /* ---------- podgląd: stan pan/zoom ---------- */
  var stage, canvas, vimg, V = { vw: 0, vh: 0, bw: 0, bh: 0, s: 1, tx: 0, ty: 0, max: 8, hd: false };

  function layout(keep) {
    V.vw = stage.clientWidth;
    V.vh = stage.clientHeight;
    var ar = cur.width / cur.height;
    V.bw = Math.min(V.vw, V.vh * ar);
    V.bh = V.bw / ar;
    canvas.style.width = V.bw + "px";
    canvas.style.height = V.bh + "px";
    V.max = Math.max(3, (cur.images.zoom.w / V.bw) * 1.5);
    if (!keep) { V.s = 1; V.tx = (V.vw - V.bw) / 2; V.ty = (V.vh - V.bh) / 2; }
    apply();
  }

  function clamp() {
    var w = V.bw * V.s, h = V.bh * V.s;
    V.tx = w <= V.vw ? (V.vw - w) / 2 : Math.min(0, Math.max(V.vw - w, V.tx));
    V.ty = h <= V.vh ? (V.vh - h) / 2 : Math.min(0, Math.max(V.vh - h, V.ty));
  }

  function apply() {
    clamp();
    canvas.style.transform = "translate(" + V.tx + "px," + V.ty + "px) scale(" + V.s + ")";
    canvas.style.setProperty("--inv", String(1 / V.s));
    maybeHD();
  }

  function zoomAt(px, py, ns) {
    ns = Math.min(V.max, Math.max(1, ns));
    var k = ns / V.s;
    V.tx = px - (px - V.tx) * k;
    V.ty = py - (py - V.ty) * k;
    V.s = ns;
    apply();
  }
  function zoomBy(f) { zoomAt(V.vw / 2, V.vh / 2, V.s * f); }

  // wersja "zoom" ładowana dopiero, gdy "view" zaczyna być powiększana ponad natywną rozdzielczość
  function maybeHD() {
    if (V.hd || !cur) return;
    var dpr = window.devicePixelRatio || 1;
    if (V.bw * V.s * dpr <= cur.images.view.w * 0.9) return;
    V.hd = true;
    var note = $("hd"), id = cur.id, src = cur.images.zoom.src;
    note.textContent = t("hd");
    note.hidden = false;
    var pre = new Image();
    pre.onload = function () {
      if (cur && cur.id === id) vimg.src = src;
      note.hidden = true;
    };
    pre.onerror = function () { V.hd = false; note.hidden = true; };
    pre.src = src;
  }

  /* ---------- wskaźniki ---------- */
  var ptrs = {}, gesture = null;

  function onDown(e) {
    if (e.button > 0) return;
    stage.setPointerCapture(e.pointerId);
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: e.target };
    var ids = Object.keys(ptrs);
    if (ids.length === 2) {
      var a = ptrs[ids[0]], b = ptrs[ids[1]];
      gesture = { d: Math.hypot(a.x - b.x, a.y - b.y), s: V.s, moved: true };
    } else if (ids.length === 1) {
      gesture = { moved: false };
    }
    stage.classList.add("drag");
  }

  function onMove(e) {
    var p = ptrs[e.pointerId];
    if (!p) return;
    var ids = Object.keys(ptrs);
    var r = stage.getBoundingClientRect();
    if (ids.length >= 2) {
      var a = ptrs[ids[0]], b = ptrs[ids[1]];
      p.x = e.clientX; p.y = e.clientY;
      var d = Math.hypot(a.x - b.x, a.y - b.y);
      if (gesture && gesture.d) zoomAt((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, gesture.s * d / gesture.d);
      return;
    }
    var dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (!gesture.moved && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 5) gesture.moved = true;
    if (gesture.moved) { V.tx += dx; V.ty += dy; apply(); }
  }

  var lastTap = { t: 0, x: 0, y: 0 };
  function onUp(e) {
    var p = ptrs[e.pointerId];
    if (!p) return;
    delete ptrs[e.pointerId];
    if (!Object.keys(ptrs).length) stage.classList.remove("drag");
    if (gesture && !gesture.moved && !Object.keys(ptrs).length) {
      var mk = p.t && p.t.closest && p.t.closest(".mk");
      var now = Date.now(), r = stage.getBoundingClientRect();
      if (mk) { selectMarker(mk.getAttribute("data-i")); lastTap.t = 0; return; }
      if (now - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) {
        zoomAt(e.clientX - r.left, e.clientY - r.top, V.s > 1.5 ? 1 : Math.min(V.max, 3.5));
        lastTap.t = 0;
      } else {
        lastTap = { t: now, x: e.clientX, y: e.clientY };
        selectMarker(null);
      }
    }
    if (Object.keys(ptrs).length === 1) { // po pinchu kontynuuj przesuwanie jednym palcem
      var rest = ptrs[Object.keys(ptrs)[0]];
      gesture = { moved: true };
      rest.sx = rest.x; rest.sy = rest.y;
    }
  }

  function onWheel(e) {
    e.preventDefault();
    var r = stage.getBoundingClientRect();
    var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    zoomAt(e.clientX - r.left, e.clientY - r.top, V.s * Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0018)));
  }

  /* ---------- oznaczenia i panele ---------- */
  var markersOn = false, infoOn = false, selected = null;

  function typeName(m) { return UI[lang].types[m.type] || m.type; }
  function sizeText(m) {
    var s = m.size_arcmin;
    if (!s || !s[0]) return "";
    return s[1] && s[1] !== s[0] ? s[0] + "′ × " + s[1] + "′" : s[0] + "′";
  }

  function buildMarkers() {
    var box = $("markers");
    box.innerHTML = "";
    (cur.markers || []).forEach(function (m, i) {
      var mk = el("div", "mk" + (m.kind === "star" ? " star" : ""));
      mk.setAttribute("data-i", i);
      mk.style.left = m.x * 100 + "%";
      mk.style.top = m.y * 100 + "%";
      var inn = el("div", "mk-in");
      var ring = el("button", "ring");
      ring.type = "button";
      ring.setAttribute("aria-label", m.label);
      ring.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectMarker(i); } });
      inn.appendChild(ring);
      inn.appendChild(el("span", "lbl", m.label));
      mk.appendChild(inn);
      box.appendChild(mk);
    });
    box.hidden = !markersOn;
  }
  function renderMarkerLabels() { /* etykiety to nazwy własne (nie tłumaczone), ale podpis i panel zależą od języka */ showCaption(); }

  function setMarkers(on) {
    markersOn = on && !!cur.markers;
    $("b-markers").setAttribute("aria-pressed", String(markersOn));
    $("markers").hidden = !markersOn;
    if (!markersOn) selectMarker(null);
  }

  function selectMarker(i) {
    selected = i == null || !cur.markers ? null : +i;
    document.querySelectorAll(".mk").forEach(function (n) { n.classList.toggle("sel", +n.getAttribute("data-i") === selected); });
    showCaption();
  }

  function showCaption() {
    var c = $("caption");
    if (selected == null || !markersOn || infoOn) { c.hidden = true; return; }
    var m = cur.markers[selected];
    c.innerHTML = "";
    c.appendChild(el("b", null, m.label));
    var line = [typeName(m)];
    if (m.names && m.names.length) line.push(m.names.join(", "));
    c.appendChild(el("span", null, line.join(" · ")));
    var sz = sizeText(m);
    if (sz) c.appendChild(el("span", null, t("catSize") + ": " + sz));
    if (m.note) c.appendChild(el("span", null, m.note));
    c.hidden = false;
  }

  function focusMarker(i) {
    var m = cur.markers[i];
    if (!markersOn) setMarkers(true);
    var ns = Math.max(V.s, Math.min(V.max, 3));
    V.s = ns;
    V.tx = V.vw / 2 - m.x * V.bw * ns;
    V.ty = V.vh / 2 - m.y * V.bh * ns;
    apply();
    selectMarker(i);
    setInfo(false);
  }

  function renderInfo() {
    var box = $("info");
    box.innerHTML = "";
    box.appendChild(el("h3", null, tr(cur.title)));
    box.appendChild(el("p", null, tr(cur.description)));
    box.appendChild(el("h4", null, t("about")));
    var dl = el("dl");
    function row(k, v) { if (v) { dl.appendChild(el("dt", null, k)); dl.appendChild(el("dd", null, v)); } }
    row(t("equipment"), cur.equipment);
    row(t("size"), cur.width + " × " + cur.height + " px");
    row(t("scale"), cur.scale_arcsec_px + "″/px");
    row(t("field"), cur.fov_deg[0] + "° × " + cur.fov_deg[1] + "°");
    row(t("focal"), cur.focal_length_mm ? Math.round(cur.focal_length_mm) + " mm" : "");
    box.appendChild(dl);

    if (cur.markers) {
      box.appendChild(el("h4", null, t("objects")));
      var ul = el("ul");
      cur.markers.forEach(function (m, i) {
        var li = el("li"), b = el("button");
        b.type = "button";
        b.appendChild(el("b", null, m.label));
        var sub = [typeName(m)].concat(m.names || []);
        var sz = sizeText(m);
        if (sz) sub.push(sz);
        b.appendChild(el("small", null, sub.join(" · ")));
        b.addEventListener("click", function () { focusMarker(i); });
        li.appendChild(b);
        ul.appendChild(li);
      });
      box.appendChild(ul);
      var v = cur.validation || {};
      box.appendChild(el("p", "fine", t("fine")));
      if (v.matched) box.appendChild(el("p", "fine", t("verified").replace("{n}", v.matched).replace("{r}", v.rms_px)));
      var src = [t("srcCat")];
      if (cur.markers.some(function (m) { return m.kind === "star"; })) src.push(t("srcStar"));
      box.appendChild(el("p", "fine", t("sources") + ": " + src.join(" ")));
    } else {
      box.appendChild(el("p", "fine", t("noMarkers")));
    }
  }

  function setInfo(on) {
    infoOn = on;
    $("info").hidden = !on;
    $("b-info").setAttribute("aria-pressed", String(on));
    showCaption();
  }

  function renderViewerText() {
    $("v-title").textContent = tr(cur.title);
    var bm = $("b-markers");
    bm.textContent = t("markers");
    bm.disabled = !cur.markers;
    bm.title = cur.markers ? "" : t("markersOff");
    $("b-info").textContent = t("info");
    vimg.alt = tr(cur.title);
  }

  /* ---------- otwieranie / zamykanie ---------- */
  function openPhoto(id) {
    var p = data && data.photos.filter(function (x) { return x.id === id; })[0];
    var v = $("viewer");
    if (!p) { if (!v.hidden) hideViewer(); return; }
    if (cur && cur.id === id && !v.hidden) return;
    lastFocus = document.activeElement;
    cur = p;
    V.hd = false;
    selected = null;
    vimg.src = p.images.view.src;
    vimg.width = p.images.view.w;
    vimg.height = p.images.view.h;
    $("hd").hidden = true;
    v.hidden = false;
    document.body.classList.add("lock");
    renderViewerText();
    buildMarkers();
    setMarkers(false); // oznaczenia domyślnie wyłączone
    renderInfo();
    setInfo(false);
    layout(false);
    $("b-close").focus();
  }

  function hideViewer() {
    $("viewer").hidden = true;
    document.body.classList.remove("lock");
    vimg.removeAttribute("src");
    cur = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function closeViewer() {
    if (location.hash) {
      if (pushed) { pushed = false; history.back(); }
      else { history.replaceState(null, "", location.pathname + location.search); hideViewer(); }
    } else hideViewer();
  }

  function onHash() { openPhoto(decodeURIComponent(location.hash.slice(1))); }

  function onKey(e) {
    if ($("viewer").hidden) return;
    var k = e.key, step = 80;
    if (k === "Escape") { if (infoOn) setInfo(false); else closeViewer(); }
    else if (k === "+" || k === "=") zoomBy(1.4);
    else if (k === "-" || k === "_") zoomBy(1 / 1.4);
    else if (k === "0") { layout(false); }
    else if (k === "m" || k === "M") { if (cur.markers) setMarkers(!markersOn); }
    else if (k === "i" || k === "I") setInfo(!infoOn);
    else if (k === "ArrowLeft") { V.tx += step; apply(); }
    else if (k === "ArrowRight") { V.tx -= step; apply(); }
    else if (k === "ArrowUp") { V.ty += step; apply(); }
    else if (k === "ArrowDown") { V.ty -= step; apply(); }
    else if (k === "Tab") { // prosty focus trap
      var f = Array.prototype.filter.call($("viewer").querySelectorAll("button:not([disabled])"), function (n) { return n.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    } else return;
    if (k !== "Tab") e.preventDefault();
  }

  /* ---------- start ---------- */
  function init() {
    stage = $("stage"); canvas = $("canvas"); vimg = $("v-img");
    applyLang();
    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerup", onUp);
    stage.addEventListener("pointercancel", onUp);
    stage.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("dblclick", function (e) { e.preventDefault(); });
    $("z-in").addEventListener("click", function () { zoomBy(1.5); });
    $("z-out").addEventListener("click", function () { zoomBy(1 / 1.5); });
    $("z-fit").addEventListener("click", function () { layout(false); });
    $("b-markers").addEventListener("click", function () { setMarkers(!markersOn); });
    $("b-info").addEventListener("click", function () { setInfo(!infoOn); });
    $("b-close").addEventListener("click", closeViewer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", function () { if (cur) layout(V.s > 1); });
    window.addEventListener("hashchange", onHash);
    $("grid").addEventListener("click", function (e) { if (e.target.closest("a.card")) pushed = true; });

    fetch("data/gallery.json")
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { data = j; renderGrid(); if (location.hash) onHash(); })
      .catch(function () { $("grid").replaceWith(Object.assign(el("p", "lead", t("loadErr")))); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
