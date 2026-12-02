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

  function boot(data) {
    DATA = data;
    if (document.getElementById("map")) Journey(DATA);
  }
  boot(DATA);
  if (cfg.dataEndpoint) {
    fetch(cfg.dataEndpoint, { headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (remote) { if (remote && remote.events && remote.events.length) boot(remote); })
      .catch(function () { /* on garde les données embarquées */ });
  }

  /* ---------- Carte narrative ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function picture(name, alt, sizes) {
    return '<picture><source type="image/avif" srcset="assets/img/' + name + '-800.avif 800w, assets/img/' + name + '-1600.avif 1600w" sizes="' + sizes + '">' +
      '<img src="assets/img/' + name + '-800.webp" srcset="assets/img/' + name + '-800.webp 800w, assets/img/' + name + '-1600.webp 1600w" sizes="' + sizes + '" alt="' + esc(alt) + '" loading="lazy" decoding="async"></picture>';
  }

  function Journey(D) {
    var events = D.events, types = D.event_types, statuses = D.statuses;
    var partners = {}; (D.partners || []).forEach(function (p) { partners[p.id] = p; });
    var map = document.getElementById("map"), svg = map.querySelector("svg.path");
    var panel = document.getElementById("panel"), content = document.getElementById("panel-content");
    var scrim = document.getElementById("scrim"), closeBtn = document.getElementById("panel-close");
    var timeline = document.getElementById("timeline");
    var filt = { year: "all", type: "all" };
    var currentId = null, lastTrigger = null;
    var mq = window.matchMedia("(min-width: 1000px)");

    // Nœuds de la carte (boutons HTML, focusables au clavier)
    map.querySelectorAll(".node").forEach(function (n) { n.remove(); });
    var nodes = events.map(function (ev) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "node " + types[ev.type].scale + " s-" + ev.status;
      b.setAttribute("data-id", ev.id);
      b.setAttribute("aria-label", ev.title + ", " + ev.date_label + ", " + statuses[ev.status]);
      b.innerHTML = '<span class="dot s-' + ev.status + '" aria-hidden="true"></span><span class="node-label" aria-hidden="true"><span class="date">' + esc(ev.date_label) + '</span><strong>' + esc(ev.title) + '</strong></span>';
      b.addEventListener("click", function () { lastTrigger = b; open(ev.id, true); });
      map.appendChild(b);
      return b;
    });

    function visible(ev) {
      return (filt.year === "all" || String(ev.year) === filt.year) && (filt.type === "all" || ev.type === filt.type);
    }

    function layout() {
      var w = map.clientWidth || 600;
      var y = 60, pts = [];
      events.forEach(function (ev, i) {
        var major = types[ev.type].scale === "major";
        var x = w * (0.5 + 0.2 * Math.sin(i * 1.05 + 0.4));
        pts.push([x, y]);
        var n = nodes[i];
        n.style.left = x + "px"; n.style.top = y + "px";
        n.classList.toggle("right", x > w * 0.5);
        n.classList.toggle("left", x <= w * 0.5);
        y += major ? 150 : 112;
      });
      map.style.height = (y + 20) + "px";
      svg.setAttribute("viewBox", "0 0 " + w + " " + (y + 20));
      var cur = 0;
      events.forEach(function (ev, i) { if (ev.status === "termine" || ev.status === "en-cours") cur = i; });
      svg.innerHTML = '<path class="road" d="' + curve(pts) + '"/>' +
        '<path class="road-done" d="' + curve(pts.slice(0, cur + 1)) + '"/>' +
        '<path class="road-future" d="' + curve(pts.slice(cur)) + '"/>';
    }

    // Courbe lissée (Catmull-Rom vers Bézier) passant par chaque étape
    function curve(p) {
      if (p.length < 2) return "";
      var d = "M" + p[0][0].toFixed(1) + "," + p[0][1].toFixed(1);
      for (var i = 0; i < p.length - 1; i++) {
        var p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
        var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
        var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
        d += " C" + c1x.toFixed(1) + "," + c1y.toFixed(1) + " " + c2x.toFixed(1) + "," + c2y.toFixed(1) + " " + p2[0].toFixed(1) + "," + p2[1].toFixed(1);
      }
      return d;
    }

    function applyFilters() {
      events.forEach(function (ev, i) {
        var v = visible(ev);
        nodes[i].classList.toggle("is-dim", !v);
        nodes[i].tabIndex = v ? 0 : -1;
        var li = timeline && timeline.querySelector('li[data-id="' + ev.id + '"]');
        if (li) li.classList.toggle("is-dim", !v);
      });
    }

    function list() { return events.filter(visible); }

    function render(ev) {
      var vis = list();
      var idx = vis.indexOf(ev);
      var prev = idx > 0 ? vis[idx - 1] : null, next = idx >= 0 && idx < vis.length - 1 ? vis[idx + 1] : null;
      var photos = ev.photos || [];
      var media = photos.length ? '<div class="panel-media">' + picture(photos[0], ev.title, "(min-width: 1000px) 40vw, 100vw") + "</div>" : "";
      var thumbs = photos.length > 1 ? '<div class="panel-thumbs">' + photos.slice(1, 4).map(function (p) { return picture(p, ev.title, "15vw"); }).join("") + "</div>" : "";
      var result = ev.result ? "<b>" + esc(ev.result) + "</b>" :
        (ev.status === "termine" ? "Pas de résultat sportif pour cette étape" : ev.status === "objectif" ? "Objectif, non acquis" : "À venir");
      var pnames = (ev.partners || []).filter(function (id) { return partners[id]; }).map(function (id) {
        return '<a href="partenaires.html#' + id + '">' + esc(partners[id].name) + "</a>";
      }).join(", ");
      var vids = (ev.videos || []).map(function (v) { return '<a href="' + esc(v.url) + '" target="_blank" rel="noopener">' + esc(v.label) + "</a>"; }).join("<br>");
      var ep = ev.episode ? '<a class="btn btn-line btn-sm" href="journal.html#ep-' + (ev.episode < 10 ? "0" : "") + ev.episode + '">Lire l’épisode ' + (ev.episode < 10 ? "0" : "") + ev.episode + "</a>" : "";
      content.innerHTML = media + thumbs +
        '<div class="panel-body"><div class="meta"><span class="status s-' + ev.status + '">' + esc(statuses[ev.status]) + '</span><span class="date">' + esc(ev.date_label) + " · " + esc(types[ev.type].label) + "</span></div>" +
        '<h2 id="panel-title" tabindex="-1">' + esc(ev.title) + "</h2>" +
        '<p class="body">' + esc(ev.body) + "</p>" +
        "<dl><div><dt>Date</dt><dd>" + esc(ev.date_label) + "</dd></div>" +
        "<div><dt>Résultat vérifié</dt><dd>" + result + "</dd></div>" +
        (pnames ? "<div><dt>Partenaires</dt><dd>" + pnames + "</dd></div>" : "") +
        (vids ? "<div><dt>Vidéos et liens</dt><dd>" + vids + "</dd></div>" : "") +
        "<div><dt>Source</dt><dd>" + esc(ev.source) + "</dd></div></dl>" +
        (ep ? '<div class="actions">' + ep + "</div>" : "") + "</div>" +
        '<div class="pager">' +
        '<button type="button" data-go="' + (prev ? prev.id : "") + '"' + (prev ? "" : " disabled") + '><span class="date">Précédent</span>' + (prev ? esc(prev.title) : "Début du parcours") + "</button>" +
        '<button type="button" data-go="' + (next ? next.id : "") + '"' + (next ? "" : " disabled") + '><span class="date">Suivant</span>' + (next ? esc(next.title) : "Fin de la carte") + "</button></div>";
      content.querySelectorAll("[data-go]").forEach(function (b) {
        b.addEventListener("click", function () { var id = b.getAttribute("data-go"); if (id) open(id, true); });
      });
    }

    function open(id, userAction) {
      var ev = events.filter(function (e) { return e.id === id; })[0];
      if (!ev) return;
      currentId = id;
      render(ev);
      nodes.forEach(function (n) { n.setAttribute("aria-current", n.getAttribute("data-id") === id ? "true" : "false"); });
      if (userAction && history.replaceState) history.replaceState(null, "", "#" + id);
      if (!mq.matches && userAction) {
        panel.classList.add("open"); scrim.hidden = false;
        closeBtn.focus();
      } else if (userAction) {
        var t = document.getElementById("panel-title"); if (t) t.focus({ preventScroll: true });
        panel.scrollTop = 0;
      }
    }

    function closeSheet() {
      panel.classList.remove("open"); scrim.hidden = true;
      if (lastTrigger) lastTrigger.focus();
    }
    closeBtn.addEventListener("click", closeSheet);
    scrim.addEventListener("click", closeSheet);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && panel.classList.contains("open")) closeSheet(); });

    if (timeline) {
      timeline.querySelectorAll("[data-open]").forEach(function (b) {
        b.addEventListener("click", function () { lastTrigger = b; open(b.getAttribute("data-open"), true); });
      });
    }

    // Filtres
    document.querySelectorAll("[data-filter-year],[data-filter-type]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var key = chip.hasAttribute("data-filter-year") ? "year" : "type";
        var val = chip.getAttribute("data-filter-" + key);
        filt[key] = val;
        document.querySelectorAll("[data-filter-" + key + "]").forEach(function (c) { c.setAttribute("aria-pressed", String(c === chip)); });
        applyFilters();
        if (currentId) { var ev = events.filter(function (e) { return e.id === currentId; })[0]; if (ev) render(ev); }
      });
    });

    layout();
    applyFilters();
    var ro = window.ResizeObserver ? new ResizeObserver(function () { layout(); }) : null;
    if (ro) ro.observe(map); else window.addEventListener("resize", layout);

    window.addEventListener("hashchange", function () {
      var h = (location.hash || "").replace("#", "");
      if (h && h !== currentId && events.some(function (e) { return e.id === h; })) open(h, true);
    });
    var start = (location.hash || "").replace("#", "");
    var def = events.filter(function (e) { return e.status === "en-cours"; })[0] || events[0];
    var target = events.some(function (e) { return e.id === start; }) ? start : def.id;
    open(target, false);
    if (start === target) {
      var n = map.querySelector('[data-id="' + target + '"]');
      if (n && mq.matches) n.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      if (!mq.matches) { panel.classList.add("open"); scrim.hidden = false; }
    }
  }
})();
