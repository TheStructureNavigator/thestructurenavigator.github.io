/* Galeria astrofotografii: statyczna, bez zależności. Dane: data/gallery.js (window.ASTRO_GALLERY), ścieżki względne do tego katalogu. */
(function () {
  "use strict";

  var UI = {
    en: {
      back: "← Portfolio", heading: "Astrophotography",
      lead: "Deep-sky images. Open a photo to zoom, pan and optionally show object markers.",
      title: "Astrophotography | TSN | TheStructureNavigator",
      markers: "Markers", info: "Info", close: "Close", previousPhoto: "Previous photo", nextPhoto: "Next photo",
      markersOff: "Markers unavailable", loadErr: "Could not load the gallery.",
      hd: "Loading full resolution…", about: "About", equipment: "Equipment", frames: "Frames", integration: "Total exposure", filter: "Filter", gain: "Gain", nights: "Nights", night: "Date", mode: "Mode", size: "Size", scale: "Scale",
      field: "Field of view", focal: "Focal length", objects: "Objects",
      catSize: "catalog size", names: "also", fine: "Marker positions come from catalogue coordinates (unless a note says otherwise) and show approximate locations, not the outlines of extended objects.",
      verified: "Marker positions verified against {n} stars in the image (rms {r} px).",
      noMarkers: "Object markers are not available for this image (no verified astrometric solution).",
      sources: "Sources", groups: { ngc: "NGC/M", ic: "IC", sh2: "Sh2", ldn: "LDN/B", star: "Stars" }, chipsOff: "No objects in this category",
      types: { SNR: "Supernova remnant", "*": "Star", "**": "Double star", HII: "HII region", DN: "Dark nebula", Neb: "Nebula", EmN: "Emission nebula", RfN: "Reflection nebula", PN: "Planetary nebula", OCl: "Open cluster", GCl: "Globular cluster", "Cl+N": "Cluster with nebulosity", "*Ass": "Stellar association", G: "Galaxy", GPair: "Galaxy pair", GGroup: "Galaxy group", Other: "Other object" }, kinds: { "emission-nebula": "Emission Nebula", "open-cluster": "Open Cluster", "planetary-nebula": "Planetary Nebula", mosaic: "Mosaic", snr: "Supernova Remnant", composition: "Composition" }, photos: "Photos", exposure: "exposure", soon: "Coming soon", flag: "Switch language to Polski", other: "pl", unit: "px"
    },
    pl: {
      back: "← Portfolio", heading: "Astrofotografia",
      lead: "Zdjęcia głębokiego nieba. Otwórz zdjęcie, aby przybliżać, przesuwać i opcjonalnie włączyć oznaczenia obiektów.",
      title: "Astrofotografia | TSN | TheStructureNavigator",
      markers: "Oznaczenia", info: "Info", close: "Zamknij", previousPhoto: "Poprzednie zdjęcie", nextPhoto: "Następne zdjęcie",
      markersOff: "Brak oznaczeń", loadErr: "Nie udało się wczytać galerii.",
      hd: "Ładowanie pełnej rozdzielczości…", about: "O zdjęciu", equipment: "Sprzęt", frames: "Klatki", integration: "Łączny czas naświetlania", filter: "Filtr", gain: "Gain", nights: "Noce", night: "Data", mode: "Tryb", size: "Rozmiar", scale: "Skala",
      field: "Pole widzenia", focal: "Ogniskowa", objects: "Obiekty",
      catSize: "rozmiar katalogowy", names: "także",
      fine: "Pozycje oznaczeń pochodzą ze współrzędnych katalogowych (chyba że notatka mówi inaczej) i wskazują przybliżone miejsca, a nie kontury obiektów rozległych.",
      verified: "Pozycje oznaczeń zweryfikowano na {n} gwiazdach w kadrze (rms {r} px).",
      noMarkers: "Oznaczenia obiektów nie są dostępne dla tego zdjęcia (brak zweryfikowanego rozwiązania astrometrycznego).",
      sources: "Źródła", groups: { ngc: "NGC/M", ic: "IC", sh2: "Sh2", ldn: "LDN/B", star: "Gwiazdy" }, chipsOff: "Brak obiektów w tej kategorii",
      types: { SNR: "Pozostałość po supernowej", "*": "Gwiazda", "**": "Gwiazda podwójna", HII: "Obszar HII", DN: "Ciemna mgławica", Neb: "Mgławica", EmN: "Mgławica emisyjna", RfN: "Mgławica refleksyjna", PN: "Mgławica planetarna", OCl: "Gromada otwarta", GCl: "Gromada kulista", "Cl+N": "Gromada z mgławicą", "*Ass": "Asocjacja gwiazd", G: "Galaktyka", GPair: "Para galaktyk", GGroup: "Grupa galaktyk", Other: "Inny obiekt" }, kinds: { "emission-nebula": "Mgławica emisyjna", "open-cluster": "Gromada otwarta", "planetary-nebula": "Mgławica planetarna", mosaic: "Mozaika", snr: "Pozostałość po supernowej", composition: "Kompozycja" }, photos: "Zdjęcia", exposure: "ekspozycja", soon: "Wkrótce", flag: "Switch language to English", other: "en", unit: "px"
    }
  };

  var $ = function (id) { return document.getElementById("astro-" + id); };
  var lang = pageLang();
  var data = null;
  var views = [], viewIndex = 0;
  var cardViews = Object.create(null);
  var cur = null;           // bieżące zdjęcie
  // katalog galerii wyznaczony z adresu tego skryptu (działa w podścieżce i z file://)
  var base = document.currentScript ? new URL(".", document.currentScript.src).href : new URL("astro/", document.baseURI).href;
  var pushed = false;       // czy wpis w historii zrobiliśmy my
  var lastFocus = null;

  function url(src) { return base + src; }
  function pageLang() { // język zarządzany przez assets/js/core/i18n.js (atrybut <html lang>)
    return (document.documentElement.lang || "").toLowerCase().indexOf("pl") === 0 ? "pl" : "en";
  }
  function t(k) { return UI[lang][k]; }
  function tr(o) { return (o && (o[lang] || o.en)) || ""; }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------- zakładka i język ---------- */
  function applyLang() {
    var lead = $("lead");
    if (lead) lead.textContent = t("lead");
    $("b-markers").textContent = t("markers");
    $("b-info").textContent = t("info");
    $("b-close").setAttribute("aria-label", t("close"));
    $("photo-prev").setAttribute("aria-label", t("previousPhoto"));
    $("photo-next").setAttribute("aria-label", t("nextPhoto"));
  }
  function onLangChange() {
    var l = pageLang();
    if (l === lang) return;
    lang = l;
    applyLang();
    renderGrid();
    if (cur) { renderViewerText(); buildChips(); buildTiles(); renderInfo(); if (selected != null) selectMarker(selected); else showCaption(); }
  }

  function renderGrid() {
    var ul = $("grid");
    ul.innerHTML = "";
    if (!data) return;
    var real = data.photos.filter(function (p) { return !p.placeholder && p.images; })[0];
    var ratio = real ? real.images.thumb.w + " / " + real.images.thumb.h : "1 / 1";
    data.photos.forEach(function (p) {
      var li = el("li");
      if (p.placeholder) { // miejsce na kolejne zdjęcie: nieklikalne
        var ph = el("div", "astro-card astro-ph");
        ph.style.aspectRatio = ratio;
        ph.appendChild(el("span", "astro-badge", p.type ? kindName(p) : UI[lang].soon));
        ph.appendChild(el("i", "astro-ph-ring"));
        ph.appendChild(el("b", null, p.title ? tr(p.title) : UI[lang].soon));
        li.appendChild(ph);
        ul.appendChild(li);
        return;
      }
      var a = el("a", "astro-card");
      a.setAttribute("data-id", p.id);
      a.href = "#";
      var photos = [p].concat(p.variants || []);
      var index = cardViews[p.id] || 0;
      renderCard(a, photos[index]);
      li.appendChild(a);
      if (photos.length > 1) {
        var nav = el("div", "astro-card-nav");
        var status = el("span", "sr-only");
        status.setAttribute("role", "status");
        [-1, 1].forEach(function (step) {
          var button = el("button", null, step < 0 ? "‹" : "›");
          button.type = "button";
          button.setAttribute("aria-label", t(step < 0 ? "previousPhoto" : "nextPhoto"));
          button.addEventListener("click", function () {
            index = (index + step + photos.length) % photos.length;
            cardViews[p.id] = index;
            renderCard(a, photos[index]);
            status.textContent = (index + 1) + " / " + photos.length;
          });
          nav.appendChild(button);
        });
        nav.appendChild(status);
        li.appendChild(nav);
      }
      ul.appendChild(li);
    });
  }

  function renderCard(a, p) {
    a.replaceChildren();
    var im;
    if (p.tiles) { // zestaw: osobne miniatury obok siebie (bez sklejania w jeden obraz)
      im = el("div", "astro-set");
      p.tiles.forEach(function (tl) {
        var ti = el("img");
        ti.src = url(tl.images.thumb.src);
        ti.width = tl.images.thumb.w;
        ti.height = tl.images.thumb.h;
        ti.loading = "lazy";
        ti.decoding = "async";
        ti.alt = tr(tl.label);
        im.appendChild(ti);
      });
    } else {
      im = el("img");
      im.src = url(p.images.thumb.src);
      im.width = p.images.thumb.w;
      im.height = p.images.thumb.h;
      im.loading = "lazy";
      im.decoding = "async";
      im.alt = tr(p.title) + (p.alt_title ? " (" + tr(p.alt_title) + ")" : "");
    }
    if (p.type) a.appendChild(el("span", "astro-badge", kindName(p)));
    var cap = el("span", "astro-cap");
    cap.appendChild(el("b", null, tr(p.title)));
    if (p.alt_title) cap.appendChild(el("small", "astro-alt", tr(p.alt_title)));
    var objs = (p.markers || []).filter(function (m) { return m.kind !== "star"; }).map(function (m) { return m.label; });
    if (objs.length) cap.appendChild(el("small", null, objs.join(" · ")));
    a.appendChild(im);
    a.appendChild(cap);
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
    V.max = Math.max(3, ((cur.images ? cur.images.zoom.w : cur.width) / V.bw) * 1.5);
    if (!keep) { var av = avail(); V.s = 1; V.tx = (av.w - V.bw) / 2; V.ty = (av.h - V.bh) / 2; }
    apply();
  }

  // obszar nieprzykryty przez panel Info (prawa strona na desktopie, dół na telefonie)
  function avail() {
    var aw = V.vw, ah = V.vh, p = $("info");
    if (infoOn && p && !p.hidden) {
      if (p.offsetWidth < V.vw * 0.9) aw = V.vw - p.offsetWidth; else ah = V.vh - p.offsetHeight;
    }
    return { w: aw, h: ah };
  }

  // gdy zdjęcie jest mniejsze niż okno, można je swobodnie przesuwać w jego granicach (nie jest przybite do środka)
  function clamp() {
    var w = V.bw * V.s, h = V.bh * V.s, a = avail();
    V.tx = w <= a.w ? Math.min(Math.max(V.tx, 0), a.w - w) : Math.min(0, Math.max(a.w - w, V.tx));
    V.ty = h <= a.h ? Math.min(Math.max(V.ty, 0), a.h - h) : Math.min(0, Math.max(a.h - h, V.ty));
  }

  function apply() {
    clamp();
    canvas.style.transform = "translate(" + V.tx + "px," + V.ty + "px) scale(" + V.s + ")";
    canvas.style.setProperty("--inv", String(1 / V.s));
    scheduleMarkers();
    maybeHD();
  }

  function zoomAt(px, py, ns) {
    ns = Math.min(V.max, Math.max(1, ns));
    var k = ns / V.s;
    V.tx = px - (px - V.tx) * k;
    V.ty = py - (py - V.ty) * k;
    V.s = ns;
    if (ns === 1) { var a = avail(); V.tx = (a.w - V.bw) / 2; V.ty = (a.h - V.bh) / 2; }
    apply();
  }
  function zoomBy(f) { zoomAt(V.vw / 2, V.vh / 2, V.s * f); }

  // wersja "zoom" ładowana dopiero, gdy "view" zaczyna być powiększana ponad natywną rozdzielczość
  function maybeHD() {
    if (V.hd || !cur || !cur.images) return; // zestaw ma zdjęcia w rozdzielczości natywnej
    var dpr = window.devicePixelRatio || 1;
    if (V.bw * V.s * dpr <= cur.images.view.w * 0.9) return;
    V.hd = true;
    var note = $("hd"), id = cur.id, src = url(cur.images.zoom.src);
    note.textContent = t("hd");
    note.hidden = false;
    var pre = new Image();
    pre.onload = function () {
      if (cur && cur.id === id) vimg.src = src;
      note.hidden = true;
    };
    pre.onerror = function () { note.hidden = true; }; // bez ponowień
    pre.src = src;
  }

  /* ---------- wskaźniki ---------- */
  var ptrs = {}, gesture = null;

  function onDown(e) {
    if (e.button > 0) return;
    // przyciski/podpis leżące na scenie nie startują przeciągania ani gestów (inaczej przechwycenie wskaźnika połyka ich kliknięcie)
    if (e.target.closest && e.target.closest(".zoomctl, .version-nav, .caption")) return;
    stage.setPointerCapture(e.pointerId);
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: e.target };
    var ids = Object.keys(ptrs);
    if (ids.length === 2) {
      var a = ptrs[ids[0]], b = ptrs[ids[1]];
      gesture = { d: Math.hypot(a.x - b.x, a.y - b.y), s: V.s, moved: true };
    } else if (ids.length === 1) {
      gesture = { moved: false, swipe: e.pointerType === "touch" && V.s === 1 && views.length > 1 };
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
    var dx = e.clientX - p.sx, dy = e.clientY - p.sy;
    if (e.type === "pointerup" && gesture && gesture.swipe && Math.abs(dx) >= 55 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
      changeView(dx < 0 ? 1 : -1);
      return;
    }
    if (e.type === "pointerup" && gesture && !gesture.moved && !Object.keys(ptrs).length) {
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

  function kindName(p) { return p.type ? (UI[lang].kinds[p.type] || p.type) : ""; }
  function typeName(m) { return UI[lang].types[m.type] || m.type; }
  function sizeText(m) {
    var s = m.size_arcmin;
    if (!s || !s[0]) return "";
    return s[1] && s[1] !== s[0] ? s[0] + "′ × " + s[1] + "′" : s[0] + "′";
  }

  var GROUPS = ["ngc", "ic", "sh2", "ldn", "star"];
  var groupOn = {};          // które kategorie są włączone
  var els = {};              // indeks znacznika -> element DOM (tylko widoczne w kadrze)
  var lw = {};               // indeks -> zmierzona szerokość podpisu (px)
  var rafPending = false;

  function markerCount(g) {
    return (cur.markers || []).filter(function (m) { return m.g === g; }).length;
  }

  function buildMarkers() { // dane i chipy; elementy DOM powstają dopiero dla znaczników widocznych w kadrze
    $("markers").innerHTML = "";
    els = {};
    lw = {};
    groupOn = {};
    GROUPS.forEach(function (g) { groupOn[g] = markerCount(g) > 0; });
    buildChips();
  }

  function buildChips() {
    var box = $("chips");
    box.innerHTML = "";
    box.setAttribute("aria-label", t("markers"));
    GROUPS.forEach(function (g) {
      var n = cur.markers ? markerCount(g) : 0;
      var b = el("button", "astro-chip");
      b.type = "button";
      b.setAttribute("data-g", g);
      b.appendChild(document.createTextNode(UI[lang].groups[g]));
      b.appendChild(el("i", null, String(n)));
      b.setAttribute("aria-pressed", String(!!groupOn[g]));
      if (!n) { b.disabled = true; b.title = t("chipsOff"); }
      b.addEventListener("click", function () { setGroup(g, !groupOn[g]); });
      box.appendChild(b);
    });
    box.hidden = !markersOn;
  }

  function setGroup(g, on) {
    groupOn[g] = on;
    var b = $("chips").querySelector('[data-g="' + g + '"]');
    if (b) b.setAttribute("aria-pressed", String(on));
    if (!on && selected != null && cur.markers[selected].g === g) selectMarker(null);
    updateMarkers();
  }

  function createMarker(i) {
    var m = cur.markers[i];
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
    $("markers").appendChild(mk);
    lw[i] = inn.querySelector(".lbl").offsetWidth; // podpis jest wtedy jeszcze widoczny
    els[i] = mk;
    return mk;
  }

  function scheduleMarkers() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(function () { rafPending = false; updateMarkers(); });
  }

  // Znaczniki poza kadrem lub z wyłączonej kategorii nie istnieją w DOM. Podpisy układane zachłannie wg priorytetu
  // (kolejność w JSON): kolidujący podpis jest ukrywany, a po przybliżeniu robi się dla niego miejsce.
  function updateMarkers() {
    if (!cur || !cur.markers) return;
    var ms = cur.markers, W = V.vw, H = V.vh, margin = 40, placed = [], labels = 0;
    Object.keys(els).forEach(function (k) { if (!markersOn) { els[k].remove(); delete els[k]; } });
    if (!markersOn) return;
    var order = [];
    if (selected != null) order.push(selected);
    for (var i = 0; i < ms.length; i++) if (i !== selected) order.push(i);
    var seen = {}, vis = [];
    order.forEach(function (i) { // 1) widoczne znaczniki; wszystkie pierścienie są przeszkodami dla podpisów
      var m = ms[i];
      var sx = V.tx + m.x * V.bw * V.s, sy = V.ty + m.y * V.bh * V.s;
      if (!(groupOn[m.g] && sx > -margin && sx < W + margin && sy > -margin && sy < H + margin)) return;
      seen[i] = true;
      var half = i === selected ? 17 : 14;
      placed.push({ x: sx - half, y: sy - half, w: half * 2, h: half * 2 });
      vis.push({ i: i, m: m, sx: sx, sy: sy });
    });
    vis.forEach(function (o) { // 2) podpisy wg priorytetu, z czterema możliwymi pozycjami
      var i = o.i, m = o.m, sx = o.sx, sy = o.sy;
      var e = els[i] || createMarker(i);
      var big = i === selected;
      var w = big ? m.label.length * 7.6 + 12 : (lw[i] || m.label.length * 6.4 + 12), h = big ? 20 : 16;
      var gx = big ? 24 : 18, gy = big ? 20 : 15;
      // pozycje podpisu względem pierścienia: prawo (domyślna), lewo, góra, dół
      var cand = [
        { x: sx + gx, y: sy - h / 2, w: w, h: h }, { x: sx - gx - w, y: sy - h / 2, w: w, h: h },
        { x: sx - w / 2, y: sy - gy - h, w: w, h: h }, { x: sx - w / 2, y: sy + gy, w: w, h: h }
      ];
      var pick = -1, spare = -1;
      for (var k = 0; k < 4; k++) {
        var r = cand[k];
        if (placed.some(function (q) { return r.x < q.x + q.w && r.x + r.w > q.x && r.y < q.y + q.h && r.y + r.h > q.y; })) continue;
        if (spare < 0) spare = k;
        if (r.x >= 0 && r.y >= 0 && r.x + r.w <= W && r.y + r.h <= H) { pick = k; break; } // wolna i w całości w oknie
      }
      if (pick < 0) pick = spare;                 // wolna, ale częściowo poza oknem
      if (pick < 0 && big) pick = 0;              // wybrany obiekt zawsze ma podpis
      var ok = pick >= 0 && (big || labels < 120);
      e.classList.toggle("nolbl", !ok);
      e.classList.toggle("sel", big);
      ["r", "l", "t", "b"].forEach(function (c, k) { e.classList.toggle("pl-" + c, ok && k === pick); });
      if (ok) { placed.push(cand[pick]); labels++; }
    });
    Object.keys(els).forEach(function (k) { if (!seen[k]) { els[k].remove(); delete els[k]; } });
  }
  function renderMarkerLabels() { showCaption(); }

  function setMarkers(on) {
    markersOn = on && !!cur.markers;
    $("b-markers").setAttribute("aria-pressed", String(markersOn));
    $("markers").hidden = !markersOn;
    $("chips").hidden = !markersOn;
    if (!markersOn) selectMarker(null);
    updateMarkers();
  }

  function selectMarker(i) {
    selected = i == null || !cur.markers ? null : +i;
    updateMarkers();
    document.querySelectorAll("#astro-info li button").forEach(function (n) {
      var on = +n.getAttribute("data-i") === selected;
      n.classList.toggle("sel", on);
      if (on && infoOn && n.scrollIntoView) n.scrollIntoView({ block: "nearest" });
    });
    showCaption();
  }

  function showCaption() {
    var c = $("caption");
    if (selected == null || !markersOn || infoOn) { c.hidden = true; return; }
    var m = cur.markers[selected];
    c.innerHTML = "";
    c.appendChild(el("b", null, m.label));
    var line = [typeName(m)];
    if (m.mag != null) line.push("V " + m.mag);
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
    if (!groupOn[m.g]) setGroup(m.g, true);
    var ns = Math.max(V.s, Math.min(V.max, 3));
    // środek widocznej części zdjęcia (panel Info zasłania prawą stronę albo dół)
    var av = avail(), aw = av.w, ah = av.h;
    V.s = ns;
    V.tx = aw / 2 - m.x * V.bw * ns;
    V.ty = ah / 2 - m.y * V.bh * ns;
    apply();
    selectMarker(i);
  }

  function fmtDate(iso) { // "2026-10-22" -> "22 October 2026" / "22 października 2026"
    var p = iso.split("-");
    return new Intl.DateTimeFormat(lang === "pl" ? "pl-PL" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
      .format(new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])));
  }
  function fmtExposure(e) { return e < 1 ? "1/" + Math.round(1 / e) + " s" : e + " s"; }
  function framesText(n) {
    if (lang === "pl") {
      var m10 = n % 10, m100 = n % 100;
      return n + " " + (n === 1 ? "klatka" : (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) ? "klatki" : "klatek");
    }
    return n + (n === 1 ? " frame" : " frames");
  }
  function tileTitle(tl) { return tr(tl.label) + (tl.illumination != null ? " · " + tl.illumination + "%" : ""); }

  // zdjęcia zestawu: każde jest osobnym obrazem ułożonym na wspólnym płótnie (wspólny zoom i przesuwanie)
  function buildParts() {
    var box = $("parts");
    box.innerHTML = "";
    (cur.tiles || []).forEach(function (tl) {
      var im = el("img", "astro-part");
      im.src = url(tl.images.view.src);
      im.width = tl.images.view.w;
      im.height = tl.images.view.h;
      im.alt = tr(tl.label);
      im.draggable = false;
      im.decoding = "async";
      im.style.left = tl.x * 100 + "%";
      im.style.top = tl.y * 100 + "%";
      im.style.width = tl.w * 100 + "%";
      im.style.height = tl.h * 100 + "%";
      box.appendChild(im);
    });
  }
  function focusTile(i) { // dopasuj jedno zdjęcie zestawu do widocznej części okna
    var tl = cur.tiles[i], av = avail();
    var sc = Math.min(av.w / (tl.w * V.bw), av.h / (tl.h * V.bh)) * 0.96;
    V.s = Math.max(1, Math.min(V.max, sc));
    V.tx = av.w / 2 - (tl.x + tl.w / 2) * V.bw * V.s;
    V.ty = av.h / 2 - (tl.y + tl.h / 2) * V.bh * V.s;
    apply();
  }

  // podpisy kafelków kompozycji (stały rozmiar na ekranie, kotwica w lewym dolnym rogu kafelka)
  function buildTiles() {
    var box = $("tiles");
    box.innerHTML = "";
    (cur.tiles || []).forEach(function (tl) {
      var a = el("div", "tile-cap"), inn = el("div", "tile-cap-in");
      a.style.left = tl.x * 100 + "%";
      a.style.top = (tl.y + tl.h) * 100 + "%";
      a.style.width = tl.w * 100 + "%";
      var caption = [];
      if (tl.date) caption.push(fmtDate(tl.date));
      if (cur.id !== "solar-phases") caption.push(tileTitle(tl));
      if (!caption.length) return;
      inn.appendChild(el("small", null, caption.join(" · ")));
      a.appendChild(inn);
      box.appendChild(a);
    });
  }

  function fmtDuration(sec) {
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60, out = [];
    if (h) out.push(h + " h");
    if (m) out.push(m + " min");
    if (s || !out.length) out.push(s + " s");
    return out.join(" ");
  }
  function fmtNights(n) { // "4–5 listopada 2026" / "4–5 November 2026"
    function d(x) { var p = x.split("-"); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
    var f = new Intl.DateTimeFormat(lang === "pl" ? "pl-PL" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    var a = d(n[0]), b = d(n[n.length - 1]);
    return n.length > 1 && f.formatRange ? f.formatRange(a, b) : f.format(a);
  }

  function renderInfo() {
    var box = $("info");
    box.innerHTML = "";
    box.appendChild(el("h3", null, tr(cur.title)));
    if (cur.alt_title) box.appendChild(el("p", "astro-alt", tr(cur.alt_title)));
    box.appendChild(el("p", null, tr(cur.description)));
    box.appendChild(el("h4", null, t("about")));
    var dl = el("dl");
    function row(k, v) { if (v) { dl.appendChild(el("dt", null, k)); dl.appendChild(el("dd", null, v)); } }
    row(t("equipment"), cur.equipment);
    var q = cur.acq;
    if (q) { // dane ekspozycji z nagłówka FITS / konfiguracji
      if (q.frames) row(t("frames"), q.frames + (q.exposure_s ? " × " + q.exposure_s + " s" : ""));
      if (q.total_s) row(t("integration"), fmtDuration(q.total_s) + " (" + q.total_s + " s)");
      row(t("filter"), q.filter);
      if (q.gain != null) row(t("gain"), String(q.gain));
      if (q.mode) row(t("mode"), UI[lang].kinds[q.mode] || q.mode);
      if (q.nights && q.nights.length) row(q.nights.length > 1 ? t("nights") : t("night"), fmtNights(q.nights));
    }
    row(t("size"), cur.width + " × " + cur.height + " px");
    if (cur.scale_arcsec_px) row(t("scale"), cur.scale_arcsec_px + "″/px");
    if (cur.fov_deg) row(t("field"), cur.fov_deg[0] + "° × " + cur.fov_deg[1] + "°");
    row(t("focal"), cur.focal_length_mm ? Math.round(cur.focal_length_mm) + " mm" : "");
    box.appendChild(dl);
    if (cur.tiles) { // kompozycja: lista zdjęć z fazą, datą, liczbą klatek i ekspozycją
      box.appendChild(el("h4", null, t("photos")));
      var tl = el("ul", "astro-tiles-list");
      cur.tiles.forEach(function (x, i) {
        var li = el("li"), b = el("button"), sub = [];
        b.type = "button";
        b.appendChild(el("b", null, tileTitle(x)));
        if (x.date) sub.push(fmtDate(x.date));
        if (x.frames) sub.push(framesText(x.frames));
        if (x.exposure_s) sub.push(t("exposure") + " " + fmtExposure(x.exposure_s));
        if (sub.length) b.appendChild(el("small", null, sub.join(" · ")));
        b.addEventListener("click", function () { focusTile(i); });
        li.appendChild(b);
        tl.appendChild(li);
      });
      box.appendChild(tl);
    }

    if (cur.markers) {
      box.appendChild(el("h4", null, t("objects")));
      GROUPS.forEach(function (g) {
        var idx = [];
        cur.markers.forEach(function (m, i) { if (m.g === g) idx.push(i); });
        if (!idx.length) return;
        var det = el("details", "astro-grp");
        det.open = true;
        det.appendChild(el("summary", null, UI[lang].groups[g] + " · " + idx.length));
        var ul = el("ul");
        idx.forEach(function (i) {
          var m = cur.markers[i], li = el("li"), b = el("button");
          b.type = "button";
          b.appendChild(el("b", null, m.label));
          var sub = [typeName(m)];
          if (m.mag != null) sub.push("V " + m.mag);
          sub = sub.concat(m.names || []);
          var sz = sizeText(m);
          if (sz) sub.push(sz);
          b.appendChild(el("small", null, sub.join(" · ")));
          if (m.note) b.appendChild(el("small", "astro-note", m.note));
          b.setAttribute("data-i", i);
          b.addEventListener("click", function () { focusMarker(i); });
          li.appendChild(b);
          ul.appendChild(li);
        });
        det.appendChild(ul);
        box.appendChild(det);
      });
      var v = cur.validation || {};
      box.appendChild(el("p", "fine", t("fine")));
      if (v.matched) box.appendChild(el("p", "fine", t("verified").replace("{n}", v.matched).replace("{r}", v.rms_px)));
      if (cur.credits && cur.credits.length) box.appendChild(el("p", "fine", t("sources") + ": " + cur.credits.join("; ") + "."));
    } else if (!cur.tiles) {
      box.appendChild(el("p", "fine", t("noMarkers")));
    }
  }

  function setInfo(on) {
    infoOn = on;
    $("info").hidden = !on;
    $("viewer").classList.toggle("astro-info-open", on); // przycisk wyrównania schodzi z drogi panelowi
    $("b-info").setAttribute("aria-pressed", String(on));
    showCaption();
    if (cur && V.bw) apply(); // granice przesuwania zależą od tego, czy panel zasłania część okna
  }

  function renderViewerText() {
    var vt = $("v-title");
    vt.textContent = "";
    if (cur.type) vt.appendChild(el("span", "astro-badge", kindName(cur)));
    vt.appendChild(document.createTextNode(tr(cur.title)));
    if (cur.alt_title) vt.appendChild(el("span", "astro-alt-inline", " · " + tr(cur.alt_title)));
    var bm = $("b-markers");
    bm.textContent = t("markers");
    bm.disabled = !cur.markers;
    bm.title = cur.markers ? "" : t("markersOff");
    $("b-info").textContent = t("info");
    vimg.alt = tr(cur.title) + (cur.alt_title ? " (" + tr(cur.alt_title) + ")" : "");
  }

  /* ---------- otwieranie / zamykanie ---------- */
  function openPhoto(id) {
    var p = data && data.photos.filter(function (x) { return x.id === id; })[0];
    var v = $("viewer");
    if (!p) { if (!v.hidden) hideViewer(); return; }
    if (views.length && views[0].id === id && !v.hidden) return;
    lastFocus = document.activeElement;
    views = [p].concat(p.variants || []);
    viewIndex = cardViews[id] || 0;
    showView(false, false);
    hideUI();
    stage.focus({ preventScroll: true });
  }

  function changeView(step) {
    if (views.length < 2) return;
    viewIndex = (viewIndex + step + views.length) % views.length;
    showView(markersOn, infoOn);
  }

  function showView(keepMarkers, keepInfo) {
    var p = views[viewIndex];
    cur = p;
    lastTap.t = 0;
    V.hd = false;
    selected = null;
    canvas.classList.toggle("astro-set", !!p.tiles);
    vimg.hidden = !!p.tiles;
    if (p.images) {
      vimg.src = url(p.images.view.src);
      vimg.width = p.images.view.w;
      vimg.height = p.images.view.h;
    } else vimg.removeAttribute("src");
    buildParts();
    $("hd").hidden = true;
    $("viewer").hidden = false;
    document.body.classList.add("astro-lock");
    $("version-nav").hidden = views.length < 2;
    $("photo-number").textContent = (viewIndex + 1) + " / " + views.length;
    renderViewerText();
    buildMarkers();
    buildTiles();
    setMarkers(keepMarkers);
    renderInfo();
    setInfo(keepInfo);
    layout(false);
  }

  function hideViewer() {
    $("viewer").hidden = true;
    document.body.classList.remove("astro-lock");
    vimg.removeAttribute("src");
    $("parts").innerHTML = "";
    cur = null;
    views = [];
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function closeViewer() {
    if (pushed) { pushed = false; history.back(); } // popstate zamknie podgląd
    else hideViewer();
  }
  function onPop() { if (cur && !$("viewer").hidden) { pushed = false; hideViewer(); } }

  function onKey(e) {
    if ($("viewer").hidden) return;
    var k = e.key, step = 80;
    if (k === "Escape") { if (infoOn) setInfo(false); else closeViewer(); }
    else if (k === "+" || k === "=") zoomBy(1.4);
    else if (k === "-" || k === "_") zoomBy(1 / 1.4);
    else if (k === "0") { layout(false); }
    else if (k === "m" || k === "M") { if (cur.markers) setMarkers(!markersOn); }
    else if (k === "i" || k === "I") setInfo(!infoOn);
    else if ((k === "ArrowLeft" || k === "ArrowRight") && V.s === 1 && views.length > 1) {
      changeView(k === "ArrowRight" ? 1 : -1);
    }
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

  /* ---------- pasek i zoom widoczne tylko po ruchu kursora (lub dotknięciu) ---------- */
  var idleTimer = null;
  function sleepUI() {
    var v = $("viewer");
    if (v.querySelector(".vbar:hover, .zoomctl:hover, .vbar:focus-within, .zoomctl:focus-within")) { wakeUI(); return; }
    v.classList.add("astro-idle");
  }
  function wakeUI() {
    $("viewer").classList.remove("astro-idle");
    clearTimeout(idleTimer);
    idleTimer = setTimeout(sleepUI, 2500);
  }
  function hideUI() { clearTimeout(idleTimer); $("viewer").classList.add("astro-idle"); }

  /* ---------- start ---------- */
  var loaded = false;
  function load() { // miniatury ładują się dopiero po wejściu w zakładkę (lazy + ukryty kontener)
    if (loaded) return;
    loaded = true;
    if (window.ASTRO_GALLERY) { data = window.ASTRO_GALLERY; renderGrid(); }
    else $("grid").replaceChildren(el("li", null, t("loadErr")));
  }

  function init() {
    if (!document.getElementById("astronomy-tab")) return;
    stage = $("stage"); canvas = $("canvas"); vimg = $("v-img");
    lang = pageLang();
    applyLang();
    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerup", onUp);
    stage.addEventListener("pointercancel", onUp);
    stage.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("dblclick", function (e) { e.preventDefault(); });
    $("z-fit").addEventListener("click", function () { layout(false); });
    $("b-markers").addEventListener("click", function () { setMarkers(!markersOn); });
    $("b-info").addEventListener("click", function () { setInfo(!infoOn); });
    $("b-close").addEventListener("click", closeViewer);
    $("photo-prev").addEventListener("click", function () { changeView(-1); });
    $("photo-next").addEventListener("click", function () { changeView(1); });
    ["pointermove", "pointerdown", "keydown"].forEach(function (ev) { $("viewer").addEventListener(ev, wakeUI); });
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", function () { if (cur) layout(V.s > 1); });
    window.addEventListener("popstate", onPop);
    new MutationObserver(onLangChange).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

    $("grid").addEventListener("click", function (e) {
      var a = e.target.closest("a.astro-card");
      if (!a) return;
      e.preventDefault();
      history.pushState({ astro: a.getAttribute("data-id") }, "");
      pushed = true;
      openPhoto(a.getAttribute("data-id"));
    });
    document.querySelectorAll('.filter-button-group button[data-filter=".gal_astronomy"]').forEach(function (b) {
      b.addEventListener("click", load);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
