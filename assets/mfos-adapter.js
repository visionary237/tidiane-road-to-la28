/* Adaptateur Marine Ford OS → site Road to LA28
   Convertit un payload de l'API publique Marine Ford OS (entités Conquest, Territory, Episode,
   Milestone, Mission, CrewMember, Ally, Achievement, JournalEntry) vers le schéma du site (data/site.json, road-to-la28/3).
   JournalEntry = une page du journal de bord que Tidiane écrit lui-même dans l'app : elle s'ajoute au voyage
   (nouvelle étape) ou complète une étape existante (step_id).

   Règles appliquées, quel que soit le contenu reçu :
   - seuls les éléments marqués publics (visibility === "public") sont repris ;
   - un message n'est attribué à Tidiane que s'il est marqué approuvé par lui (message.approved_by_talent === true) ;
   - un résultat n'est affiché que s'il est vérifié (achievement.verified === true) ;
   - une mission n'est publiée que si elle est définie ou approuvée par le talent ;
   - aucune donnée privée (santé, poids de forme, contrats, montants) n'est lue, même si elle est présente.
   Aucune clé d'API ne doit figurer côté client : l'endpoint configuré doit être public et en lecture seule. */
(function () {
  "use strict";
  var MARKER_BY_KIND = { training: "log", preparation: "log", behind_the_scenes: "log", publication: "log", interview: "checkpoint",
    collaboration: "checkpoint", personal: "checkpoint", milestone: "checkpoint", competition: "boss", gala: "boss",
    deadline: "boss", territory: "territory", conquest: "treasure" };
  var TYPE_BY_KIND = { training: "entrainement", preparation: "preparation", behind_the_scenes: "coulisses", publication: "publication",
    interview: "interview", collaboration: "collaboration", personal: "personnel", milestone: "collaboration", competition: "competition",
    gala: "gala", deadline: "echeance", territory: "objectif", conquest: "objectif" };
  var STATUS = { done: "termine", completed: "termine", in_progress: "en-cours", active: "en-cours", upcoming: "a-venir",
    planned: "a-venir", tentative: "a-confirmer", to_confirm: "a-confirmer", goal: "objectif", objective: "objectif" };

  function pub(x) { return x && (x.visibility === undefined || x.visibility === "public"); }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function yearOf(d) { var m = /^(\d{4})/.exec(d || ""); return m ? Number(m[1]) : null; }

  function isPayload(p) { return !!(p && (p.episodes || p.conquest || p.territories || p.journal_entries)); }
  function photoRef(m) { return m.site_key || m.url || null; }

  function toSite(p, base) {
    base = base || {};
    var achievements = {};
    arr(p.achievements).filter(pub).forEach(function (a) { if (a.verified === true) achievements[a.episode_id || a.id] = a.label; });

    var worlds = arr(p.territories).filter(pub).map(function (t, i) {
      return { id: t.id, no: t.number || (i < 10 ? "0" : "") + i, name: t.name, fr: t.subtitle || "", period: t.period || "",
        coords: t.coords || "", place: t.place || "", visibility: t.fog ? (t.fog === "full" ? "fog" : "partial") : "revealed", seed: 7 + i * 6 };
    });

    var events = arr(p.episodes).concat(arr(p.milestones)).filter(pub).map(function (e) {
      var msg = e.message && e.message.approved_by_talent === true ? e.message.text : null;
      return {
        id: e.slug || e.id, date: e.date || "", date_label: e.date_label || e.date || "Date à préciser", year: yearOf(e.date),
        type: TYPE_BY_KIND[e.kind] || "collaboration", status: STATUS[e.status] || "a-confirmer",
        world: e.territory_id || (worlds[0] && worlds[0].id), marker: e.importance === "major" ? "boss" : (MARKER_BY_KIND[e.kind] || "log"),
        title: e.title, summary: e.teaser || "", body: e.story || "",
        photos: arr(e.media).filter(function (m) { return pub(m) && m.type === "photo" && photoRef(m); }).map(photoRef),
        videos: arr(e.media).filter(function (m) { return pub(m) && m.type === "video" && m.url; }).map(function (m) {
          return { label: m.label || "Vidéo", url: m.url, kind: m.hosted ? "file" : "link" };
        }),
        message: msg, result: achievements[e.id] || null,
        partners: arr(e.ally_ids), episode: e.episode_number || null, missions: [],
        source: e.source || "Marine Ford OS"
      };
    }).filter(function (e) { return e.id && e.title; });
    events.forEach(function (e) { e.cover = e.photos[0] || null; e.place = e.place || ""; });

    // Journal de bord écrit par Tidiane dans l'app : seules les pages publiées ET validées par lui passent.
    var baseEvents = events.length ? events : arr(base.events).map(function (e) { var c = {}; for (var k in e) c[k] = e[k]; return c; });
    arr(p.journal_entries).forEach(function (j) {
      if (!pub(j) || j.status !== "published" || j.validated_by_talent !== true || !j.text) return;
      var journal = { text: j.text, author: "tidiane", status: "valide", origin: "app", updated_at: j.updated_at || null };
      var target = j.step_id && baseEvents.filter(function (e) { return e.id === j.step_id; })[0];
      if (target) { target.journal = journal; return; }
      var photos = arr(j.photos).filter(pub).map(photoRef).filter(Boolean);
      var entry = ({
        id: j.slug || j.id, date: j.date || "", date_label: j.date_label || j.date || "", year: yearOf(j.date),
        type: TYPE_BY_KIND[j.kind] || "entrainement", status: STATUS[j.step_status] || "termine",
        world: j.chapter_id || (worlds[0] && worlds[0].id) || (arr(base.worlds)[0] || {}).id, marker: j.importance === "major" ? "boss" : "log",
        title: j.title, place: j.place || "", summary: "", body: j.facts || "", journal: journal,
        photos: photos, cover: photos[0] || null, cover_is_illustration: false,
        videos: arr(j.videos).filter(function (v) { return pub(v) && v.url; }).map(function (v) { return { label: v.label || "Vidéo", url: v.url, kind: v.hosted ? "file" : "link" }; }),
        result: achievements[j.id] || null, partners: arr(j.ally_ids), episode: null, source: "Journal de bord de Tidiane (app Marine Ford OS)"
      });
      // rangée après la dernière étape datée du même chapitre qui la précède
      var at = -1;
      baseEvents.forEach(function (e, k) {
        if (e.world === entry.world && (!entry.date || !e.date || String(e.date).slice(0, 10) <= String(entry.date).slice(0, 10))) at = k;
      });
      if (at < 0) baseEvents.forEach(function (e, k) { if (e.world === entry.world) at = at < 0 ? k - 1 : at; });
      baseEvents.splice(at + 1, 0, entry);
    });
    events = baseEvents;

    var c = p.conquest || {};
    var out = {};
    for (var k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    if (worlds.length) out.worlds = worlds;
    out.events = events;
    if (p.allies) out.partners = arr(p.allies).filter(pub).map(function (a) { return { id: a.id, name: a.name, status: a.status || "partenaire" }; });
    if (p.missions) out.missions = arr(p.missions).filter(function (m) { return pub(m) && (m.defined_by === "talent" || m.approved_by_talent === true); })
      .map(function (m) { return { id: m.id, title: m.title, status: m.status || "" }; });
    if (c.destination) {
      out.north_star = {
        destination: c.destination, horizon: c.horizon || "", statement: c.statement || (base.north_star || {}).statement || "",
        message: c.message && c.message.approved_by_talent === true ? c.message.text : null,
        steps: (base.north_star || {}).steps || []
      };
    }
    if (p.crew) out.crew = arr(p.crew).filter(pub).map(function (m) { return { name: m.public_name, role: m.role }; });
    return out;
  }

  window.MFOS = { isPayload: isPayload, toSite: toSite };
})();
