/* Le voyage — journal de bord de Tidiane Diop, de Dakar à Los Angeles.
   Monde 3D (Three.js, auto-hébergé) + carte d'étape + rail + fiche complète.
   Sans WebGL, ou si le monde ne peut pas démarrer, l'expérience reste entière en 2D (mêmes cartes, même navigation).
   Données : #site-data (data/site.json), remplaçables par l'API publique Marine Ford OS (config.js → dataEndpoint,
   converties par assets/mfos-adapter.js). */

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isDesk = () => window.matchMedia("(min-width: 1000px)").matches;

// Point d'intérêt de chaque photo (data/site.json → photo_focus, ou focus_x/focus_y d'un média Marine Ford OS)
let FOCUS = {};
function picture(name, alt, sizes, eager) {
  if (/^(https?:)?\//.test(name)) return `<img src="${esc(name)}" alt="${esc(alt)}"${eager ? "" : ' loading="lazy"'} decoding="async"${FOCUS[name] ? ` style="object-position:${esc(FOCUS[name])}"` : ""}>`;
  return `<picture><source type="image/avif" srcset="assets/img/${name}-800.avif 800w, assets/img/${name}-1600.avif 1600w" sizes="${sizes}">` +
    `<img src="assets/img/${name}-800.webp" srcset="assets/img/${name}-800.webp 800w, assets/img/${name}-1600.webp 1600w" sizes="${sizes}" alt="${esc(alt)}"${eager ? "" : ' loading="lazy"'} decoding="async"${FOCUS[name] ? ` style="object-position:${esc(FOCUS[name])}"` : ""}></picture>`;
}

/* ---------------- Données ---------------- */
function embedded() {
  try { return JSON.parse($("#site-data").textContent); } catch (e) { return null; }
}
async function loadData() {
  const base = embedded();
  const cfg = window.SITE_CONFIG || {};
  if (!cfg.dataEndpoint) return base;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 2500);
    const r = await fetch(cfg.dataEndpoint, { headers: { Accept: "application/json" }, signal: ctl.signal });
    clearTimeout(t);
    if (!r.ok) throw new Error(r.status);
    const remote = await r.json();
    // Format du site (ex. fonction public-journey de Marine Ford OS) : fusionné sur les données embarquées
    if (remote && remote.events && remote.events.length) return { ...base, ...remote, photo_focus: { ...(base.photo_focus || {}), ...(remote.photo_focus || {}) } };
    if (window.MFOS && window.MFOS.isPayload(remote)) {
      const d = window.MFOS.toSite(remote, base);
      if (d.events && d.events.length) return d;
    }
  } catch (e) { /* on garde les données embarquées */ }
  return base;
}

/* ---------------- Mémoire du visiteur ---------------- */
const SAVE_KEY = "tidiane-road-to-la28:voyage";
const readSave = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || "null") || { seen: [], last: null }; } catch (e) { return { seen: [], last: null }; } };
const writeSave = (s) => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) {} };

/* ---------------- Interface (2D) ---------------- */
function Voyage(D) {
  FOCUS = D.photo_focus || {};
  const statuses = D.statuses || {};
  const worlds = (D.worlds || []).length ? D.worlds : [{ id: "_", no: "1", name: "Le voyage", period: "", visibility: "revealed", island: { x: 0, z: 0, r: 14 } }];
  const W = Object.fromEntries(worlds.map((w) => [w.id, w]));
  const partners = Object.fromEntries((D.partners || []).map((p) => [p.id, p]));
  const socials = (D.profile && D.profile.socials) || {};
  let steps = [];
  worlds.forEach((w) => {
    // ordre de la source (data/site.json, ou l'adaptateur qui range les nouvelles pages par date)
    (D.events || []).forEach((e) => { if ((W[e.world] ? e.world : worlds[0].id) === w.id) { if (!W[e.world]) e.world = worlds[0].id; steps.push(e); } });
  });
  const n = steps.length;
  const idx = (id) => steps.findIndex((s) => s.id === id);
  const current = Math.max(0, steps.findIndex((s) => s.status === "en-cours"));

  const voyage = $("#voyage"), card = $("#v-card"), rail = $("#v-rail"), intro = $("#v-intro");
  const chapterEl = $("#v-chapter"), drawer = $("#v-drawer"), dContent = $("#d-content");
  let save = readSave();
  let at = -1, world3d = null, started = false;

  /* Rail : un point par étape, groupé par chapitre */
  rail.innerHTML = worlds.map((w) => {
    const its = steps.map((s, i) => [s, i]).filter(([s]) => s.world === w.id);
    const dots = its.map(([s, i]) => `<button type="button" class="r-dot st-${s.status}${i === current ? " is-here" : ""}" data-i="${i}" aria-label="Étape ${i + 1} : ${esc(s.title)}"><span class="r-tip">${esc(s.title)}</span></button>`).join("");
    return `<div class="r-ch${w.visibility === "fog" ? " is-fog" : ""}" data-w="${w.id}" style="flex:${Math.max(1, its.length)} 1 0"><span class="r-name">${esc(w.name)}</span><div class="r-dots">${dots || '<span class="r-fog">?</span>'}</div></div>`;
  }).join("");
  rail.addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (b) go(+b.dataset.i, "rail"); });

  function statusPill(s) {
    if (s.status === "en-cours") return '<span class="v-pill here">Tidiane est ici</span>';
    if (s.status === "termine") return "";
    return `<span class="v-pill st-${s.status}">${esc(statuses[s.status] || "")}</span>`;
  }

  function renderCard(i) {
    const s = steps[i], w = W[s.world] || {};
    const prev = steps[i - 1], next = steps[i + 1];
    const img = s.cover ? `<div class="c-img">${picture(s.cover, s.cover_is_illustration ? "" : s.title, "(min-width: 1000px) 420px, 100vw", true)}${s.cover_is_illustration ? '<span class="c-illu">Photo d’illustration</span>' : ""}</div>` : "";
    const quote = s.journal && s.journal.text ? `<blockquote class="c-quote"><p>« ${esc(s.journal.text)} »</p><footer>Tidiane</footer></blockquote>` : `<p class="c-quote muted">${esc(s.summary || "")}</p>`;
    card.innerHTML = `${img}<div class="c-body">
      <p class="c-kicker"><span>Étape ${i + 1}/${n}</span><span>${esc(s.date_label)}</span>${s.place ? `<span>${esc(s.place)}</span>` : ""}</p>
      <h2 class="c-title">${esc(s.title)}</h2>${statusPill(s)}
      ${quote}
      ${s.result ? `<p class="c-result"><span aria-hidden="true">★</span> ${esc(s.result)}</p>` : ""}
      <div class="c-actions">
        <button type="button" class="c-prev" data-go="${i - 1}" ${prev ? "" : "disabled"} aria-label="Étape précédente${prev ? " : " + esc(prev.title) : ""}">←</button>
        ${next ? `<button type="button" class="btn btn-primary c-next" data-go="${i + 1}">Étape suivante <span class="arrow" aria-hidden="true">→</span></button>` : `<a class="btn btn-primary c-next" href="devenir-partenaire.html">Rejoindre ma conquête <span class="arrow" aria-hidden="true">→</span></a>`}
        <button type="button" class="c-more" data-more>Lire l’épisode</button>
      </div></div>`;
    card.hidden = false;
    card.dataset.world = s.world;
    chapterEl.innerHTML = `<span class="mono">Chapitre ${esc(w.no || "")} · ${esc(w.period || "")}</span><strong>${esc(w.name || "")}</strong>`;
    rail.querySelectorAll(".r-dot").forEach((d) => d.setAttribute("aria-current", +d.dataset.i === i ? "step" : "false"));
    rail.querySelectorAll(".r-ch").forEach((c) => c.classList.toggle("is-active", c.dataset.w === s.world));
  }
  /* Objectifs voilés : fiche dédiée, sans date réelle */
  const secrets = D.secrets || [];
  function openSecret(k) {
    const x = secrets[k];
    if (!x) return;
    hideIntro();
    const named = x.mode === "dateHidden" && x.title;
    card.innerHTML = `<div class="c-body c-secret">
      <p class="c-kicker"><span>Objectif voilé</span></p>
      <h2 class="c-title${named ? "" : " is-veiled"}"${named ? "" : ' aria-label="Objectif secret"'}>${named ? esc(x.title) : '<span aria-hidden="true">Objectif secret</span>'}</h2>
      <p class="c-veil" aria-label="Date pas encore dévoilée"><span aria-hidden="true">00 · 00 · 0000</span></p>
      <p class="c-quote muted">${esc(x.hint)}</p>
      <div class="c-actions"><button type="button" class="btn btn-primary c-next" data-back>Revenir à la route <span class="arrow" aria-hidden="true">→</span></button></div>
    </div>`;
    card.hidden = false;
    rail.querySelectorAll(".r-dot").forEach((d) => d.setAttribute("aria-current", "false"));
    if (world3d) world3d.focusSecret(k);
  }
  card.addEventListener("click", (e) => {
    if (e.target.closest("[data-back]")) return go(at > -1 ? at : current, "card");
    const g = e.target.closest("[data-go]");
    if (g && !g.disabled) return go(+g.dataset.go, "card");
    if (e.target.closest("[data-more]")) openDrawer();
  });

  function go(i, source) {
    if (i < 0 || i >= n) return;
    hideIntro();
    at = i;
    const s = steps[i];
    renderCard(i);
    if (!save.seen.includes(s.id)) save.seen.push(s.id);
    save.last = s.id; writeSave(save);
    if (history.replaceState) history.replaceState(null, "", "#" + s.id);
    if (world3d) world3d.focus(i, source === "init");
    if (!drawer.hidden) renderDrawer();
    if (source === "card" || source === "key") card.querySelector(".c-next:not([disabled])")?.focus({ preventScroll: true });
  }

  /* Fiche complète */
  function renderDrawer() {
    const s = steps[at], prev = steps[at - 1], next = steps[at + 1], w = W[s.world] || {};
    const photos = (s.photos || []).length ? s.photos : (s.cover ? [s.cover] : []);
    const illu = !(s.photos || []).length && s.cover;
    const gallery = photos.length ? `<div class="d-gallery">${picture(photos[0], illu ? "" : s.title, "(min-width: 1000px) 560px, 100vw", true)}${illu ? '<span class="c-illu">Photo d’illustration</span>' : ""}</div>` +
      (photos.length > 1 ? `<div class="d-thumbs">${photos.map((p, k) => `<button type="button" data-photo="${esc(p)}" aria-pressed="${k === 0}" aria-label="Photo ${k + 1} sur ${photos.length}">${picture(p, "", "100px")}</button>`).join("")}</div>` : "") : "";
    const videos = (s.videos || []).filter((v) => v.url);
    const vid = videos.map((v) => v.kind === "file"
      ? `<video controls preload="none" playsinline src="${esc(v.url)}"></video>`
      : `<a class="d-link" href="${esc(v.url)}" target="_blank" rel="noopener"><span class="play" aria-hidden="true">▶</span>${esc(v.label)}</a>`).join("") ||
      `<p class="muted">Pas encore de vidéo pour cette étape. Les séances filmées sont sur ${socials.instagram ? `<a href="${esc(socials.instagram)}" target="_blank" rel="noopener">Instagram</a>` : "Instagram"} et ${socials.tiktok ? `<a href="${esc(socials.tiktok)}" target="_blank" rel="noopener">TikTok</a>` : "TikTok"}.</p>`;
    const allies = (s.partners || []).filter((id) => partners[id]).map((id) => `<a class="d-ally" href="partenaires.html#${esc(id)}">${esc(partners[id].name)}</a>`).join("");
    $("#d-count").textContent = `Étape ${at + 1}/${n} · ${w.name || ""}`;
    dContent.innerHTML = `${gallery}<div class="d-body">
      <p class="c-kicker"><span>${esc(s.date_label)}</span>${s.place ? `<span>${esc(s.place)}</span>` : ""}</p>
      <h2 id="d-title" tabindex="-1">${esc(s.title)}</h2>${statusPill(s)}
      ${s.journal && s.journal.text ? `<blockquote class="c-quote big"><p>« ${esc(s.journal.text)} »</p><footer>Tidiane</footer></blockquote>` : ""}
      <h3>Ce qui s’est passé</h3><p>${esc(s.body)}</p>
      ${s.result ? `<p class="c-result"><span aria-hidden="true">★</span> Résultat officiel : ${esc(s.result)}</p>` : ""}
      <h3>En vidéo</h3>${vid}
      ${allies ? `<h3>Ils soutiennent cette étape</h3><p>${allies}</p>` : `<h3>Soutenir cette étape</h3><p class="muted">Aucun partenaire n’est encore associé à cette étape. <a href="devenir-partenaire.html">Votre entreprise peut la porter.</a></p>`}
      <div class="d-actions"><button type="button" class="btn btn-primary btn-sm" data-share>Partager cette étape</button>${s.episode ? `<a class="btn btn-line btn-sm" href="journal.html#ep-${String(s.episode).padStart(2, "0")}">Lire dans le journal</a>` : ""}</div>
      <p class="d-source mono muted">Source : ${esc(s.source)}</p></div>
      <div class="d-pager"><button type="button" data-go="${at - 1}" ${prev ? "" : "disabled"}><span class="mono">← Précédente</span>${prev ? esc(prev.title) : "Début"}</button><button type="button" data-go="${at + 1}" ${next ? "" : "disabled"}><span class="mono">Suivante →</span>${next ? esc(next.title) : "La suite s’écrit"}</button></div>`;
  }
  dContent.addEventListener("click", (e) => {
    const g = e.target.closest("[data-go]");
    if (g && !g.disabled) { go(+g.dataset.go, "drawer"); drawer.scrollTop = 0; return; }
    const ph = e.target.closest("[data-photo]");
    if (ph) {
      dContent.querySelector(".d-gallery picture").outerHTML = picture(ph.dataset.photo, steps[at].title, "(min-width: 1000px) 560px, 100vw", true);
      dContent.querySelectorAll("[data-photo]").forEach((b) => b.setAttribute("aria-pressed", String(b === ph)));
      return;
    }
    const sh = e.target.closest("[data-share]");
    if (sh) {
      const s = steps[at], url = location.href.split("#")[0] + "#" + s.id, label = sh.textContent;
      const done = (t) => { sh.textContent = t; setTimeout(() => (sh.textContent = label), 2000); };
      if (navigator.share) navigator.share({ title: `${s.title} · Le voyage de Tidiane Diop`, url }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => done("Lien copié"), () => done(url));
      else done(url);
    }
  });
  let lastFocus = null;
  function openDrawer() {
    lastFocus = document.activeElement;
    renderDrawer();
    drawer.hidden = false;
    document.documentElement.classList.add("drawer-open");
    requestAnimationFrame(() => drawer.classList.add("open"));
    $("#d-title").focus({ preventScroll: true });
  }
  function closeDrawer() {
    drawer.classList.remove("open");
    document.documentElement.classList.remove("drawer-open");
    setTimeout(() => { drawer.hidden = true; }, reduce ? 0 : 300);
    (card.querySelector("[data-more]") || lastFocus || card).focus({ preventScroll: true });
  }
  $("#d-close").addEventListener("click", closeDrawer);

  /* Intro */
  const restart = $("#v-restart"), start = $("#v-start");
  const last = idx(save.last);
  if (last > -1) {
    start.innerHTML = `Reprendre mon voyage <span class="arrow" aria-hidden="true">→</span>`;
    restart.hidden = false;
  }
  start.addEventListener("click", () => go(last > -1 ? last : 0, "start"));
  restart.addEventListener("click", () => { save = { seen: [], last: null }; writeSave(save); go(0, "start"); });
  function hideIntro() {
    if (started) return;
    started = true;
    intro.classList.add("gone");
    setTimeout(() => (intro.hidden = true), reduce ? 0 : 600);
    rail.hidden = false;
    voyage.classList.add("is-on");
  }

  $("#v-overview").addEventListener("click", () => { if (world3d) world3d.overview(); });

  /* Clavier et gestes */
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !drawer.hidden) return closeDrawer();
    if (!started || /^(INPUT|TEXTAREA|SELECT|VIDEO)$/.test(e.target.tagName)) return;
    const r = voyage.getBoundingClientRect();
    if (r.bottom < 120 || r.top > window.innerHeight * 0.6) return;
    if (e.key === "ArrowRight") { e.preventDefault(); go(at + 1, "key"); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(at - 1, "key"); }
  });
  let tx = null, ty = null;
  const swipeStart = (e) => { if (e.touches.length === 1) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; } };
  const swipeEnd = (e) => {
    if (tx === null) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && !e.target.closest(".d-thumbs")) go(at + (dx < 0 ? 1 : -1), "swipe");
  };
  [card, drawer].forEach((el) => { el.addEventListener("touchstart", swipeStart, { passive: true }); el.addEventListener("touchend", swipeEnd, { passive: true }); });

  /* Liens vers une étape (liste, calendrier, ancre partagée) */
  const toVoyage = (smooth) => {
    const head = document.querySelector(".site-header");
    const top = voyage.getBoundingClientRect().top + window.scrollY - (head ? head.offsetHeight : 0);
    window.scrollTo({ top: Math.max(0, top), behavior: smooth && !reduce ? "smooth" : "auto" });
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-step]");
    if (!a) return;
    const i = idx(a.dataset.step);
    if (i < 0) return;
    e.preventDefault();
    toVoyage(true);
    go(i, "list");
  });
  window.addEventListener("hashchange", () => {
    const i = idx(decodeURIComponent(location.hash.slice(1)));
    if (i > -1 && i !== at) { toVoyage(false); go(i, "hash"); }
  });

  /* Le monde 3D */
  const api = {
    steps, worlds, current, voyage,
    onPick: (i) => go(i, "world"),
    secrets, onSecret: (k) => openSecret(k),
    onInteract: () => voyage.classList.add("touched"),
  };
  document.documentElement.classList.add("voyage-ready");
  World3D(api).then((w) => {
    world3d = w;
    if (w) { voyage.classList.add("has-3d"); if (at > -1) w.focus(at, true); }
  });

  const startId = decodeURIComponent((location.hash || "").slice(1));
  if (idx(startId) > -1) { go(idx(startId), "init"); toVoyage(false); }
  return { go };
}

/* ---------------- Monde 3D ---------------- */
function webglOK() {
  try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; }
}

function rng(seed) { let x = seed || 1; return () => (x = (x * 16807) % 2147483647) / 2147483647; }

async function World3D(api) {
  if (!webglOK()) return null;
  let THREE;
  try { THREE = await import("./vendor/three.module.min.js"); } catch (e) { return null; }
  const { steps, worlds, current, voyage } = api;
  const secrets = api.secrets || [];
  const canvas = $("#v-canvas"), labels = $("#v-labels");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const INK = new THREE.Color("#08080b");
  const PAPER = new THREE.Color("#f1ede4"), VIOLET = new THREE.Color("#7a3cf0"), VHI = new THREE.Color("#b494ff"), GOLD = new THREE.Color("#f0cf86");
  const scene = new THREE.Scene();
  scene.background = INK;
  scene.fog = new THREE.FogExp2(INK, 0.0072);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 600);

  scene.add(new THREE.HemisphereLight(0xd8d2ff, 0x0b0b10, 0.75));
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.2);
  sun.position.set(-40, 60, 30);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x7a3cf0, 0.9);
  rim.position.set(50, 20, -60);
  scene.add(rim);

  /* Mer : grille topographique animée */
  const seaMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { uTime: { value: 0 }, uFog: { value: scene.fog.density } },
    vertexShader: `uniform float uTime; varying vec3 vW; varying float vD;
      void main(){ vec3 p = position; vec4 w = modelMatrix * vec4(p,1.0);
        w.y += sin(w.x*0.18+uTime*0.6)*0.18 + cos(w.z*0.15+uTime*0.45)*0.18;
        vW = w.xyz; vec4 mv = viewMatrix * w; vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uFog; uniform float uTime; varying vec3 vW; varying float vD;
      void main(){
        vec2 g = abs(fract(vW.xz/6.0) - 0.5);
        float grid = 1.0 - smoothstep(0.0, 0.04, min(g.x, g.y) );
        float ring = 1.0 - smoothstep(0.0, 0.06, abs(fract(length(vW.xz - vec2(6.0,-4.0))/9.0 - uTime*0.02) - 0.5));
        vec3 col = vec3(0.03,0.03,0.042) + vec3(0.48,0.24,0.94)*grid*0.09 + vec3(0.95,0.93,0.89)*ring*0.03;
        float fog = 1.0 - exp(-pow(uFog*vD,2.0));
        gl_FragColor = vec4(mix(col, vec3(0.031,0.031,0.043), clamp(fog,0.0,1.0)), 1.0);
      }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 600, 160, 160), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.3;
  scene.add(sea);

  /* Îles en terrasses (relief topographique) */
  function blob(r, seed, k) {
    const rand = rng(seed), pts = [], N = 22, j = [];
    for (let i = 0; i < N; i++) j.push(0.78 + rand() * 0.34);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const jj = (j[i] + j[(i + 1) % N] + j[(i + N - 1) % N]) / 3;
      pts.push(new THREE.Vector2(Math.cos(a) * r * jj * k, Math.sin(a) * r * jj * k));
    }
    return new THREE.Shape(new THREE.SplineCurve([...pts, pts[0]]).getPoints(90));
  }
  const LEVEL = 0.7, LEVELS = [1, 0.8, 0.6];
  const islandTop = LEVELS.length * LEVEL;
  const islands = new THREE.Group();
  scene.add(islands);
  const edgeMat = new THREE.LineBasicMaterial({ color: PAPER, transparent: true, opacity: 0.32 });
  worlds.forEach((w, wi) => {
    const isl = w.island || { x: wi * 22, z: -wi * 16, r: 10 };
    const fog = w.visibility === "fog", partial = w.visibility === "partial";
    const g = new THREE.Group();
    g.position.set(isl.x, 0, isl.z);
    LEVELS.forEach((k, li) => {
      const geo = new THREE.ExtrudeGeometry(blob(isl.r, (w.seed || 7) + li * 3, k), { depth: LEVEL, bevelEnabled: false, curveSegments: 4 });
      geo.rotateX(-Math.PI / 2);
      const op = { transparent: fog || partial, opacity: fog ? 0.25 : partial ? 0.8 : 1 };
      const top = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.7, 0.06, 0.13 + li * 0.035), roughness: 0.95, ...op });
      const side = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.7, 0.08, 0.05), roughness: 1, ...op });
      const m = new THREE.Mesh(geo, [top, side]);
      m.position.y = li * LEVEL - 0.3;
      g.add(m);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), edgeMat.clone());
      edges.material.opacity = fog ? 0.1 : partial ? 0.2 : 0.32;
      edges.position.copy(m.position);
      g.add(edges);
    });
    islands.add(g);
    w._center = new THREE.Vector3(isl.x, islandTop, isl.z);
    w._r = isl.r;
  });

  /* Le large : îlots lointains et ciel étoilé, pour la profondeur du monde ouvert */
  {
    const rand = rng(97), decoMat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.7, 0.05, 0.08), roughness: 1, flatShading: true });
    const keep = worlds.map((w) => w._center);
    const center0 = keep.reduce((acc, c) => acc.add(c), new THREE.Vector3()).divideScalar(keep.length);
    for (let i = 0; i < 46; i++) {
      const a = rand() * Math.PI * 2, d = 45 + rand() * 95;
      const x = center0.x + Math.cos(a) * d, z = center0.z + Math.sin(a) * d;
      if (keep.some((c) => Math.hypot(c.x - x, c.z - z) < 24)) continue;
      const r = 2 + rand() * 6, hgt = 0.4 + rand() * 1.4;
      const geo = new THREE.ExtrudeGeometry(blob(r, 200 + i, 1), { depth: hgt, bevelEnabled: false, curveSegments: 3 });
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, decoMat); m.position.set(x, -0.3, z); scene.add(m);
    }
    const sp = [];
    for (let i = 0; i < 900; i++) {
      const a = rand() * Math.PI * 2, e = 0.08 + rand() * 0.9, R = 280;
      sp.push(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * R, Math.sin(a) * Math.cos(e) * R);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcfc8ff, size: 1.1, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.6 })));
  }

  /* Brume (chapitres à venir) */
  function fogTexture() {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d"), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(40,36,60,0.9)"); gr.addColorStop(0.5, "rgba(20,20,30,0.45)"); gr.addColorStop(1, "rgba(8,8,11,0)");
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const fogTex = fogTexture();
  const mists = [];
  worlds.forEach((w) => {
    if (w.visibility === "revealed") return;
    const count = w.visibility === "fog" ? 9 : 4, rand = rng((w.seed || 5) * 13);
    for (let i = 0; i < count; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex, transparent: true, depthWrite: false, opacity: w.visibility === "fog" ? 0.95 : 0.5 }));
      const sz = w._r * (1.2 + rand() * 1.2);
      s.scale.set(sz, sz * 0.55, 1);
      s.position.set(w._center.x + (rand() - 0.5) * w._r * 1.6, 1.5 + rand() * 3, w._center.z + (rand() - 0.5) * w._r * 1.6);
      s.userData.base = s.position.clone(); s.userData.ph = rand() * 6;
      scene.add(s); mists.push(s);
    }
  });

  /* Balises : une par étape, taille selon l'importance */
  const SIZE = { log: 0.5, checkpoint: 0.7, territory: 1, boss: 1.05, victory: 1.1, treasure: 1.7 };
  const glowTex = (() => {
    const c = document.createElement("canvas"); c.width = 16; c.height = 128;
    const x = c.getContext("2d"), gr = x.createLinearGradient(0, 128, 0, 0);
    gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gr; x.fillRect(0, 0, 16, 128);
    return new THREE.CanvasTexture(c);
  })();
  const pickables = [];
  const beacons = steps.map((s, i) => {
    const w = worlds.find((x) => x.id === s.world) || worlds[0];
    const sib = steps.filter((t) => t.world === s.world), k = sib.indexOf(s), m = sib.length;
    const span = Math.min(Math.PI * 1.5, 0.75 * m), a0 = -span / 2 + (w.seed || 1);
    const ang = m > 1 ? a0 + (span * k) / (m - 1) : (w.seed || 1);
    const rad = m > 1 ? w._r * 0.36 : 0;
    const pos = new THREE.Vector3(w._center.x + Math.cos(ang) * rad, islandTop - 0.3, w._center.z + Math.sin(ang) * rad);
    const size = SIZE[s.marker] || 0.7;
    const done = s.status === "termine", here = s.status === "en-cours", goal = s.status === "objectif";
    const col = goal ? GOLD : here ? VHI : done ? PAPER : VIOLET;
    const g = new THREE.Group();
    g.position.copy(pos);
    const ring = new THREE.Mesh(new THREE.RingGeometry(size * 0.75, size * 0.95, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02;
    g.add(ring);
    const h = 1.6 + size * 3.2;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.12, size * 0.32, h, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: col, map: glowTex, transparent: true, opacity: done ? 0.45 : 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.y = h / 2;
    g.add(beam);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(size * 0.42, 0), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: done ? 0.55 : 0.9, flatShading: true, roughness: 0.4 }));
    gem.position.y = h + size * 0.3;
    g.add(gem);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(Math.max(1.4, size * 1.6), 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = h * 0.6; hit.userData.i = i;
    g.add(hit); pickables.push(hit);
    scene.add(g);
    const label = document.createElement("div");
    label.className = "w-label" + (here ? " is-here" : "") + (goal ? " is-goal" : "");
    label.innerHTML = `<span class="w-in">${here ? '<span class="w-here">Tidiane est ici</span>' : ""}<span class="w-t">${esc(s.title)}</span></span>`;
    labels.appendChild(label);
    return { g, gem, ring, beam, pos, top: new THREE.Vector3(pos.x, pos.y + h + size * 0.3, pos.z), size, label, here };
  });

  /* Noms de chapitres au-dessus des îles */
  const chapterLabels = worlds.map((w) => {
    const el = document.createElement("div");
    el.className = "w-chapter" + (w.visibility === "fog" ? " is-fog" : "");
    el.innerHTML = `<span>Chapitre ${esc(w.no)}</span><strong>${esc(w.name)}</strong>`;
    labels.appendChild(el);
    return { el, p: new THREE.Vector3(w._center.x, islandTop + 7 + w._r * 0.15, w._center.z - w._r * 0.55) };
  });

  /* Objectifs voilés : îlots dans la brume, hors de la route */
  const secretMarks = secrets.map((x, k) => {
    const g = new THREE.Group(); g.position.set(x.x, 0, x.z);
    const rand = rng(300 + k * 11), r = 3.2 + rand() * 1.6;
    [1, 0.7].forEach((kk, li) => {
      const geo = new THREE.ExtrudeGeometry(blob(r, 400 + k * 7 + li, kk), { depth: 0.6, bevelEnabled: false, curveSegments: 3 });
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.75, 0.08, 0.1 + li * 0.04), roughness: 1, transparent: true, opacity: 0.75 }));
      m.position.y = li * 0.6 - 0.3; g.add(m);
    });
    const top = 0.9;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.28, 4.2, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: VHI, map: glowTex, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.y = top + 2.1; g.add(beam);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: VIOLET, emissive: VIOLET, emissiveIntensity: 0.6, flatShading: true, transparent: true, opacity: 0.8, wireframe: x.mode === "hidden" }));
    gem.position.y = top + 4.6; g.add(gem);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = top + 3; hit.userData.secret = k; g.add(hit); pickables.push(hit);
    scene.add(g);
    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: fogTex, transparent: true, depthWrite: false, opacity: 0.85 }));
      const sz = 9 + rand() * 6; sp.scale.set(sz, sz * 0.5, 1);
      sp.position.set(x.x + (rand() - 0.5) * 6, 1.2 + rand() * 2.5, x.z + (rand() - 0.5) * 6);
      sp.userData.base = sp.position.clone(); sp.userData.ph = rand() * 6;
      scene.add(sp); mists.push(sp);
    }
    const label = document.createElement("div");
    label.className = "w-label is-secret" + (x.mode === "hidden" ? " is-veiled" : "");
    label.innerHTML = `<span class="w-in"><span class="w-t">${x.mode === "dateHidden" && x.title ? `${esc(x.title)} · <i class="w-blur">00 · 00</i>` : '<i class="w-blur">Objectif secret</i>'}</span></span>`;
    labels.appendChild(label);
    return { gem, pos: new THREE.Vector3(x.x, top, x.z), top: new THREE.Vector3(x.x, top + 5.4, x.z), label };
  });

  /* Route : parcourue (pleine) et à venir (pointillés) */
  const pts = beacons.map((b) => b.pos.clone().add(new THREE.Vector3(0, 0.35, 0)));
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const tAt = pts.map((_, i) => i / Math.max(1, pts.length - 1));
  // Paramètre de courbe le plus proche de chaque balise (pour couper la route à l'étape actuelle)
  const samples = curve.getSpacedPoints(600);
  const tFor = (p) => { let best = 0, bd = Infinity; samples.forEach((q, k) => { const d = q.distanceToSquared(p); if (d < bd) { bd = d; best = k; } }); return best / 600; };
  for (let i = 0; i < pts.length; i++) tAt[i] = tFor(pts[i]);
  // La route pleine va jusqu'à la dernière étape vécue (terminée ou en cours), les pointillés au-delà.
  const reached = steps.reduce((m, s, i) => (s.status === "termine" || s.status === "en-cours" ? i : m), current);
  const tCur = tAt[reached] || 0;
  const donePts = samples.filter((_, k) => k / 600 <= tCur + 1e-4);
  if (donePts.length > 1) {
    const doneCurve = new THREE.CatmullRomCurve3(donePts);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(doneCurve, Math.max(20, donePts.length), 0.1, 6, false), new THREE.MeshBasicMaterial({ color: PAPER })));
  }
  const futPts = samples.filter((_, k) => k / 600 >= tCur - 1e-4);
  if (futPts.length > 1) {
    const geo = new THREE.BufferGeometry().setFromPoints(futPts);
    const line = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: VHI, dashSize: 0.6, gapSize: 0.7, transparent: true, opacity: 0.9 }));
    line.computeLineDistances();
    scene.add(line);
  }
  // Une étincelle qui parcourt la route déjà faite
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  scene.add(spark);

  /* Caméra : vols entre les étapes, exploration libre au doigt ou à la souris */
  // Vue d'ensemble : cadrée sur toute la carte, objectifs voilés compris
  const box = new THREE.Box3();
  worlds.forEach((w) => box.expandByPoint(w._center));
  secretMarks.forEach((m) => box.expandByPoint(m.pos));
  const center = box.getCenter(new THREE.Vector3()).setY(islandTop);
  const span = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
  const farR = () => Math.min(170, Math.max(isDesk() ? 78 : 115, span * (isDesk() ? 0.82 : 1.25)));
  const cam = { target: center.clone(), theta: -0.55, phi: 0.78, radius: 120 };
  const want = { target: center.clone(), theta: -0.55, phi: 0.92, radius: farR() };
  let auto = true, active = -1, userMoved = false;

  let activeSecret = -1;
  function focusSecret(k) {
    const m = secretMarks[k]; if (!m) return;
    active = -1; activeSecret = k; auto = false;
    want.target.copy(m.pos).add(new THREE.Vector3(0, 2, 0));
    want.phi = 1.08; want.radius = isDesk() ? 26 : 32;
    beacons.forEach((x) => x.label.classList.remove("is-active"));
    secretMarks.forEach((x, j) => x.label.classList.toggle("is-active", j === k));
    wake();
  }
  function focus(i, instant) {
    active = i; auto = false; activeSecret = -1;
    secretMarks.forEach((x) => x.label.classList.remove("is-active"));
    const b = beacons[i];
    want.target.copy(b.pos).add(new THREE.Vector3(0, 1.6, 0));
    const nxt = beacons[i + 1] || beacons[i - 1];
    if (nxt) {
      // on regarde dans le sens de la route
      const d = nxt.pos.clone().sub(b.pos);
      const sign = beacons[i + 1] ? 1 : -1;
      want.theta = Math.atan2(d.x * sign, d.z * sign) + Math.PI + 0.5;
    }
    want.phi = 1.12;
    want.radius = (isDesk() ? 24 : 30) + b.size * 3;
    if (instant || reduce) Object.assign(cam, { theta: want.theta, phi: want.phi, radius: want.radius }), cam.target.copy(want.target);
    beacons.forEach((x, k) => x.label.classList.toggle("is-active", k === i));
    wake();
  }
  function overview() {
    active = -1; activeSecret = -1;
    secretMarks.forEach((x) => x.label.classList.remove("is-active"));
    want.target.copy(center); want.phi = 0.92; want.radius = farR();
    beacons.forEach((x) => x.label.classList.remove("is-active"));
    wake();
  }
  // unwrap theta to go the short way
  function shortAngle(a, b) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d; }

  // Pointeur : glisser = tourner, molette / pincer = zoom, toucher sans glisser = choisir une balise
  const ptrs = new Map();
  let downAt = null, moved = 0, pinch0 = 0;
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) { downAt = { x: e.clientX, y: e.clientY }; moved = 0; }
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); }
    api.onInteract(); auto = false; wake();
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = ptrs.get(e.pointerId);
    if (!p) { hover(e); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (ptrs.size === 1) {
      moved += Math.abs(dx) + Math.abs(dy);
      want.theta -= dx * 0.006;
      want.phi = Math.min(1.35, Math.max(0.35, want.phi - dy * 0.004));
    } else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch0) want.radius = Math.min(170, Math.max(9, want.radius * (pinch0 / d)));
      pinch0 = d; moved += 10;
    }
    userMoved = true; wake();
  });
  const up = (e) => {
    ptrs.delete(e.pointerId);
    if (ptrs.size === 0 && downAt && moved < 8) pick(e);
    if (ptrs.size < 2) pinch0 = 0;
    downAt = null;
  };
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", (e) => ptrs.delete(e.pointerId));
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    want.radius = Math.min(170, Math.max(9, want.radius * (1 + Math.sign(e.deltaY) * 0.1)));
    api.onInteract(); auto = false; wake();
  }, { passive: false });

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function hitObj(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects(pickables, false)[0];
    return h ? h.object : null;
  }
  function hitAt(e) { const h = hitObj(e); return h && h.userData.i !== undefined ? h.userData.i : -1; }
  function pick(e) {
    const h = hitObj(e);
    if (h && h.userData.secret !== undefined) api.onSecret(h.userData.secret);
    else if (h && h.userData.i !== undefined) api.onPick(h.userData.i);
  }
  let hovered = -1;
  function hover(e) {
    if (e.pointerType === "touch") return;
    const ho = hitObj(e);
    canvas.style.cursor = ho ? "pointer" : "grab";
    const i = ho && ho.userData.i !== undefined ? ho.userData.i : -1;
    if (i !== hovered) {
      if (hovered > -1) beacons[hovered].label.classList.remove("is-hover");
      hovered = i;
      if (i > -1) beacons[i].label.classList.add("is-hover");
      wake();
    }
  }

  /* Boussole de cap (façon jeu vidéo) : suit la caméra ; Los Angeles et la prochaine étape y sont marquées */
  const compassEl = voyage.querySelector(".v-compass");
  const track = compassEl && compassEl.querySelector(".vc-track");
  const headingEl = compassEl && compassEl.querySelector(".vc-deg");
  const PX = 3; // pixels par degré
  if (track) {
    const names = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SO", 270: "O", 315: "NO" };
    let html = "";
    for (let d = -360; d <= 720; d += 15) {
      const n = ((d % 360) + 360) % 360;
      html += `<span class="vc-tick${names[n] ? " is-card" : ""}${n === 0 ? " is-n" : ""}" style="left:${(d + 360) * PX}px">${names[n] ? `<em>${names[n]}</em>` : ""}</span>`;
    }
    track.innerHTML = html;
  }
  const goalIdx = steps.findIndex((s) => s.status === "objectif" && /los angeles|la28/i.test((s.title || "") + " " + (s.id || "")));
  const goalI = goalIdx > -1 ? goalIdx : steps.length - 1;
  const goalPos = beacons[goalI].pos;
  const markGoal = compassEl && compassEl.querySelector(".vc-goal");
  const markNext = compassEl && compassEl.querySelector(".vc-next");
  const bearingTo = (p) => (Math.atan2(p.x - camera.position.x, -(p.z - camera.position.z)) * 180) / Math.PI;
  const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
  function updateCompass() {
    if (!compassEl || !track) return;
    const w = compassEl.clientWidth, half = w / 2;
    const heading = (((Math.atan2(cam.target.x - camera.position.x, -(cam.target.z - camera.position.z)) * 180) / Math.PI) + 360) % 360;
    track.style.transform = `translateX(${half - (heading + 360) * PX}px)`;
    if (headingEl) headingEl.textContent = `${String(Math.round(heading) % 360).padStart(3, "0")}°`;
    const place = (el, p) => {
      if (!el) return;
      if (!p) { el.style.opacity = "0"; return; }
      const rel = wrap(bearingTo(p) - heading);
      const clamped = Math.max(-half / PX + 6, Math.min(half / PX - 6, rel));
      el.style.transform = `translateX(${half + clamped * PX}px)`;
      el.style.opacity = "1";
      el.classList.toggle("is-edge", clamped !== rel);
    };
    place(markGoal, goalPos);
    const nextIdx = active > -1 ? active + 1 : current + 1;
    place(markNext, beacons[nextIdx] && nextIdx !== goalI ? beacons[nextIdx].pos : null);
    compassEl.classList.toggle("on-course", Math.abs(wrap(bearingTo(goalPos) - heading)) < 8);
  }

  /* Taille, décalage de cadrage (la carte d'étape ne cache pas la balise) */
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (isDesk()) camera.setViewOffset(w, h, -w * 0.17, 0, w, h);
    else camera.setViewOffset(w, h, 0, h * 0.2, w, h);
    camera.updateProjectionMatrix();
    wake();
  }
  new ResizeObserver(resize).observe(canvas);

  /* Boucle de rendu : seulement quand le monde est visible */
  let visible = true, running = false, last = performance.now(), idleFrames = 0;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (visible) wake(); }, { threshold: 0.01 }).observe(voyage);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
  function wake() { idleFrames = 0; if (!running && visible && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

  const v = new THREE.Vector3(), tmp = new THREE.Vector3();
  function project(p, el, show) {
    v.copy(p).project(camera);
    const r = canvas.getBoundingClientRect();
    const on = show && v.z < 1 && v.x > -1.15 && v.x < 1.15 && v.y > -1.15 && v.y < 1.15;
    el.style.opacity = on ? "" : "0";
    if (on) el.style.transform = `translate(${((v.x + 1) / 2) * r.width}px, ${((1 - v.y) / 2) * r.height}px)`;
    return camera.position.distanceTo(p);
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const k = reduce ? 1 : 1 - Math.exp(-dt * 2.6);
    if (auto && !reduce) want.theta += dt * 0.05;
    want.theta = shortAngle(cam.theta, want.theta);
    cam.theta += (want.theta - cam.theta) * k;
    cam.phi += (want.phi - cam.phi) * k;
    cam.radius += (want.radius - cam.radius) * k;
    cam.target.lerp(want.target, k);
    camera.position.set(
      cam.target.x + cam.radius * Math.sin(cam.phi) * Math.sin(cam.theta),
      cam.target.y + cam.radius * Math.cos(cam.phi),
      cam.target.z + cam.radius * Math.sin(cam.phi) * Math.cos(cam.theta));
    camera.lookAt(cam.target);

    const t = now / 1000;
    if (!reduce) {
      seaMat.uniforms.uTime.value = t;
      beacons.forEach((b, i) => {
        b.gem.rotation.y = t * 0.8 + i;
        const pulse = i === active ? 1 + Math.sin(t * 3) * 0.12 : b.here ? 1 + Math.sin(t * 2) * 0.08 : 1;
        b.gem.scale.setScalar(i === active ? 1.35 * pulse : pulse);
        b.ring.scale.setScalar(i === active ? 1.3 + Math.sin(t * 2.4) * 0.15 : 1);
      });
      mists.forEach((s) => { s.position.x = s.userData.base.x + Math.sin(t * 0.15 + s.userData.ph) * 2; });
      if (tCur > 0) spark.position.copy(curve.getPointAt(((t * 0.04) % 1) * tCur));
    } else {
      beacons.forEach((b, i) => { b.gem.scale.setScalar(i === active ? 1.35 : 1); });
      spark.position.copy(beacons[current].pos).add(new THREE.Vector3(0, 0.35, 0));
    }

    // Étiquettes : priorité à l'étape active, puis « Tidiane est ici », l'étape survolée, puis les plus proches ;
    // une étiquette qui en chevauche une autre plus importante est masquée.
    const rect = canvas.getBoundingClientRect(), placed = [];
    const cardEl = document.getElementById("v-card");
    if (cardEl && !cardEl.hidden) { const c = cardEl.getBoundingClientRect(); placed.push([c.left - rect.left - 8, c.top - rect.top - 8, c.right - rect.left + 8, c.bottom - rect.top + 8]); }
    const order = beacons.map((b, i) => [i, (i === active ? 0 : i === hovered ? 1 : b.here ? 2 : 3) * 1000 + camera.position.distanceTo(b.top)]).sort((a, b) => a[1] - b[1]);
    order.forEach(([i]) => {
      const b = beacons[i];
      v.copy(b.top).project(camera);
      const near = camera.position.distanceTo(b.top) < (isDesk() ? 60 : 52);
      let on = (i === active || i === hovered || b.here || near || (active < 0 && b.size >= 1)) && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      const x = ((v.x + 1) / 2) * rect.width, y = ((1 - v.y) / 2) * rect.height;
      if (on && i !== active && y < (isDesk() ? 150 : 170)) on = false; // pas sous le titre du chapitre
      if (on) {
        if (!b.w || b.wFor !== b.label.className) { b.w = b.label.firstChild.offsetWidth || 120; b.h = b.label.firstChild.offsetHeight || 28; b.wFor = b.label.className; }
        const box = [x - b.w / 2 - 4, y - b.h - 14, x + b.w / 2 + 4, y - 10];
        if (i !== active && placed.some((p) => box[0] < p[2] && box[2] > p[0] && box[1] < p[3] && box[3] > p[1])) on = false;
        else placed.push(box);
      }
      b.label.style.opacity = on ? "" : "0";
      if (on) b.label.style.transform = `translate(${x}px, ${y}px)`;
    });
    secretMarks.forEach((m, k) => {
      if (!reduce) { m.gem.rotation.y = t * 0.5 + k; m.gem.position.y = 5.5 + Math.sin(t * 1.3 + k) * 0.25; }
      v.copy(m.top).project(camera);
      const x = ((v.x + 1) / 2) * rect.width, y = ((1 - v.y) / 2) * rect.height;
      const near = camera.position.distanceTo(m.top) < (isDesk() ? 70 : 60);
      let on = (k === activeSecret || near || active < 0) && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && y > (isDesk() ? 150 : 170);
      if (on && k !== activeSecret) { const box = [x - 60, y - 40, x + 60, y - 10]; if (placed.some((p) => box[0] < p[2] && box[2] > p[0] && box[1] < p[3] && box[3] > p[1])) on = false; else placed.push(box); }
      m.label.style.opacity = on ? "" : "0";
      if (on) m.label.style.transform = `translate(${x}px, ${y}px)`;
    });
    updateCompass();
    const far = (active < 0 && activeSecret < 0) || cam.radius > 50;
    chapterLabels.forEach((c) => {
      const d = project(c.p, c.el, far);
      c.el.style.setProperty("--d", String(Math.max(0.55, Math.min(1.2, 70 / d))));
    });

    renderer.render(scene, camera);
    const settling = Math.abs(want.theta - cam.theta) + Math.abs(want.phi - cam.phi) + Math.abs(want.radius - cam.radius) + cam.target.distanceTo(want.target) > 0.002;
    idleFrames = settling ? 0 : idleFrames + 1;
    // les animations douces continuent tant que le monde est visible ; sinon on s'arrête
    if (visible && !document.hidden && (!reduce || idleFrames < 2)) requestAnimationFrame(frame);
    else running = false;
  }
  resize();
  wake();
  return { focus, focusSecret, overview };
}

/* ---------------- Démarrage ---------------- */
(async () => {
  if (!$("#voyage")) return;
  const D = await loadData();
  if (!D || !D.events || !D.events.length) return;
  Voyage(D);
})();
