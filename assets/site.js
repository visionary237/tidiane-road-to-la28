/* Tidiane Diop — Road to LA28 · V2
   Menu, compteurs, galerie, formulaires, partage, carte narrative et journal.
   Données : JSON embarqué (#site-data), remplaçable par l'endpoint public de Marine Ford OS (config.js). */
(function () {
  "use strict";
  var cfg = window.SITE_CONFIG || {};
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Menu mobile ---------- */
  var btn = document.querySelector(".menu-btn");
  var mnav = document.getElementById("mobile-nav");
  if (btn && mnav) {
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      mnav.hidden = open;
      btn.querySelector(".txt").textContent = open ? "Menu" : "Fermer";
    });
  }

  document.querySelectorAll("[data-current-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Comptes à rebours (jours avant une date AAAA-MM-JJ) ---------- */
  document.querySelectorAll("[data-countdown]").forEach(function (el) {
    var p = el.getAttribute("data-countdown").split("-");
    var target = new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1);
    var days = Math.max(0, Math.ceil((target - Date.now()) / 86400000));
    el.textContent = days.toLocaleString("fr-FR");
  });

  /* ---------- Copier ---------- */
  document.querySelectorAll("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var text = b.getAttribute("data-copy");
      var label = b.textContent;
      var done = function () { b.textContent = "Copié"; setTimeout(function () { b.textContent = label; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { selectCode(b); });
      } else { selectCode(b); }
    });
  });
  function selectCode(b) {
    var code = b.parentElement.querySelector("code");
    if (!code) return;
    var r = document.createRange(); r.selectNodeContents(code);
    var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
  }

  /* ---------- Partage d'un épisode ---------- */
  document.querySelectorAll("[data-share]").forEach(function (b) {
    b.addEventListener("click", function () {
      var url = location.href.split("#")[0] + "#" + b.getAttribute("data-share");
      var title = b.getAttribute("data-title") + " — Tidiane Diop";
      if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
      var label = b.textContent;
      var ok = function () { b.textContent = "Lien copié"; setTimeout(function () { b.textContent = label; }, 1800); };
      var fail = function () { b.textContent = "Copiez l’adresse de la page"; setTimeout(function () { b.textContent = label; }, 2400); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, fail); else fail();
    });
  });

  /* ---------- Galerie ---------- */
  var gallery = document.querySelector(".gallery");
  var lb = document.getElementById("lightbox");
  if (gallery && lb) {
    var lbImg = lb.querySelector("img"), lbCap = lb.querySelector("figcaption"), closeBtn = lb.querySelector(".close"), lastFocus = null;
    var close = function () { lb.hidden = true; lbImg.removeAttribute("src"); if (lastFocus) lastFocus.focus(); };
    gallery.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-full]");
      if (!b) return;
      lastFocus = b;
      lbImg.src = b.getAttribute("data-full");
      lbImg.alt = b.querySelector("img").alt;
      lbCap.textContent = b.getAttribute("data-caption") || "";
      lb.hidden = false;
      closeBtn.focus();
    });
    closeBtn.addEventListener("click", close);
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !lb.hidden) close(); });
  }

  /* ---------- Formulaires ---------- */
  function notice(el, msg, isError) {
    el.hidden = false;
    el.className = "notice" + (isError ? " error" : "");
    el.textContent = msg;
    el.focus();
  }
  function postJSON(url, data) {
    return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r; });
  }

  var form = document.getElementById("contact-form");
  if (form) {
    var started = Date.now();
    var status = document.getElementById("form-status");
    var type = document.getElementById("f-type");
    var h = (location.hash || "").replace("#", "");
    if (type && h) { for (var i = 0; i < type.options.length; i++) { if (type.options[i].value === h) type.value = h; } }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      if (form.website.value !== "" || Date.now() - started < 3000) { notice(status, "Votre demande n'a pas pu être envoyée. Merci de réessayer dans quelques secondes.", true); return; }
      var data = {
        entreprise: form.entreprise.value.trim(), secteur: form.secteur.value, nom: form.nom.value.trim(),
        fonction: form.fonction.value.trim(), email: form.email.value.trim(), type_partenariat: form.type.value,
        budget: form.budget.value, message: form.message.value.trim(), consentement: form.consent.checked,
        texte_consentement: document.getElementById("consent-text").textContent.trim(),
        page: location.pathname, date: new Date().toISOString(), source: "site-tidiane-road-to-la28"
      };
      if (!cfg.crmEndpoint) {
        notice(status, "Le formulaire n'est pas encore relié au CRM : votre demande n'a pas été envoyée. Écrivez au management à " + (cfg.contactEmail || "marinefordmanagement@gmail.com") + ".", false);
        return;
      }
      var submit = form.querySelector("[type=submit]");
      submit.disabled = true; submit.textContent = "Envoi…";
      postJSON(cfg.crmEndpoint, data)
        .then(function () { form.reset(); notice(status, "Merci, votre demande est bien arrivée. Le management vous répond sous 72 heures ouvrées.", false); })
        .catch(function () { notice(status, "L'envoi a échoué. Vérifiez votre connexion puis réessayez, ou écrivez au management.", true); })
        .then(function () { submit.disabled = false; submit.textContent = "Envoyer la demande"; });
    });
  }

  var nl = document.getElementById("newsletter-form");
  if (nl) {
    var nlStart = Date.now();
    var nlStatus = document.getElementById("nl-status");
    nl.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!nl.checkValidity()) { nl.reportValidity(); return; }
      if (nl.website.value !== "" || Date.now() - nlStart < 2000) { notice(nlStatus, "Inscription refusée. Réessayez dans quelques secondes.", true); return; }
      if (!cfg.newsletterEndpoint) {
        notice(nlStatus, "Les inscriptions ne sont pas encore ouvertes : aucun email n'a été enregistré. En attendant, suivez le parcours sur Instagram @tidiboy29.", false);
        return;
      }
      postJSON(cfg.newsletterEndpoint, { email: nl.email.value.trim(), consentement: true, date: new Date().toISOString(), source: "site-tidiane-road-to-la28" })
        .then(function () { nl.reset(); notice(nlStatus, "C'est noté : vous recevrez les prochains épisodes.", false); })
        .catch(function () { notice(nlStatus, "L'inscription a échoué. Réessayez plus tard.", true); });
    });
  }

  /* ---------- Données ---------- */
  var dataEl = document.getElementById("site-data");
  if (!dataEl) return;
  var DATA;
  try { DATA = JSON.parse(dataEl.textContent); } catch (e) { return; }

  /* ---------- The Journey · Expedition Map ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function picture(name, alt, sizes, lazy) {
    return '<picture><source type="image/avif" srcset="assets/img/' + name + '-800.avif 800w, assets/img/' + name + '-1600.avif 1600w" sizes="' + sizes + '">' +
      '<img src="assets/img/' + name + '-800.webp" srcset="assets/img/' + name + '-800.webp 800w, assets/img/' + name + '-1600.webp 1600w" sizes="' + sizes + '" alt="' + esc(alt) + '"' + (lazy === false ? "" : ' loading="lazy"') + ' decoding="async"></picture>';
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }

  // Glyphes de marqueurs : dessins originaux, taille selon l'importance de l'épisode
  var GLYPH = {
    log: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="4.5" class="fillc"/></svg>',
    checkpoint: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" class="ring"/><circle cx="12" cy="12" r="3.6" class="fillc"/></svg>',
    territory: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="13" class="ring"/><circle cx="16" cy="16" r="7.5" class="fillc"/></svg>',
    boss: '<svg viewBox="0 0 36 36"><path d="M18 2 34 18 18 34 2 18Z" class="ring"/><path d="M18 10 26 18 18 26 10 18Z" class="fillc"/></svg>',
    victory: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="8" class="fillc"/><path d="M9 29C4 23 4 15 9 9M31 29c5-6 5-14 0-20" class="ring"/><path d="M8 24l-4 1M7 18H3M8 13 5 10M32 24l4 1M33 18h4M32 13l3-3" class="ring"/></svg>',
    treasure: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" class="ring thin"/><path d="M24 3 28 20 45 24 28 28 24 45 20 28 3 24 20 20Z" class="fillc"/><circle cx="24" cy="24" r="3" class="hole"/></svg>'
  };
  var GAP_DESK = { log: 104, checkpoint: 128, territory: 160, boss: 160, victory: 160, treasure: 200 };
  var GAP_MOB = { log: 96, checkpoint: 112, territory: 136, boss: 136, victory: 136, treasure: 160 };

  // Save Game : progression de lecture du visiteur (pas celle de Tidiane), stockée sur cet appareil
  var SAVE_KEY = "tidiane-road-to-la28:save";
  function loadSave() { try { var s = JSON.parse(window.localStorage.getItem(SAVE_KEY) || "null"); if (s && s.visited) return s; } catch (e) {} return { visited: [], last: null }; }
  function writeSave(s) { try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) {} }

  // Petite fonction pseudo-aléatoire déterministe pour dessiner des îles stables
  function rng(seed) { var x = seed || 1; return function () { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }; }
  function island(cx, cy, rx, ry, seed, k) {
    var r = rng(seed), n = 14, pts = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2, j = 0.78 + r() * 0.34;
      pts.push([cx + Math.cos(a) * rx * j * k, cy + Math.sin(a) * ry * j * k]);
    }
    var d = "";
    for (var t = 0; t < n; t++) {
      var p0 = pts[(t - 1 + n) % n], p1 = pts[t], p2 = pts[(t + 1) % n], p3 = pts[(t + 2) % n];
      if (!t) d = "M" + p1[0].toFixed(1) + "," + p1[1].toFixed(1);
      d += " C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + "," + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + " " +
        (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + "," + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + " " + p2[0].toFixed(1) + "," + p2[1].toFixed(1);
    }
    return d + "Z";
  }
  function curve(p) {
    if (p.length < 2) return "";
    var d = "M" + p[0][0].toFixed(1) + "," + p[0][1].toFixed(1);
    for (var i = 0; i < p.length - 1; i++) {
      var p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
      d += " C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + "," + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + " " +
        (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + "," + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + " " + p2[0].toFixed(1) + "," + p2[1].toFixed(1);
    }
    return d;
  }

  function Journey(D) {
    var events = D.events || [], types = D.event_types || {}, statuses = D.statuses || {};
    var markers = D.markers || {}, worlds = (D.worlds && D.worlds.length) ? D.worlds : [{ id: "_", no: "01", name: "The Journey", fr: "", period: "", visibility: "revealed", seed: 5 }];
    var worldById = {}; worlds.forEach(function (w) { worldById[w.id] = w; });
    var partners = {}; (D.partners || []).forEach(function (p) { partners[p.id] = p; });
    var links = D.links || {};
    events.forEach(function (ev) {
      if (!worldById[ev.world]) ev.world = worlds[0].id;
      if (!GLYPH[ev.marker]) ev.marker = (types[ev.type] && types[ev.type].scale === "major") ? "boss" : "log";
    });
    // ordre de la carte = ordre des mondes, puis ordre de la source
    var ordered = [];
    worlds.forEach(function (w) { events.forEach(function (ev) { if (ev.world === w.id) ordered.push(ev); }); });
    events = ordered;

    var map = document.getElementById("map"), svg = map.querySelector("svg.sea");
    var panel = document.getElementById("panel"), content = document.getElementById("panel-content");
    var scrim = document.getElementById("scrim"), closeBtn = document.getElementById("panel-close");
    var fullBtn = document.getElementById("panel-full"), countEl = document.getElementById("panel-count");
    var mq = window.matchMedia("(min-width: 1000px)");
    var save = loadSave();
    var currentId = null, lastTrigger = null, geo = null, ticking = false;

    // --- Nœuds : un bouton par épisode, y compris les petites étapes du quotidien
    map.querySelectorAll(".node,.world-head,.fog-card,.compass").forEach(function (n) { n.remove(); });
    var nodes = events.map(function (ev) {
      var b = document.createElement("button");
      var mk = markers[ev.marker] || {};
      b.type = "button";
      b.className = "node m-" + ev.marker + " s-" + ev.status + (save.visited.indexOf(ev.id) > -1 ? " visited" : "");
      b.setAttribute("data-id", ev.id);
      b.setAttribute("aria-label", ev.title + ". " + ev.date_label + ". " + (mk.fr || "") + ". " + (statuses[ev.status] || ""));
      b.innerHTML = '<span class="glyph" aria-hidden="true">' + GLYPH[ev.marker] + "</span>" +
        (ev.status === "en-cours" ? '<span class="avatar-tag" aria-hidden="true">Tidiane est ici</span>' : "") +
        '<span class="node-label" aria-hidden="true"><span class="date">' + esc(ev.date_label) + '</span><strong>' + esc(ev.title) + "</strong></span>";
      b.addEventListener("click", function () { lastTrigger = b; open(ev.id, "map"); });
      map.appendChild(b);
      return b;
    });
    document.querySelectorAll(".tl-world[id]").forEach(function (li) { li.removeAttribute("id"); });
    var heads = worlds.map(function (w) {
      var h = document.createElement("div");
      h.className = "world-head v-" + w.visibility;
      h.id = "world-" + w.id;
      h.innerHTML = '<span class="mono">World ' + esc(w.no) + (w.period ? " · " + esc(w.period) : "") + "</span><strong>" + esc(w.name) + "</strong>" +
        '<span class="wh-sub">' + esc(w.fr) + (w.place ? " · " + esc(w.place) : "") + "</span>" + (w.coords && w.coords !== "—" ? '<span class="mono coords">' + esc(w.coords) + "</span>" : "");
      map.appendChild(h);
      return h;
    });
    var fogCards = {};
    worlds.forEach(function (w) {
      if (w.visibility !== "fog") return;
      var f = document.createElement("div");
      f.className = "fog-card";
      f.innerHTML = '<span class="mono">' + esc(w.name) + "</span><strong>To be discovered</strong><p>Ce qui vient après Los Angeles ne s’écrit pas encore. Cette zone de la carte se dévoilera épisode après épisode.</p>";
      map.appendChild(f);
      fogCards[w.id] = f;
    });
    var compass = document.createElement("div");
    compass.className = "compass"; compass.setAttribute("aria-hidden", "true");
    compass.innerHTML = '<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="56" class="c1"/><circle cx="60" cy="60" r="44" class="c2"/>' +
      '<path d="M60 6 66 54 60 60 54 54Z" class="n"/><path d="M60 114 54 66 60 60 66 66Z" class="s"/><path d="M6 60 54 54 60 60 54 66Z" class="s"/><path d="M114 60 66 66 60 60 66 54Z" class="s"/>' +
      '<text x="60" y="64" text-anchor="middle">MF</text><text x="60" y="-2" text-anchor="middle" class="nl">N</text></svg>';
    map.appendChild(compass);

    // --- Mise en page : bandes par monde, îles, route
    function layout() {
      var w = map.clientWidth || 600, desk = mq.matches;
      var y = desk ? 40 : 24, pts = [], ys = [], bands = [];
      var gaps = desk ? GAP_DESK : GAP_MOB;
      var cur = -1;
      events.forEach(function (ev, i) { if (ev.status === "termine" || ev.status === "en-cours") cur = i; });
      worlds.forEach(function (wd, wi) {
        var top = y;
        heads[wi].style.top = y + "px";
        y += desk ? 132 : 112;
        var evs = events.filter(function (e) { return e.world === wd.id; });
        if (!evs.length) {
          if (fogCards[wd.id]) fogCards[wd.id].style.top = y + "px";
          y += desk ? 240 : 230;
        }
        evs.forEach(function (ev) {
          var i = events.indexOf(ev), n = nodes[i];
          var x = desk ? w * (0.5 + 0.19 * Math.sin(i * 1.05 + 0.4)) : 30 + 10 * Math.sin(i * 1.3);
          pts.push([x, y]); ys[i] = y;
          n.style.left = x + "px"; n.style.top = y + "px";
          var right = !desk || x > w * 0.5;
          n.classList.toggle("right", right); n.classList.toggle("left", !right);
          var avail = (right ? w - x : x) - 30;
          n.style.setProperty("--lw", Math.max(110, Math.min(desk ? 240 : 420, avail)) + "px");
          y += gaps[ev.marker] || 120;
        });
        bands.push({ w: wd, top: top, bottom: y });
        y += 24;
      });
      var H = y + 40;
      map.style.height = H + "px";
      svg.setAttribute("viewBox", "0 0 " + w + " " + H);
      svg.setAttribute("width", w); svg.setAttribute("height", H);

      var s = '<defs><radialGradient id="fogg" cx="50%" cy="50%" r="60%"><stop offset="0" stop-color="#08080b" stop-opacity="0"/><stop offset=".7" stop-color="#08080b" stop-opacity=".35"/><stop offset="1" stop-color="#08080b" stop-opacity=".6"/></radialGradient>' +
        '<pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" class="gridl"/></pattern>' +
        '<mask id="reveal" maskUnits="userSpaceOnUse" x="0" y="0" width="' + w + '" height="' + H + '"><path id="reveal-path" d="' + curve(pts) + '" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round"/></mask></defs>' +
        '<rect width="' + w + '" height="' + H + '" fill="url(#grid)"/>';
      bands.forEach(function (b) {
        var cx = desk ? w * 0.5 : w * 0.55, cy = (b.top + b.bottom) / 2 + 30;
        var rx = desk ? w * 0.42 : w * 0.5, ry = Math.max(90, (b.bottom - b.top) / 2);
        var seed = b.w.seed || 7;
        s += '<g class="isle v-' + b.w.visibility + '">' +
          '<path d="' + island(cx, cy, rx, ry, seed, 1) + '" class="land"/>' +
          '<path d="' + island(cx, cy, rx, ry, seed, 0.8) + '" class="contour"/>' +
          '<path d="' + island(cx, cy, rx, ry, seed, 0.6) + '" class="contour"/>' +
          '<path d="' + island(cx, cy, rx, ry, seed, 0.4) + '" class="contour"/>' +
          (b.w.visibility !== "revealed" ? '<path d="' + island(cx, cy, rx * 1.08, ry * 1.08, seed, 1) + '" fill="url(#fogg)" class="fog"/>' : "") + "</g>";
      });
      s += '<path class="route-ghost" d="' + curve(pts) + '"/>' +
        '<g mask="url(#reveal)"><path class="route-done" d="' + curve(pts.slice(0, cur + 1)) + '"/><path class="route-future" d="' + curve(pts.slice(Math.max(cur, 0))) + '"/></g>';
      svg.innerHTML = s;
      var rp = svg.querySelector("#reveal-path");
      var len = rp && rp.getTotalLength ? rp.getTotalLength() : 0;
      if (rp) { rp.style.strokeDasharray = len + " " + len; }
      geo = { rp: rp, len: len, ys: ys, H: H, bands: bands };
      onScroll();
    }

    // --- Ligne narrative animée au scroll
    function onScroll() {
      ticking = false;
      if (!geo || !geo.rp) return;
      var r = map.getBoundingClientRect(), vh = window.innerHeight || 800;
      var p = reduce ? 1 : Math.max(0, Math.min(1, (vh * 0.62 - r.top) / r.height));
      geo.rp.style.strokeDashoffset = String(geo.len * (1 - p));
      var reachY = p >= 1 ? Infinity : (geo.len ? geo.rp.getPointAtLength(geo.len * p).y : 0);
      nodes.forEach(function (n, i) { n.classList.toggle("lit", reduce || geo.ys[i] <= reachY + 60); });
      // chapitre visible dans les puces
      var mid = vh * 0.45 - r.top, active = null;
      geo.bands.forEach(function (b) { if (mid >= b.top) active = b.w.id; });
      document.querySelectorAll(".wchip").forEach(function (c) { c.classList.toggle("is-here", c.getAttribute("data-world") === active); });
    }
    function requestTick() { if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); } }
    window.addEventListener("scroll", requestTick, { passive: true });

    // --- Fiche éditoriale
    function idxOf(id) { for (var i = 0; i < events.length; i++) if (events[i].id === id) return i; return -1; }
    function render(ev) {
      var i = idxOf(ev.id), prev = events[i - 1], next = events[i + 1];
      var w = worldById[ev.world] || {}, mk = markers[ev.marker] || {};
      var photos = ev.photos || [];
      var important = ev.marker === "boss" || ev.marker === "treasure" || ev.marker === "victory";
      var gallery = photos.length
        ? '<div class="fiche-main">' + picture(photos[0], ev.title, "(min-width: 1000px) 40vw, 100vw", false) + "</div>" +
          (photos.length > 1 ? '<div class="fiche-thumbs" role="group" aria-label="Galerie photo">' + photos.map(function (p, k) {
            return '<button type="button" data-photo="' + esc(p) + '" aria-pressed="' + (k === 0) + '" aria-label="Photo ' + (k + 1) + " sur " + photos.length + '">' + picture(p, "", "120px") + "</button>";
          }).join("") + "</div>" : "")
        : '<div class="empty-state media-empty"><span class="mono">' + (ev.status === "termine" ? "Galerie" : "Pas encore d’images") + "</span><p>" +
          (ev.status === "termine" ? "Aucune photo publiée pour cet épisode. Elle rejoindra The Vault dès qu’elle sera validée." : "Cet épisode ne s’est pas encore joué. Les images arriveront après, jamais avant.") + "</p></div>";

      var vids = ev.videos || [], files = vids.filter(function (v) { return v.kind === "file" && v.url; }), outs = vids.filter(function (v) { return v.kind !== "file" && v.url; });
      var video = files.map(function (v) {
        return '<figure class="fiche-video"><video controls preload="none" playsinline src="' + esc(v.url) + '"' + (photos[0] ? ' poster="assets/img/' + esc(photos[0]) + '-800.webp"' : "") + "></video><figcaption class=\"mono muted\">" + esc(v.label) + "</figcaption></figure>";
      }).join("") + outs.map(function (v) {
        return '<a class="vlink" href="' + esc(v.url) + '" target="_blank" rel="noopener"><span class="play" aria-hidden="true">▶</span><span>' + esc(v.label) + '</span><span class="mono muted">Ouvre un nouvel onglet</span></a>';
      }).join("");
      if (!video) video = '<div class="empty-state"><span class="mono">Vidéo</span><p>Pas de vidéo pour cet épisode dans The Vault. Les séances filmées sont publiées sur ' +
        (links.instagram ? '<a href="' + esc(links.instagram) + '" target="_blank" rel="noopener">Instagram</a>' : "Instagram") + " et " +
        (links.tiktok ? '<a href="' + esc(links.tiktok) + '" target="_blank" rel="noopener">TikTok</a>' : "TikTok") + ".</p></div>";

      var message = ev.message
        ? '<blockquote class="tidiane-word"><p>« ' + esc(ev.message) + ' »</p><footer class="mono">Tidiane Diop</footer></blockquote>'
        : '<div class="empty-state word-empty"><span class="mono">Le mot de Tidiane</span><p>Pas encore de message pour cet épisode. Ici, Tidiane ne parle que s’il l’a écrit ou validé : aucun mot ne lui est prêté.</p></div>';

      var result = ev.result ? '<span class="laurel">' + GLYPH.victory + "</span><b>" + esc(ev.result) + "</b>"
        : ev.status === "termine" ? "Pas de résultat sportif pour cet épisode."
        : ev.status === "objectif" ? "Objectif. Rien n’est acquis."
        : ev.status === "a-confirmer" ? "Participation à confirmer. Aucun résultat avant le combat."
        : "À venir. Le résultat sera publié une fois officiel.";
      var allies = (ev.partners || []).filter(function (id) { return partners[id]; }).map(function (id) {
        return '<a class="ally" href="partenaires.html#' + esc(id) + '">' + esc(partners[id].name) + "</a>";
      }).join("");
      var ep = ev.episode ? '<a class="btn btn-line btn-sm" href="journal.html#ep-' + pad(ev.episode) + '">Captain’s Log · épisode ' + pad(ev.episode) + "</a>" : "";

      countEl.textContent = "Épisode " + pad(i + 1) + " / " + pad(events.length) + " · World " + (w.no || "");
      fullBtn.hidden = !(important && mq.matches);
      content.innerHTML =
        '<div class="fiche-media">' + gallery + "</div>" +
        '<div class="fiche-body">' +
        '<p class="fiche-kicker"><span class="glyph g-' + ev.marker + '" aria-hidden="true">' + GLYPH[ev.marker] + '</span><span class="mono">' + esc(mk.label || "") + " · " + esc(w.name || "") + "</span></p>" +
        '<div class="meta"><span class="status s-' + ev.status + '">' + esc(statuses[ev.status] || "") + '</span><time class="date">' + esc(ev.date_label) + "</time></div>" +
        '<h2 id="panel-title" tabindex="-1">' + esc(ev.title) + "</h2>" +
        '<p class="standfirst">' + esc(ev.summary) + "</p>" +
        message +
        '<p class="body">' + esc(ev.body) + "</p>" +
        '<div class="fiche-video-wrap">' + video + "</div>" +
        "<dl><div><dt>Date</dt><dd>" + esc(ev.date_label) + "</dd></div>" +
        "<div><dt>Résultat vérifié</dt><dd>" + result + "</dd></div>" +
        "<div><dt>Allies</dt><dd>" + (allies || '<span class="muted">Aucun allié associé à cet épisode. <a href="devenir-partenaire.html">Porter une étape</a></span>') + "</dd></div>" +
        "<div><dt>Source</dt><dd>" + esc(ev.source) + "</dd></div></dl>" +
        '<div class="actions"><button class="btn btn-primary btn-sm" type="button" data-share-ep>Partager l’épisode</button>' + ep + "</div></div>" +
        '<div class="pager">' +
        '<button type="button" data-go="' + (prev ? prev.id : "") + '"' + (prev ? "" : " disabled") + '><span class="date">← Épisode précédent</span>' + (prev ? esc(prev.title) : "Début de l’expédition") + "</button>" +
        '<button type="button" data-go="' + (next ? next.id : "") + '"' + (next ? "" : " disabled") + '><span class="date">Épisode suivant →</span>' + (next ? esc(next.title) : "The World Beyond") + "</button></div>";

      content.querySelectorAll("[data-go]").forEach(function (b) {
        b.addEventListener("click", function () { var id = b.getAttribute("data-go"); if (id) open(id, "fiche"); });
      });
      content.querySelectorAll("[data-photo]").forEach(function (b) {
        b.addEventListener("click", function () {
          content.querySelector(".fiche-main").innerHTML = picture(b.getAttribute("data-photo"), ev.title, "(min-width: 1000px) 40vw, 100vw", false);
          content.querySelectorAll("[data-photo]").forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        });
      });
      var sh = content.querySelector("[data-share-ep]");
      sh.addEventListener("click", function () {
        var url = location.href.split("#")[0] + "#" + ev.id, label = sh.textContent;
        var done = function (t) { sh.textContent = t; setTimeout(function () { sh.textContent = label; }, 2000); };
        if (navigator.share) { navigator.share({ title: ev.title + " · Tidiane Diop, Road to LA28", url: url }).catch(function () {}); return; }
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { done("Lien copié"); }, function () { done(url); });
        else done(url);
      });
    }

    function remember(id) {
      if (save.visited.indexOf(id) < 0) save.visited.push(id);
      save.last = id; writeSave(save);
      var n = map.querySelector('.node[data-id="' + id + '"]'); if (n) n.classList.add("visited");
      saveBar(false);
    }

    function focusNode(id, smooth) {
      var n = map.querySelector('.node[data-id="' + id + '"]');
      if (!n) return;
      n.scrollIntoView({ block: "center", behavior: smooth && !reduce ? "smooth" : "auto" });
    }

    // source : "map" (clic sur un point), "fiche" (navigation dans la fiche), "hash", "init", "save"
    function open(id, source) {
      var ev = events[idxOf(id)];
      if (!ev) return;
      currentId = id;
      render(ev);
      nodes.forEach(function (n) { n.setAttribute("aria-current", n.getAttribute("data-id") === id ? "true" : "false"); });
      var user = source !== "init";
      if (user) remember(id);
      if (user && history.replaceState) history.replaceState(null, "", "#" + id);
      if (mq.matches) {
        if (source !== "map" && source !== "init") focusNode(id, true); // la carte suit la fiche
        if (user) { panel.scrollTop = 0; var t = document.getElementById("panel-title"); if (t) t.focus({ preventScroll: true }); }
      } else if (user) {
        panel.scrollTop = 0;
        if (!panel.classList.contains("open")) { panel.classList.add("open"); scrim.hidden = false; document.documentElement.classList.add("sheet-open"); }
        closeBtn.focus({ preventScroll: true });
      }
    }

    function closeSheet() {
      panel.classList.remove("open", "full"); scrim.hidden = true;
      document.documentElement.classList.remove("sheet-open");
      fullBtn.textContent = "Plein écran";
      if (currentId && !mq.matches) focusNode(currentId, false); // la carte revient sur l'épisode lu
      var n = currentId && map.querySelector('.node[data-id="' + currentId + '"]');
      (n || lastTrigger || document.body).focus({ preventScroll: true });
    }
    closeBtn.addEventListener("click", closeSheet);
    scrim.addEventListener("click", closeSheet);
    fullBtn.addEventListener("click", function () {
      var on = !panel.classList.contains("full");
      panel.classList.toggle("full", on); scrim.hidden = !on;
      document.documentElement.classList.toggle("sheet-open", on);
      fullBtn.textContent = on ? "Quitter le plein écran" : "Plein écran";
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && (panel.classList.contains("open") || panel.classList.contains("full"))) { closeSheet(); return; }
      if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && currentId && (panel.contains(e.target) || map.contains(e.target))) {
        if (/^(VIDEO|INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
        var i = idxOf(currentId) + (e.key === "ArrowRight" ? 1 : -1);
        if (events[i]) { e.preventDefault(); open(events[i].id, "fiche"); }
      }
    });

    // Navigation tactile : glisser dans la fiche pour changer d'épisode
    var tx = null, ty = null;
    panel.addEventListener("touchstart", function (e) { if (e.touches.length === 1) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; } }, { passive: true });
    panel.addEventListener("touchend", function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6 && currentId && !e.target.closest(".fiche-thumbs")) {
        var i = idxOf(currentId) + (dx < 0 ? 1 : -1);
        if (events[i]) open(events[i].id, "fiche");
      }
    }, { passive: true });

    // Chapitres : sauts de caméra
    document.querySelectorAll(".wchip").forEach(function (c) {
      c.addEventListener("click", function (e) {
        var h = document.getElementById("world-" + c.getAttribute("data-world"));
        if (!h) return;
        e.preventDefault();
        h.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
      });
    });

    // Save Game
    var bar = document.getElementById("savegame"), saveText = document.getElementById("save-text");
    function saveBar(offerContinue) {
      if (!bar) return;
      var n = save.visited.filter(function (id) { return idxOf(id) > -1; }).length;
      if (!n) { bar.hidden = true; return; }
      var last = events[idxOf(save.last)];
      saveText.innerHTML = "Votre exploration : <b>" + n + " épisode" + (n > 1 ? "s" : "") + " ouvert" + (n > 1 ? "s" : "") + " sur " + events.length + "</b>" +
        (last ? " · dernier arrêt : " + esc(last.title) : "") + '<span class="mono muted save-note">Votre progression de lecture sur cet appareil, pas celle de Tidiane.</span>';
      document.getElementById("save-continue").hidden = !(offerContinue && last);
      bar.hidden = false;
    }
    if (bar) {
      document.getElementById("save-continue").addEventListener("click", function () { if (save.last) { lastTrigger = this; open(save.last, "save"); } });
      document.getElementById("save-reset").addEventListener("click", function () {
        save = { visited: [], last: null }; writeSave(save);
        nodes.forEach(function (n) { n.classList.remove("visited"); });
        bar.hidden = true;
      });
    }

    document.documentElement.classList.add("journey-ready");
    layout();
    var ro = window.ResizeObserver ? new ResizeObserver(function () { layout(); }) : null;
    if (ro) ro.observe(map); else window.addEventListener("resize", layout);

    window.addEventListener("hashchange", function () {
      var h = decodeURIComponent((location.hash || "").slice(1));
      if (h && h !== currentId && idxOf(h) > -1) open(h, "hash");
    });
    var start = decodeURIComponent((location.hash || "").slice(1));
    var def = events.filter(function (e) { return e.status === "en-cours"; })[0] || events[0];
    if (idxOf(start) > -1) {
      open(start, "hash");
    } else {
      open(def.id, "init");
      saveBar(true);
    }
  }
  // Un seul démarrage : données embarquées, ou source distante si elle répond vite (site.json ou API publique Marine Ford OS)
  var booted = false;
  function boot(data) {
    if (booted) return;
    booted = true;
    DATA = data;
    if (!DATA.links && DATA.profile && DATA.profile.socials) DATA.links = DATA.profile.socials;
    if (document.getElementById("map")) Journey(DATA);
  }
  if (cfg.dataEndpoint) {
    var fallback = setTimeout(function () { boot(DATA); }, 2500);
    fetch(cfg.dataEndpoint, { headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (remote) {
        // Format du site, ou payload Marine Ford OS converti par assets/mfos-adapter.js
        var data = remote && remote.events ? remote : (window.MFOS && window.MFOS.isPayload(remote) ? window.MFOS.toSite(remote, DATA) : null);
        clearTimeout(fallback);
        boot(data && data.events && data.events.length ? data : DATA);
      })
      .catch(function () { clearTimeout(fallback); boot(DATA); });
  } else {
    boot(DATA);
  }

})();
