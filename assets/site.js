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
  // Le voyage (road-to-la28.html) est géré par assets/journey.js
})();
