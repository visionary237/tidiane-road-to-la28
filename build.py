#!/usr/bin/env python3
"""Génère le site statique « Tidiane Diop — Road to LA28 » (V2, The Journey).

Source unique des contenus factuels : data/site.json (profil, événements, journal,
partenaires, statistiques, médias). Les textes éditoriaux des pages sont ici.
Usage : python3 build.py            -> écrit les pages à la racine du dépôt
        python3 build.py <dossier>  -> écrit aussi une copie dans <dossier>
                                       (index sans squelette html/head, pour un aperçu)
"""
import html
import json
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = ROOT
DATA = json.load(open(os.path.join(ROOT, "data", "site.json"), encoding="utf-8"))
META = json.load(open(os.path.join(ROOT, "img_meta.json")))

# ---------------------------------------------------------------- configuration
SITE_URL = "https://visionary237.github.io/tidiane-road-to-la28"   # remplacer par le domaine définitif le jour venu
SITE_NAME = "Tidiane Diop — Road to LA28"
TODAY = DATA["meta"]["updated"]                 # date de référence des données (AAAA-MM-JJ)
P = DATA["profile"]
M = DATA["management"]
INSTAGRAM = P["socials"]["instagram"]
TIKTOK = P["socials"]["tiktok"]
EVENTS = DATA["events"]
TYPES = DATA["event_types"]
STATUSES = DATA["statuses"]
PARTNERS = {p["id"]: p for p in DATA["partners"]}
EPISODES = [e for e in EVENTS if e.get("episode")]
EPISODES.sort(key=lambda e: e["episode"])

NAV = [
    ("index.html", "Accueil", "00"),
    ("athlete.html", "L’athlète", "01"),
    ("road-to-la28.html", "The Journey", "02"),
    ("journal.html", "Captain’s Log", "03"),
    ("media.html", "The Vault", "04"),
    ("partenaires.html", "Allies", "05"),
    ("contact.html", "Contact", "06"),
]
CTA_NAV = ("devenir-partenaire.html", "Devenir partenaire")


def esc(s):
    return html.escape(str(s), quote=True)


def todo(s):
    return f'<span class="todo">{esc(s)}</span>'


def fr_date(iso):
    mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
    y, m, d = iso.split("-")
    return f"{int(d)} {mois[int(m) - 1]} {y}"


def pic(name, alt, sizes="100vw", cls="", eager=False, pos=None):
    """<picture> AVIF + WebP, dimensions explicites (CLS), chargement différé hors écran."""
    w, h = META[name]
    style = f' style="object-position:{pos}"' if pos else ""
    load = 'fetchpriority="high" decoding="async"' if eager else 'loading="lazy" decoding="async"'
    c = f' class="{cls}"' if cls else ""
    return (f'<picture><source type="image/avif" srcset="assets/img/{name}-800.avif 800w, assets/img/{name}-1600.avif {w}w" sizes="{sizes}">'
            f'<img src="assets/img/{name}-1600.webp" srcset="assets/img/{name}-800.webp 800w, assets/img/{name}-1600.webp {w}w" '
            f'sizes="{sizes}" width="{w}" height="{h}" alt="{esc(alt)}"{c}{style} {load}></picture>')


def status_tag(st):
    return f'<span class="status s-{st}">{esc(STATUSES[st])}</span>'


def chapter(no, name):
    return f'<p class="chapter"><b>Ch. {no}</b> {esc(name)}</p>'


def mgmt_name():
    if M.get("url"):
        return f'<a href="{esc(M["url"])}" target="_blank" rel="noopener">{esc(M["name"])}</a>'
    return esc(M["name"])


def json_script():
    """Données publiques embarquées dans la page (lues par site.js, remplaçables par un endpoint)."""
    pub = {k: DATA[k] for k in ("meta", "profile", "stats", "partners", "event_types", "statuses", "worlds", "markers", "north_star", "missions", "events")}
    pub["management"] = {k: M[k] for k in ("name", "url")}
    raw = json.dumps(pub, ensure_ascii=False).replace("</", "<\\/")
    return f'<script type="application/json" id="site-data">{raw}</script>'


ALT = {
    "portrait_nb": "Tidiane Diop souriant, gants aux mains, bras posés sur les cordes du ring",
    "sourire": "Tidiane souriant en salle, mains bandées",
    "garde": "Tidiane en garde sur le ring, lumière turquoise",
    "ballon": "Tidiane en exercice avec un ballon lesté",
    "sac_nb": "Tidiane frappant le sac, noir et blanc",
    "sparring_nb": "Sparring à l’entraînement",
    "road_duo": "Tidiane en débardeur ROAD, souriant, avec un membre du club",
    "profil_dore": "Tidiane de profil, gants aux mains, en lumière dorée",
    "pushup": "Tidiane en pompes sur le ring",
    "halteres": "Tidiane marchant avec des haltères dans un gymnase",
    "ring_public": "Échange sur le ring devant un public qui filme",
    "sac_couleur": "Tidiane à l’entraînement au sac",
    "kettlebell": "Tidiane, kettlebell sur l’épaule",
    "pattes": "Séance aux pattes d’ours avec Coach du peuple",
    "bk_equipe": "Tidiane, poings levés, entre deux représentants de Brothers Kitchen",
    "bk_salle": "Salle du restaurant Brothers Kitchen",
    "bk_facade": "Façade du restaurant Brothers Kitchen de nuit",
    "bk_plat": "Plat de Brothers Kitchen : poulet croustillant, riz et sauce",
}

# ---------------------------------------------------------------- gabarit commun
def page(slug, title, desc, body, og_image="assets/img/og-tidiane.jpg", jsonld=None, full_doc=True, data=False):
    url = f"{SITE_URL}/{'' if slug == 'index.html' else slug}"
    nav_items = "".join(
        f'<li><a href="{h}"{" aria-current=\"page\"" if h == slug else ""}>{esc(t)}</a></li>' for h, t, _ in NAV[1:])
    nav_items += f'<li class="nav-cta"><a href="{CTA_NAV[0]}"{" aria-current=\"page\"" if slug == CTA_NAV[0] else ""}>{CTA_NAV[1]}</a></li>'
    mnav = "".join(
        f'<li><a href="{h}"{" aria-current=\"page\"" if h == slug else ""}>{esc(t)}<span>{n}</span></a></li>' for h, t, n in NAV)
    mnav += f'<li><a href="{CTA_NAV[0]}">{CTA_NAV[1]}<span>→</span></a></li>'
    ld = f'<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>' if jsonld else ""
    head = f"""<title>{esc(title)}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="{esc(SITE_NAME)}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE_URL}/{og_image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#08080b">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="assets/fonts/archivo-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/site.css">
<script>document.documentElement.className+=" js"</script>
{ld}"""
    content = f"""<a class="skip" href="#contenu">Aller au contenu</a>
<header class="site-header">
  <div class="wrap">
    <a class="brand" href="index.html">Tidiane Diop <small>60 kg · LA28</small></a>
    <nav class="nav" aria-label="Navigation principale"><ul>{nav_items}</ul></nav>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="mobile-nav"><span class="bars" aria-hidden="true"><i></i><i></i><i></i></span><span class="txt">Menu</span></button>
  </div>
  <nav id="mobile-nav" class="mobile-nav" aria-label="Navigation mobile" hidden><div class="wrap"><ul>{mnav}</ul></div></nav>
</header>
<main id="contenu">
{body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <p class="footer-title">Le rêve est à Los Angeles.<br><span class="accent">Le travail commence ici.</span></p>
    <div class="footer-grid">
      <div class="stack-sm">
        <p class="muted">Tidiane Diop, boxeur amateur en catégorie 60 kg, basé au Havre. Los Angeles 2028 est un objectif sportif, pas une qualification acquise.</p>
        <p class="mono muted">Management · {mgmt_name()}</p>
      </div>
      <div><h2>Le parcours</h2><ul><li><a href="athlete.html">L’athlète</a></li><li><a href="road-to-la28.html">The Journey · la carte</a></li><li><a href="journal.html">Captain’s Log · journal de bord</a></li><li><a href="media.html">The Vault · médiathèque</a></li><li><a href="partenaires.html">Allies · partenaires</a></li></ul></div>
      <div><h2>Partenaires</h2><ul><li><a href="partenaires.html">Partenaires actuels</a></li><li><a href="devenir-partenaire.html">Devenir partenaire</a></li><li><a href="opportunites.html">Opportunités</a></li><li><a href="dossier-sponsoring.html">Dossier sponsoring</a></li></ul></div>
      <div><h2>Suivre</h2><ul><li><a href="{INSTAGRAM}" rel="noopener" target="_blank">Instagram @{P['handle']}</a></li><li><a href="{TIKTOK}" rel="noopener" target="_blank">TikTok @{P['handle']}</a></li><li><a href="contact.html">Contacter le management</a></li></ul></div>
    </div>
    <div class="legal"><span>© <span data-current-year>2026</span> Tidiane Diop</span><a href="mentions-legales.html">Mentions légales et données personnelles</a><span>Site sans cookie</span><span>Données au {fr_date(TODAY)}</span></div>
  </div>
</footer>
{json_script() if data else ''}
<script src="assets/config.js"></script>
{'<script src="assets/mfos-adapter.js"></script>' if data else ''}
<script src="assets/site.js"></script>"""
    if full_doc:
        return f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
{head}
</head>
<body>
{content}
</body>
</html>
"""
    return head + "\n" + content + "\n"


def cta_band(title, text, primary=("devenir-partenaire.html", "Devenir partenaire"), secondary=("journal.html", "Suivre le parcours")):
    return f"""<section class="cta-band"><div class="wrap">
  <div class="stack"><h2>{title}</h2><p class="lead">{text}</p></div>
  <div class="actions"><a class="btn btn-ghost" href="{primary[0]}">{primary[1]}</a><a class="btn btn-ghost" href="{secondary[0]}">{secondary[1]}</a></div>
</div></section>"""


def stats_html():
    cells = "".join(
        f'<div class="stat"><b>{esc(s["value"])}</b><span>{esc(s["label"])}</span><span class="date">{esc(s["platform"])} · {esc(fr_date(s["as_of"]) if len(s["as_of"]) == 10 else "oct. 2026")}</span></div>'
        for s in DATA["stats"]["items"])
    return f"""<div class="stats">{cells}</div>
<p class="source">Instagram : chiffres communiqués par le management au {fr_date(DATA['stats']['as_of'])}. Les 51,9 k vues sont un total cumulé (période à préciser) : ce n’est ni une portée unique, ni un chiffre mensuel. TikTok : relevé du profil d’octobre 2026 ; une vidéo épinglée est une sélection, pas une moyenne. Aucun taux d’engagement n’est publié faute de méthode documentée.</p>"""


def next_event():
    up = [e for e in EVENTS if e["status"] == "a-venir"]
    return up[0] if up else None


def partner_names(ids):
    return ", ".join(f'<a href="partenaires.html#{i}">{esc(PARTNERS[i]["name"])}</a>' for i in ids if i in PARTNERS)


def person(role, name, text, thumb=None, mono=None, links=()):
    if thumb:
        v = f'<img class="avatar" src="assets/img/{thumb}.webp" width="240" height="240" alt="" loading="lazy" decoding="async">'
    else:
        v = f'<span class="avatar mono" aria-hidden="true">{esc(mono or name[:2])}</span>'
    ls = "".join(
        f'<a class="btn btn-line btn-sm" href="{esc(u)}"' + ('' if u.endswith('.html') else ' target="_blank" rel="noopener"') + f'>{esc(t)}</a>'
        for t, u in links)
    return (f'<article class="person">{v}<div class="stack-sm"><p class="label">{esc(role)}</p><h3>{esc(name)}</h3>'
            f'<p class="muted">{esc(text)}</p>' + (f'<div class="actions">{ls}</div>' if ls else '') + '</div></article>')


PERSON_LD = {"@context": "https://schema.org", "@type": "Person", "name": P["name"],
             "description": f"{P['discipline']}, catégorie {P['weight']}, basé au Havre.", "url": SITE_URL,
             "homeLocation": {"@type": "Place", "name": "Le Havre, France"},
             "sameAs": [INSTAGRAM, TIKTOK], "knowsAbout": "Boxe"}

pages = {}

# ---------------------------------------------------------------- accueil
NX = next_event()
strip_events = [e for e in EVENTS if TYPES[e["type"]]["scale"] == "major" or e["status"] == "en-cours"]
strip = "".join(
    f'<a href="road-to-la28.html#{e["id"]}"><span class="dot s-{e["status"]}" aria-hidden="true"></span>'
    f'<span class="date">{esc(e["date_label"])}</span><h3>{esc(e["title"])}</h3>{status_tag(e["status"])}</a>'
    for e in strip_events)
LAST = EPISODES[-1]
SECTOR_LIST = [
    ("nutrition", "Nutrition & restauration"), ("fitness", "Fitness & performance"), ("equipement", "Équipement sportif"),
    ("transport", "Transport & mobilité"), ("sante", "Santé & récupération"), ("entreprises", "Entreprises & institutions"),
]
partner_rows = "".join(
    f'<a class="partner-row" href="partenaires.html#{p["id"]}">'
    + (f'<img src="assets/img/{p["logo"]}.webp" width="400" height="400" alt="Logo {esc(p["name"])}" loading="lazy">' if p.get("logo")
       else f'<img src="assets/img/{p["photos"][0]}-800.webp" width="800" height="533" alt="{esc(ALT[p["photos"][0]])}" loading="lazy">')
    + f'<div class="stack-sm"><span class="label">{esc(p["role"])}</span><h3>{esc(p["name"])}</h3><p class="muted">{esc(p["summary"])}</p></div>'
    + f'<span class="pill {"on" if p["status"] == "signe" else "out"}">{esc(p["status_label"])}</span></a>'
    for p in DATA["partners"])

pages["index.html"] = ("Tidiane Diop — Road to LA28",
 "Suivez Tidiane Diop, boxeur amateur 60 kg du Havre, sur la route de Los Angeles 2028 : parcours, journal de bord, partenaires et sponsoring.",
 f"""<section class="hero">
  <div class="hero-photo">{pic('portrait_nb', ALT['portrait_nb'], '100vw', eager=True)}</div>
  <div class="wrap">
    <div class="kicker"><span class="label">{esc(P['discipline'])}</span><span class="mono muted">{esc(P['weight'])}</span><span class="mono muted">Le Havre → Los Angeles</span></div>
    <h1 class="mega">Tidiane<span class="accent">Diop</span></h1>
    <p class="headline">Le rêve est à Los Angeles. Le travail commence ici.</p>
    <div class="actions"><a class="btn btn-primary" href="road-to-la28.html">Suivre le parcours <span class="arrow" aria-hidden="true">→</span></a><a class="btn btn-ghost" href="devenir-partenaire.html">Devenir partenaire</a></div>
    <p class="mono muted">LA28 est un objectif sportif, pas une qualification acquise.</p>
  </div>
</section>
{f'''<section class="next" aria-label="Prochaine échéance"><div class="wrap">
  <p class="count"><span data-countdown="{NX['date']}">—</span><small>jours</small></p>
  <div class="stack-sm"><span class="label">Prochaine échéance · {esc(NX['date_label'])}</span><h3>{esc(NX['title'])}</h3><p class="muted">{esc(NX['summary'])} Lieu à confirmer.</p></div>
  {status_tag(NX['status'])}
  <a class="btn btn-line btn-sm" href="road-to-la28.html#{NX['id']}">Voir l’étape</a>
</div></section>''' if NX else ''}
<section class="section"><div class="wrap stack-lg">
  <div class="g12"><div class="c-1-7 stack">{chapter('01', 'Le parcours')}<h2>Une carrière en construction</h2></div>
  <p class="c-8-13 body push-down">Chaque étape est datée, chaque résultat vérifié. Les événements à venir le restent tant qu’ils n’ont pas eu lieu.</p></div>
  <nav class="strip" aria-label="Aperçu du parcours">{strip}</nav>
  <div class="actions"><a class="btn btn-line" href="road-to-la28.html">Ouvrir la carte du parcours <span class="arrow" aria-hidden="true">→</span></a></div>
</div></section>
<section class="section alt"><div class="wrap g12">
  <div class="c-1-6"><a href="journal.html#ep-{LAST['episode']:02d}" class="photo bw">{pic(LAST['photos'][0], ALT[LAST['photos'][0]], '(min-width: 900px) 42vw, 100vw')}</a></div>
  <div class="c-7-13 stack">
    {chapter('02', 'Dernier épisode du journal')}
    <p class="date">Épisode {LAST['episode']:02d} · {esc(LAST['date_label'])} · {esc(TYPES[LAST['type']]['label'])}</p>
    <h2>{esc(LAST['title'])}</h2>
    <p class="body">{esc(LAST['body'])}</p>
    <div class="actions"><a class="btn btn-primary btn-sm" href="journal.html#ep-{LAST['episode']:02d}">Lire l’épisode</a><a class="btn btn-line btn-sm" href="journal.html">Tous les épisodes</a></div>
  </div>
</div></section>
<section class="section"><div class="wrap g12">
  <div class="c-1-7 stack">
    {chapter('03', 'Tidiane')}
    <h2>De Dakar au Havre</h2>
    <div class="body"><p>Parti du Sénégal, Tidiane construit son parcours de boxeur depuis Le Havre, où son cousin Saliou l’a accueilli. Vice-champion de Normandie en 2025 en catégorie 60 kg, il résume sa démarche en un mot : <b>PROCESS</b>.</p></div>
    <div class="actions"><a class="btn btn-line btn-sm" href="athlete.html">Lire son histoire</a></div>
  </div>
  <figure class="c-8-13 photo bw tall push-down">{pic('sac_nb', ALT['sac_nb'], '(min-width: 900px) 38vw, 100vw')}<figcaption>Au sac · 11 juin 2026</figcaption></figure>
</div></section>
<section class="section alt"><div class="wrap stack-lg">
  <div class="stack">{chapter('04', 'Allies · partenaires actuels')}<h2>Ils accompagnent l’expédition</h2></div>
  <div>{partner_rows}</div>
</div></section>
<section class="section"><div class="wrap stack-lg">
  <div class="stack">{chapter('05', 'Audience vérifiée')}<h2>Une communauté qui suit le travail</h2></div>
  {stats_html()}
</div></section>
<section class="section alt"><div class="wrap g12">
  <div class="c-1-6 stack">{chapter('06', 'Opportunités')}<h2>Votre secteur a sa place</h2><p class="body">Six terrains d’activation, du repas d’avant-séance au déplacement en compétition.</p><div class="actions"><a class="btn btn-primary btn-sm" href="devenir-partenaire.html">Pourquoi rejoindre l’aventure</a></div></div>
  <ul class="c-7-13 list" style="gap:0">{''.join(f'<li style="padding:14px 0 14px 18px;border-bottom:1px solid var(--line)"><a href="opportunites-{s}.html" style="color:var(--paper);text-decoration:none;font-weight:600">{esc(n)}</a></li>' for s, n in SECTOR_LIST)}</ul>
</div></section>
<section class="section tight"><div class="wrap g12">
  <div class="c-1-6 stack">{chapter('07', 'Les nouvelles du parcours')}<h3>Recevoir les prochains épisodes</h3><p class="muted">Un email après chaque étape importante. Pas plus.</p></div>
  <form class="c-7-13 form" id="newsletter-form" novalidate>
    <div class="inline-form"><label class="visually-hidden" for="nl-email">Votre email</label><input id="nl-email" name="email" type="email" required autocomplete="email" placeholder="votre@email.fr"><button class="btn btn-primary" type="submit">S’inscrire</button></div>
    <div class="hp" aria-hidden="true"><label for="nl-website">Ne pas remplir</label><input id="nl-website" name="website" tabindex="-1" autocomplete="off"></div>
    <label class="check" for="nl-consent"><input id="nl-consent" name="consent" type="checkbox" required><span>J’accepte de recevoir les nouvelles du parcours. Désinscription à tout moment.</span></label>
    <p id="nl-status" class="notice" tabindex="-1" hidden role="status"></p>
  </form>
</div></section>
{cta_band('Rejoindre l’aventure', 'Associez votre marque à une ambition sportive et humaine, du Havre jusqu’à la scène internationale.', ('devenir-partenaire.html', 'Devenir partenaire'), ('dossier-sponsoring.html', 'Lire le dossier sponsoring'))}""", PERSON_LD, True)

# ---------------------------------------------------------------- l'athlète
titles_rows = "".join(
    f'<tr><td>{esc(t["year"])}</td><td>Championnat de Normandie</td><td>{esc(t["category"])}</td><td><b>{esc(t["title"])}</b></td><td class="muted">{esc(t["source"])}</td></tr>'
    for t in P["titles"])
pages["athlete.html"] = ("L’athlète — Tidiane Diop",
 "Qui est Tidiane Diop : son parcours du Sénégal au Havre, son palmarès vérifié, son équipe, sa philosophie et ses valeurs.",
 f"""<section class="page-head"><div class="wrap stack">
  {chapter('01', 'L’athlète')}
  <h1>Rencontrez Tidiane</h1>
  <p class="lead">Boxeur amateur en catégorie 60 kg, Tidiane avance avec une méthode simple : travailler, recommencer, progresser.</p>
</div></section>
<section class="section"><div class="wrap g12">
  <div class="c-1-7 stack-lg">
    <div class="stack"><p class="label">Le parcours</p><h2>Du Sénégal au Havre</h2>
      <div class="body">
        <p>Tidiane est parti de Dakar pour poursuivre sa route en Normandie. Au Havre, il a trouvé un point d’appui auprès de son cousin Saliou, qui l’a accueilli. Ce lien familial reste au cœur du projet : avancer avec des personnes qui se soutiennent et tiennent leurs engagements.</p>
        <p>Sur ses réseaux, il partage le quotidien de la préparation : le sac, le ballon lesté, le sparring, la récupération. Le mot qui accompagne ses publications, <b>PROCESS</b>, dit l’essentiel de sa philosophie.</p>
        <p>{todo('À compléter avec Tidiane : ses débuts en boxe, son arrivée au Havre, ce qui le motive, dans ses mots.')}</p>
      </div>
    </div>
    <div class="stack"><p class="label">Les valeurs</p>
      <div class="cols-2">
        <div class="value"><h3>Travail</h3><p class="muted">La régularité avant tout : chaque séance compte.</p></div>
        <div class="value"><h3>Famille</h3><p class="muted">La confiance d’un cercle proche qui tient parole.</p></div>
        <div class="value"><h3>Résilience</h3><p class="muted">Apprendre de chaque combat pour progresser.</p></div>
        <div class="value"><h3>Good vibes</h3><p class="muted">Une énergie collective qui fait avancer la salle.</p></div>
      </div>
    </div>
    <div class="stack"><p class="label">Les objectifs</p><p class="body">Confirmer le niveau régional en 2026–2027, se mesurer au niveau national, puis viser le parcours de qualification olympique applicable. Los Angeles 2028 est l’horizon, pas une promesse.</p><div class="actions"><a class="btn btn-line btn-sm" href="road-to-la28.html">Voir la feuille de route</a></div></div>
  </div>
  <div class="c-8-13 stack push-down">
    <figure class="photo">{pic('sourire', ALT['sourire'], '(min-width: 900px) 38vw, 100vw')}</figure>
    <div class="card">
      <p class="label">Fiche boxeur · saison 2026–2027</p>
      <div class="table-wrap" style="border:0"><table style="min-width:0"><tbody>
        <tr><th scope="row">Nom</th><td>{esc(P['name'])}</td></tr>
        <tr><th scope="row">Discipline</th><td>{esc(P['discipline'])}</td></tr>
        <tr><th scope="row">Catégorie</th><td>{esc(P['weight'])}</td></tr>
        <tr><th scope="row">Base</th><td>{esc(P['base'])}</td></tr>
        <tr><th scope="row">Origine</th><td>{esc(P['origin'])}</td></tr>
        <tr><th scope="row">Clubs</th><td>{esc(' · '.join(P['clubs']))}</td></tr>
        <tr><th scope="row">Réseaux</th><td><a href="{INSTAGRAM}" target="_blank" rel="noopener">Instagram</a> · <a href="{TIKTOK}" target="_blank" rel="noopener">TikTok</a> · @{P['handle']}</td></tr>
      </tbody></table></div>
    </div>
  </div>
</div></section>
<section class="section alt"><div class="wrap stack-lg">
  <div class="stack"><p class="label">Legacy · palmarès vérifié</p><h2>Les lauriers officiels</h2><p class="muted">Seuls les résultats communiqués et justifiables apparaissent ici.</p></div>
  <div class="table-wrap"><table>
    <thead><tr><th>Année</th><th>Compétition</th><th>Catégorie</th><th>Résultat</th><th>Source</th></tr></thead>
    <tbody>{titles_rows}</tbody>
  </table></div>
</div></section>
<section class="section"><div class="wrap stack-lg">
  <div class="stack"><p class="label">The Crew · l’équipe</p><h2>L’équipage</h2></div>
  <div class="people">
    {person('Encadrement', 'Coach du peuple', 'Houdé, coach de sports de combat suivi par plus de 50 000 personnes sur Instagram et TikTok. Il accompagne la préparation de Tidiane.', thumb='av_coach', links=[('Instagram', 'https://www.instagram.com/coach_du_peuple/'), ('TikTok', 'https://www.tiktok.com/@coach_du_peuple')])}
    {person('Club', 'ROAD · Ring Olympique Alain Dessaux', 'Club de boxe de Déville-lès-Rouen, salle Guynemer. Tidiane y combat sous les couleurs violettes du club.', thumb='av_road', links=[('Instagram', 'https://www.instagram.com/road_deville/')])}
    {person('Club', 'HAC Kickboxing', 'La section kickboxing du Havre Athletic Club, le club omnisports historique de la ville.', mono='HAC', links=[('Instagram', 'https://www.instagram.com/hac_kickboxing_officiel_/')])}
    {person('Famille', 'Saliou', 'Son cousin, qui l’a accueilli au Havre. Le premier soutien du projet.', thumb='av_famille')}
    {person('Management', M['name'], f"Partenariats, calendrier, communication et relation avec les sponsors. Contact : {M['contact']}.", mono='MF', links=[('Contacter', 'contact.html')])}
    {person('Athlète', P['name'], 'Les entraînements, les combats et les coulisses, chaque semaine.', thumb='av_tidiane', links=[('Instagram', INSTAGRAM), ('TikTok', TIKTOK)])}
  </div>
</div></section>
{cta_band('Suivre la suite', 'Chaque étape du parcours est racontée dans le journal de bord.', ('journal.html', 'Lire le journal'), ('road-to-la28.html', 'Voir la carte'))}""", PERSON_LD)

# ---------------------------------------------------------------- carte narrative (The Journey · Expedition Map)
WORLDS = DATA.get("worlds", [])
MARKERS = DATA.get("markers", {})
NORTH = DATA.get("north_star", {})


def timeline_items():
    """Repli sans JavaScript (et impression) : tous les épisodes, groupés par monde."""
    out = []
    for w in WORLDS:
        evs = [e for e in EVENTS if e.get("world") == w["id"]]
        out.append(f'<li class="tl-world" id="world-{w["id"]}"><span class="mono">World {esc(w["no"])} · {esc(w["period"])}</span><h3>{esc(w["name"])}</h3></li>')
        if not evs:
            out.append('<li class="tl-fog"><span class="mono muted">To be discovered</span></li>')
        for e in evs:
            m = MARKERS.get(e.get("marker"), {})
            scale = "major" if e.get("marker") in ("boss", "victory", "treasure", "territory") else "minor"
            out.append(
                f'<li class="{scale}" id="{e["id"]}" data-id="{e["id"]}">'
                f'<a class="tl-btn" href="#{e["id"]}"><span class="dot s-{e["status"]}" aria-hidden="true"></span>'
                f'<span class="date">{esc(e["date_label"])} · {esc(m.get("fr", ""))}</span><span class="tl-title">{esc(e["title"])}</span>'
                f'<span class="muted">{esc(e["summary"])}</span>{status_tag(e["status"])}</a></li>')
    return "".join(out)


def panel_static(e):
    img = pic(e["photos"][0], ALT[e["photos"][0]], '(min-width: 1000px) 40vw, 100vw') if e["photos"] else ""
    return f"""<div class="fiche-media"><div class="fiche-main">{img}</div></div>
<div class="fiche-body">
  <div class="meta">{status_tag(e['status'])}<span class="date">{esc(e['date_label'])}</span></div>
  <h2>{esc(e['title'])}</h2>
  <p class="body">{esc(e['body'])}</p>
</div>"""


CURRENT = next(e for e in EVENTS if e["status"] == "en-cours")
world_chips = "".join(
    f'<a class="wchip{" is-fog" if w["visibility"] == "fog" else ""}" href="#world-{w["id"]}" data-world="{w["id"]}"><span class="mono">{esc(w["no"])}</span>{esc(w["name"])}</a>'
    for w in WORLDS)
legend_items = "".join(
    f'<li><span class="glyph g-{k}" aria-hidden="true"></span><span><b>{esc(v["label"])}</b> {esc(v["fr"])}</span></li>'
    for k, v in MARKERS.items())
upcoming_rows = "".join(
    f'<tr><td><b>{esc(e["date_label"])}</b></td><td><a href="#{e["id"]}">{esc(e["title"])}</a></td><td>{esc(MARKERS.get(e.get("marker"), {}).get("label", ""))}</td><td>{status_tag(e["status"])}</td><td class="muted">{esc(e["source"])}</td></tr>'
    for e in EVENTS if e["status"] in ("a-venir", "a-confirmer"))
territories = "".join(
    f'<div class="tier"><span class="tier-no">Territory {i + 1}{" · en cours d’exploration" if s["status"] == "en-cours" else ""}</span><h3>{esc(s["name"])}</h3><p class="muted">{esc(d)}</p></div>'
    for i, (s, d) in enumerate(zip(NORTH.get("steps", []), [
        "Confirmer le niveau en Normandie après le laurier de vice-champion 2025.",
        "Se mesurer aux championnats de France applicables.",
        "Tournois pertinents, à identifier avec l’encadrement.",
        "Le processus de qualification olympique de l’instance compétente."])))
missions_html = "".join(f'<li>{esc(m["title"])}</li>' for m in DATA.get("missions", [])) or ""
missions_block = (f'<ul class="missions">{missions_html}</ul>' if missions_html else
    f'<div class="empty-state"><span class="mono">Aucune mission publiée</span><p>{esc(DATA.get("missions_note", ""))} Elles apparaîtront ici, dans ses mots, dès qu’il les aura validées.</p></div>')

pages["road-to-la28.html"] = ("The Journey — Road to LA28 · Tidiane Diop",
 "La carte de l’expédition de Tidiane Diop vers Los Angeles 2028 : chaque combat, chaque allié, chaque séance, épisode par épisode.",
 f"""<section class="page-head expedition-head"><div class="wrap g12">
  <div class="c-1-9 stack">{chapter('02', 'The Journey · Expedition Map')}<h1>Une carte. Un cap. Los Angeles.</h1>
  <p class="lead">Chaque point est un épisode réel de la route de Tidiane : les combats, les alliés, et les séances que personne ne voit. Touchez un point, l’épisode s’ouvre.</p></div>
  <div class="c-9-13 stack-sm push-down"><p class="count display" style="font-size:clamp(3rem,6vw,4.6rem);color:var(--violet-hi)"><span data-countdown="2028-07-14">—</span></p><p class="mono muted">jours avant l’ouverture des Jeux de Los Angeles. The Conquest : un cap, pas une qualification acquise.</p></div>
</div></section>
<section class="section tight expedition"><div class="wrap">
  <div class="savegame no-print" id="savegame" hidden>
    <div class="stack-sm"><span class="mono">Save game</span><p id="save-text"></p></div>
    <div class="actions"><button class="btn btn-primary btn-sm" type="button" id="save-continue">Continue the journey <span class="arrow" aria-hidden="true">→</span></button><button class="btn btn-line btn-sm" type="button" id="save-reset">Recommencer</button></div>
  </div>
  <nav class="worlds-nav no-print" aria-label="Chapitres de l’expédition">{world_chips}</nav>
  <details class="marker-legend no-print"><summary class="mono">Lire la carte</summary><ul>{legend_items}</ul><p class="muted">Ligne pleine : la route parcourue. Pointillés : la route à venir. Brume : dates ou participations à confirmer.</p></details>
  <div class="journey">
    <div class="chart" id="map" role="group" aria-label="Carte de l’expédition, du Sénégal à Los Angeles">
      <svg class="sea" aria-hidden="true"></svg>
    </div>
    <ol class="timeline" id="timeline">{timeline_items()}</ol>
    <div class="scrim" id="scrim" hidden></div>
    <aside class="panel" id="panel" aria-live="polite" aria-label="Fiche épisode">
      <div class="panel-bar"><span class="mono" id="panel-count"></span><span class="panel-bar-actions"><button class="btn btn-line btn-sm" type="button" id="panel-full" hidden>Plein écran</button><button class="btn btn-line btn-sm panel-close" type="button" id="panel-close">Retour à la carte</button></span></div>
      <div id="panel-content">{panel_static(CURRENT)}</div>
    </aside>
  </div>
</div></section>
<section class="section alt"><div class="wrap stack-lg">
  <div class="g12"><div class="c-1-7 stack"><p class="label">North Star</p><h2>{esc(NORTH.get('destination', 'Los Angeles 2028'))}</h2><p class="body">{esc(NORTH.get('statement', ''))}</p></div>
  <div class="c-8-13 push-down empty-state"><span class="mono">Le cap, dans ses mots</span><p>Pourquoi Los Angeles, ce que Tidiane veut prouver, ce à quoi il s’engage : ces mots seront les siens, publiés après sa validation. Personne ne parle à sa place.</p></div></div>
  <div class="stack"><p class="label">Territories</p><p class="muted">Quatre territoires avant le trésor. Aucun pourcentage de progression : la route se mesure en résultats officiels, pas en estimations.</p></div>
  <div class="tiers" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">{territories}</div>
</div></section>
<section class="section"><div class="wrap g12">
  <div class="c-1-6 stack"><p class="label">Missions</p><h2>Les missions de Tidiane</h2></div>
  <div class="c-7-13 push-down">{missions_block}</div>
</div></section>
<section class="section alt"><div class="wrap stack-lg">
  <div class="stack"><p class="label">Expedition Map · calendrier</p><h2>Les prochaines épreuves</h2><p class="muted">Données au {fr_date(TODAY)}. Les participations non confirmées sont indiquées comme telles.</p></div>
  <div class="table-wrap"><table><thead><tr><th>Date</th><th>Épreuve</th><th>Marqueur</th><th>État</th><th>Source</th></tr></thead><tbody>{upcoming_rows}</tbody></table></div>
</div></section>
{cta_band('Devenir un allié de l’expédition', 'Chaque territoire a ses besoins : préparation, déplacements, récupération. Votre entreprise peut porter une étape et apparaître sur la carte.')}""", None, True)


# ---------------------------------------------------------------- journal
ep_rows = "".join(
    f'<a class="ep-row" href="#ep-{e["episode"]:02d}"><span class="ep-no">{e["episode"]:02d}</span>'
    f'<div class="stack-sm"><span class="date">{esc(e["date_label"])} · {esc(TYPES[e["type"]]["label"])}</span><h3>{esc(e["title"])}</h3><p class="muted">{esc(e["summary"])}</p></div>'
    f'{pic(e["photos"][0], ALT[e["photos"][0]], "220px") if e["photos"] else ""}</a>'
    for e in reversed(EPISODES))


def episode_article(i, e):
    prev_e = EPISODES[i - 1] if i > 0 else None
    next_e = EPISODES[i + 1] if i + 1 < len(EPISODES) else None
    gal = "".join(f'<figure>{pic(n, ALT[n], "(min-width: 900px) 46vw, 100vw")}</figure>' for n in e["photos"])
    vids = "".join(f'<li><a href="{esc(v["url"])}" target="_blank" rel="noopener">{esc(v["label"])}</a></li>' for v in e["videos"])
    partners = partner_names(e["partners"])
    no = f'{e["episode"]:02d}'
    return f"""<article class="episode" id="ep-{no}"><div class="wrap g12">
  <div class="c-1-6 stack">
    <p class="ep-no-big" aria-hidden="true">{no}</p>
    <p class="date">Épisode {no} · {esc(e['date_label'])} · {esc(TYPES[e['type']]['label'])}</p>
    <h2>{esc(e['title'])}</h2>
    <div class="body"><p>{esc(e['body'])}</p></div>
    {f'<p class="muted">Résultat vérifié : <b style="color:var(--paper)">{esc(e["result"])}</b></p>' if e['result'] else ''}
    {f'<p class="muted">Partenaires impliqués : {partners}</p>' if partners else ''}
    {f'<ul class="list">{vids}</ul>' if vids else ''}
    <p class="source">Source : {esc(e['source'])}</p>
    <div class="actions"><a class="btn btn-line btn-sm" href="road-to-la28.html#{e['id']}">Voir l’étape sur la carte</a><button class="btn btn-line btn-sm" type="button" data-share="ep-{no}" data-title="{esc(e['title'])}">Partager</button></div>
    <nav class="ep-nav" aria-label="Épisodes voisins">
      {f'<a href="#ep-{prev_e["episode"]:02d}">← Épisode {prev_e["episode"]:02d} · {esc(prev_e["title"])}</a>' if prev_e else '<span></span>'}
      {f'<a href="#ep-{next_e["episode"]:02d}">Épisode {next_e["episode"]:02d} · {esc(next_e["title"])} →</a>' if next_e else '<span class="muted">Prochain épisode après le gala du 19 décembre</span>'}
    </nav>
  </div>
  <div class="c-7-13 ep-gallery">{gal}</div>
</div></article>"""


pages["journal.html"] = ("Journal de bord — Tidiane Diop",
 "Le journal de bord de Tidiane Diop : épisodes numérotés et datés de sa préparation, de ses combats et de ses collaborations.",
 f"""<section class="page-head"><div class="wrap g12">
  <div class="c-1-9 stack">{chapter('03', 'Captain’s Log · journal de bord')}<h1>Le carnet de route</h1>
  <p class="lead">Des épisodes courts, numérotés et datés. Rien d’inventé : chaque épisode s’appuie sur une photo, une publication ou un résultat.</p></div>
</div></section>
<section class="section tight"><div class="wrap stack">
  <p class="label">{len(EPISODES)} épisodes publiés</p>
  <nav class="episodes" aria-label="Liste des épisodes">{ep_rows}</nav>
</div></section>
{''.join(episode_article(i, e) for i, e in enumerate(EPISODES))}
{cta_band('La suite s’écrit le 19 décembre', 'Prochaine étape : le gala du 19 décembre 2026. Le prochain épisode paraît juste après.', ('road-to-la28.html', 'Voir la carte'), ('index.html#newsletter-form', 'Recevoir les nouvelles'))}""", None, True)

# ---------------------------------------------------------------- média
GALLERY = [
    ("portrait_nb", ""), ("garde", "wide"), ("sac_nb", ""), ("ballon", ""), ("sparring_nb", ""), ("pushup", "wide"),
    ("halteres", ""), ("profil_dore", ""), ("ring_public", "wide"), ("sac_couleur", ""), ("kettlebell", ""), ("pattes", ""),
    ("road_duo", ""), ("bk_equipe", "wide"),
]
gal = "".join(
    f'<button type="button" class="{cls}" data-full="assets/img/{n}-1600.webp" data-caption="{esc(ALT[n])}">{pic(n, ALT[n], "(min-width: 900px) 25vw, 50vw")}</button>'
    for n, cls in GALLERY)
pages["media.html"] = ("Media & Stories — Tidiane Diop",
 "Photos, vidéos et coulisses de la préparation de Tidiane Diop : entraînements, portraits, combats.",
 f"""<section class="page-head"><div class="wrap stack">
  {chapter('04', 'The Vault · médiathèque')}<h1>La préparation en images</h1>
  <p class="lead">Entraînements, portraits et coulisses. Les vidéos sont publiées en premier sur Instagram et TikTok.</p>
  <div class="actions"><a class="btn btn-primary btn-sm" href="{INSTAGRAM}" target="_blank" rel="noopener">Instagram @{P['handle']}</a><a class="btn btn-line btn-sm" href="{TIKTOK}" target="_blank" rel="noopener">TikTok @{P['handle']}</a></div>
</div></section>
<section class="section tight"><div class="wrap stack">
  <div class="gallery">{gal}</div>
  <p class="source">Crédits photo : {todo('noms des photographes à compléter')}. Toute réutilisation nécessite l’accord du management.</p>
</div></section>
<section class="section alt"><div class="wrap stack-lg">
  <div class="stack"><p class="label">Vidéos et récits</p><h2>À voir et à lire</h2></div>
  <div class="cols-3">
    <div class="card"><p class="label">Journal</p><h3>Les épisodes</h3><p>Chaque étape racontée, datée et sourcée.</p><a href="journal.html">Lire le journal</a></div>
    <div class="card"><p class="label">Vidéos</p><h3>Le quotidien</h3><p>Séances, préparation physique et coulisses, sur Instagram et TikTok.</p><a href="{INSTAGRAM}" target="_blank" rel="noopener">Voir sur Instagram</a></div>
    <div class="card"><p class="label">Interview</p><h3>{todo('À venir')}</h3><p>Tidiane raconte son parcours, de Dakar au Havre, dans ses mots.</p></div>
  </div>
</div></section>
<div id="lightbox" class="lightbox" hidden role="dialog" aria-modal="true" aria-label="Photo agrandie"><button class="btn btn-ghost btn-sm close" type="button">Fermer</button><figure><img alt=""><figcaption></figcaption></figure></div>""")

# ---------------------------------------------------------------- partenaires
BK = PARTNERS["brothers-kitchen"]
PF = PARTNERS["planete-fitness"]
pages["partenaires.html"] = ("Partenaires — Tidiane Diop",
 "Les entreprises qui accompagnent Tidiane Diop : Brothers Kitchen, partenaire officiel nutrition, et Planète Fitness Le Havre.",
 f"""<section class="page-head"><div class="wrap stack">
  {chapter('05', 'Allies · partenaires')}<h1>Ils font avancer l’expédition</h1>
  <p class="lead">Des entreprises du Havre qui croient au projet et s’engagent concrètement à ses côtés.</p>
</div></section>
<section class="section" id="{BK['id']}"><div class="wrap g12">
  <div class="c-1-6 stack">
    <div class="actions"><span class="pill on">{esc(BK['status_label'])}</span><span class="label">{esc(BK['role'])}</span></div>
    <h2>{esc(BK['name'])}</h2>
    <div class="body"><p>Restaurant street food du Havre, Brothers Kitchen accompagne Tidiane sur un terrain décisif pour un boxeur de 60 kg : l’alimentation. Le restaurant fournit des plats pour la préparation.</p><p>Au-delà de l’assiette, c’est un engagement local : une adresse du Havre qui soutient un athlète du Havre.</p></div>
    <ul class="list"><li>Soutien nutritionnel : plats fournis pour la préparation</li><li>Contenus tournés au restaurant</li><li>Mentions et identification sur les réseaux de Tidiane</li></ul>
    <div class="actions"><a class="btn btn-line btn-sm" href="journal.html#ep-07">Lire l’épisode 07</a></div>
  </div>
  <div class="c-7-13 partner-photos">{''.join(f'<figure>{pic(n, ALT[n], "(min-width: 900px) 46vw, 100vw")}</figure>' for n in BK['photos'][:3])}</div>
</div></section>
<section class="section alt" id="{PF['id']}"><div class="wrap g12">
  <div class="c-1-7 stack">
    <div class="actions"><img class="logo-disc" src="assets/img/{PF['logo']}.webp" width="400" height="400" alt="Logo Planète Fitness" loading="lazy"><span class="pill out">{esc(PF['status_label'])}</span></div>
    <span class="label">{esc(PF['role'])}</span>
    <h2>{esc(PF['name'])}</h2>
    <p class="body">{esc(PF['summary'])}</p>
  </div>
  <div class="c-8-13 card push-down"><p class="label">Ce que le partenariat permet</p><ul><li>Préparation physique dans la salle</li><li>Contenus tournés sur place</li><li>Moments avec les adhérents, selon accord</li></ul></div>
</div></section>
{cta_band('Votre logo à côté du leur', 'Équipement, transport, santé, entreprises : le parcours a encore de la place pour des partenaires engagés.')}""")

# ---------------------------------------------------------------- devenir partenaire
TIERS = [
    ("01", "Partenaire officiel", "Accompagner une étape du parcours et l’afficher.",
     ["Présence sur la page Partenaires et dans le dossier", "Mentions et identifications sur les réseaux", "Un contenu dédié à votre soutien"]),
    ("02", "Partenaire performance", "Soutenir la préparation : nutrition, salle, récupération, équipement ou déplacements.",
     ["Contenus réguliers tournés chez vous ou avec vos produits", "Présence sur la tenue d’entraînement, selon accord", "Bilan des actions réalisées"]),
    ("03", "Partenaire principal", "Porter le projet aux côtés de Tidiane sur la saison.",
     ["Visibilité prioritaire sur les supports autorisés", "Activations dédiées : rencontres, séances, événements", "Contenus pour votre communication interne ou RSE"]),
]
tiers_html = "".join(
    f'<div class="tier{" feature" if no == "03" else ""}"><span class="tier-no">Niveau {no}</span><h3>{esc(n)}</h3><p class="muted">{esc(r)}</p>'
    f'<ul class="list">{"".join(f"<li>{esc(i)}</li>" for i in items)}</ul>'
    f'<a class="btn {"btn-primary" if no == "03" else "btn-line"} btn-sm" href="contact.html#{["officiel", "performance", "principal"][int(no) - 1]}">En parler</a></div>'
    for no, n, r, items in TIERS)
WHY = [
    ("Le projet sportif", "Un boxeur 60 kg du Havre qui vise Los Angeles 2028, étape par étape, avec un calendrier public."),
    ("L’histoire", "De Dakar au Havre, accueilli par son cousin : un parcours humain qui se raconte sans fard."),
    ("Les valeurs", "Travail, famille, résilience, good vibes. Discipline et persévérance, au quotidien."),
    ("Une visibilité réelle", "445 abonnés Instagram et 51,9 k vues cumulées au 2 décembre 2026. Des chiffres sourcés, sans estimation gonflée."),
    ("Des activations créatives", "Repas d’avant-séance, séance ouverte à vos clients, défi d’équipe, coulisses d’un gala."),
    ("Des partenaires déjà engagés", "Brothers Kitchen a signé. Planète Fitness accompagne la préparation physique."),
]
pages["devenir-partenaire.html"] = ("Devenir partenaire — Tidiane Diop",
 "Pourquoi rejoindre l’aventure de Tidiane Diop, boxeur 60 kg du Havre en route vers LA28 : projet, audience, activations et niveaux de partenariat.",
 f"""<section class="hero">
  <div class="hero-photo">{pic('profil_dore', ALT['profil_dore'], '100vw', eager=True, pos='50% 30%')}</div>
  <div class="wrap">
    <p class="label">Devenir partenaire</p>
    <h1>Pourquoi rejoindre l’aventure&nbsp;?</h1>
    <p class="headline">Associez votre marque à une ambition sportive et humaine, du Havre jusqu’à la scène internationale.</p>
    <div class="actions"><a class="btn btn-primary" href="#niveaux">Les niveaux de partenariat</a><a class="btn btn-ghost" href="contact.html">Contacter le management</a></div>
  </div>
</section>
<section class="section"><div class="wrap stack-lg">
  <div class="stack">{chapter('01', 'Six raisons')}<h2>Ce que vous rejoignez</h2></div>
  <div class="cols-3">{''.join(f'<div class="value"><h3>{esc(t)}</h3><p class="muted">{esc(d)}</p></div>' for t, d in WHY)}</div>
</div></section>
<section class="section alt"><div class="wrap stack-lg">
  <div class="stack">{chapter('02', 'Audience réelle')}<h2>Les chiffres, sans maquillage</h2></div>
  {stats_html()}
</div></section>
<section class="section"><div class="wrap g12">
  <div class="c-1-6 stack">{chapter('03', 'Visibilité et activations')}<h2>Où votre marque apparaît</h2>
    <p class="body">Les contreparties se construisent avec vous et sont fixées par écrit. Rien n’est garanti en audience, en ventes ou en résultat sportif : nous nous engageons sur des actions.</p></div>
  <div class="c-7-13 cols-2">
    <div class="card"><p class="label">Réseaux</p><h3>Contenus dédiés</h3><p>Vidéos et stories tournées à l’entraînement, en compétition ou chez vous.</p></div>
    <div class="card"><p class="label">Ring et salle</p><h3>Tenue d’entraînement</h3><p>Votre logo sur les supports autorisés. En compétition, selon les règlements.</p></div>
    <div class="card"><p class="label">Rencontres</p><h3>Activations</h3><p>Séance ouverte, dédicace, défi d’équipe, intervention auprès de vos collaborateurs.</p></div>
    <div class="card"><p class="label">Suivi</p><h3>Bilan des actions</h3><p>Liens, captures datées et chiffres de chaque publication.</p></div>
  </div>
</div></section>
<section class="section alt" id="niveaux"><div class="wrap stack-lg">
  <div class="stack">{chapter('04', 'Niveaux de partenariat')}<h2>Trois façons de s’engager</h2>
  <p class="muted">Montants et contreparties définis ensemble, selon votre activité et le calendrier sportif. Aucun tarif public.</p></div>
  <div class="tiers">{tiers_html}</div>
  <div class="card" style="border-color:var(--violet)"><p class="label">Sur mesure</p><h3>Un apport en nature, un projet précis ?</h3><p>Repas, salle, soins, équipement, transport : nous construisons une collaboration adaptée à votre activité.</p><div class="actions"><a class="btn btn-primary btn-sm" href="contact.html#sur-mesure">Proposer un projet</a></div></div>
</div></section>
<section class="section"><div class="wrap stack-lg">
  <div class="stack">{chapter('05', 'Partenaires actuels et secteurs')}<h2>Qui est déjà là, où vous avez votre place</h2></div>
  <div>{partner_rows}</div>
  <ul class="list cols-3">{''.join(f'<li><a href="opportunites-{s}.html">{esc(n)}</a></li>' for s, n in SECTOR_LIST)}</ul>
</div></section>
{cta_band('Parlons de votre projet', f"Management {M['name']} · {M['contact']} · {M['phone']} · {M['email']}", ('contact.html', 'Contacter le management'), ('dossier-sponsoring.html', 'Lire le dossier sponsoring'))}""")

# ---------------------------------------------------------------- opportunités
SECTORS = [
    ("nutrition", "Nutrition & restauration", "bk_plat",
     "Un boxeur qui combat en 60 kg vit au rythme de son assiette. Restaurants, traiteurs et marques alimentaires y trouvent un terrain naturel.",
     ["Plats ou repas fournis pour la préparation, adaptés avec l’encadrement", "Vidéo « le repas d’avant-séance » tournée chez vous", "Rencontre ou dédicace avec votre clientèle", "Mentions et identification sur les réseaux"],
     ["Une image santé et performance", "Des contenus tournés dans votre établissement", "Une visibilité auprès du public havrais", "Un engagement local concret"],
     "Brothers Kitchen accompagne déjà Tidiane sur ce terrain."),
    ("fitness", "Fitness & performance", "halteres",
     "Les salles de sport et coachs gagnent une preuve vivante : un athlète qui s’entraîne chez eux, au quotidien.",
     ["Accès à la salle et aux cours pour la préparation", "Contenus tournés dans vos espaces", "Séances ouvertes à vos adhérents", "Défis et animations pour votre communauté"],
     ["La démonstration de vos équipements par un sportif", "De l’animation pour vos adhérents", "Des contenus réguliers pour vos réseaux"], "Planète Fitness accompagne déjà la préparation physique de Tidiane."),
    ("equipement", "Équipement sportif", "sac_couleur",
     "Gants, protections, textile, sacs : un boxeur use son matériel. Votre équipement testé en conditions réelles.",
     ["Dotation en équipement d’entraînement et de compétition", "Vidéos d’usage à l’entraînement", "Logo sur la tenue d’entraînement et d’échauffement", "Retours d’usage sur vos produits"],
     ["Une visibilité produit authentique", "Des contenus de démonstration", "Une association à la discipline et à l’effort"], "Les logos en compétition dépendent des règlements de la fédération et des organisateurs."),
    ("transport", "Transport & mobilité", "ring_public",
     "Chaque compétition hors du Havre demande un déplacement. Votre marque accompagne la route, au sens propre.",
     ["Financement ou prise en charge des déplacements en compétition", "Billets, véhicule ou carburant", "Contenus « en route vers… » avant chaque combat", "Logo sur le sac ou les supports de voyage"],
     ["Une présence à chaque étape du parcours", "Des contenus liés à des moments forts", "Un soutien utile et visible"], ""),
    ("sante", "Santé & récupération", "pushup",
     "Kinésithérapeutes, ostéopathes, préparateurs physiques, nutritionnistes : la récupération fait partie de la performance.",
     ["Suivi kiné, ostéopathie ou préparation physique", "Contenus pédagogiques sur la récupération, avec accord", "Présentation de votre cabinet ou de votre méthode", "Ateliers ou conférences communes"],
     ["Une expertise montrée sur un vrai sportif", "Une visibilité locale ciblée", "Une image de prévention et d’accompagnement"], "Le secret médical s’applique : aucun soin n’est filmé ou commenté sans l’accord de Tidiane et du praticien."),
    ("entreprises", "Entreprises & institutions", "sourire",
     "Entreprises du territoire, collectivités, acteurs de l’emploi : une histoire de persévérance à partager avec vos équipes.",
     ["Intervention ou témoignage auprès de vos collaborateurs", "Séance d’initiation ou de team building", "Contenus pour votre communication interne ou RSE", "Présence lors de vos événements"],
     ["Une histoire inspirante pour vos équipes", "Un engagement visible sur le territoire havrais", "Des contenus pour vos rapports RSE"], ""),
]
for slug, name, img, intro, acts, bens, note in SECTORS:
    pages[f"opportunites-{slug}.html"] = (f"{name} — Partenariats Tidiane Diop",
     f"Partenariat {name.lower()} avec Tidiane Diop, boxeur 60 kg du Havre : activations possibles et bénéfices attendus.",
     f"""<section class="page-head"><div class="wrap g12">
  <div class="c-1-7 stack"><p class="chapter"><b><a href="opportunites.html" style="color:inherit">Opportunités</a></b> {esc(name)}</p><h1 style="font-size:clamp(2.8rem,7vw,5.6rem)">{esc(name)}</h1><p class="lead">{esc(intro)}</p>
  <div class="actions"><a class="btn btn-primary" href="contact.html#{slug}">Discuter d’un partenariat</a></div></div>
  <figure class="c-8-13 photo">{pic(img, ALT[img], '(min-width: 900px) 38vw, 100vw')}</figure>
</div></section>
<section class="section"><div class="wrap cols-3">
  <div class="card"><p class="label">Activations possibles</p><h3>Ce que nous pouvons faire ensemble</h3><ul>{''.join(f'<li>{esc(a)}</li>' for a in acts)}</ul></div>
  <div class="card"><p class="label">Bénéfices attendus</p><h3>Ce que votre marque y gagne</h3><ul>{''.join(f'<li>{esc(b)}</li>' for b in bens)}</ul></div>
  <div class="card"><p class="label">Ce que nous mesurons</p><h3>Un suivi honnête</h3><ul><li>Publications réalisées, avec liens</li><li>Vues et interactions de chaque contenu</li><li>Actions sur le terrain, photos à l’appui</li></ul></div>
</div>
<div class="wrap" style="margin-top:24px"><p class="muted">{esc(note)} Nous nous engageons sur des actions, pas sur des ventes ni sur une audience garantie.</p></div></section>
{cta_band('Construisons votre activation', 'Dites-nous ce que vous voulez accomplir : nous proposons un format et un calendrier.', ('contact.html#' + slug, 'Nous contacter'), ('devenir-partenaire.html#niveaux', 'Voir les niveaux'))}""")

pages["opportunites.html"] = ("Opportunités de partenariat — Tidiane Diop",
 "Six secteurs, six façons de soutenir Tidiane Diop : nutrition, fitness, équipement, transport, santé, entreprises.",
 f"""<section class="page-head"><div class="wrap stack">
  {chapter('06', 'Opportunités')}<h1>Votre secteur, votre activation</h1>
  <p class="lead">Chaque activité a sa place dans le parcours. Choisissez la vôtre.</p>
</div></section>
<section class="section"><div class="wrap cols-3">
{''.join(f'<a class="card" href="opportunites-{s}.html" style="text-decoration:none;color:inherit"><figure class="photo wide">{pic(i, ALT[i], "(min-width: 1040px) 30vw, (min-width: 720px) 45vw, 100vw")}</figure><h3>{esc(n)}</h3><p>{esc(t)}</p><span class="label">Voir les activations →</span></a>' for s, n, i, t, *_ in SECTORS)}
</div></section>
{cta_band('Un autre secteur ?', 'Nous construisons aussi des offres sur mesure.', ('contact.html#sur-mesure', 'Proposer un projet'), ('devenir-partenaire.html', 'Pourquoi nous rejoindre'))}""")

# ---------------------------------------------------------------- dossier sponsoring
pages["dossier-sponsoring.html"] = ("Dossier sponsoring — Tidiane Diop",
 "Le dossier sponsoring de Tidiane Diop : présentation, vision, parcours, palmarès, audience, calendrier, niveaux de partenariat et contact.",
 f"""<section class="page-head"><div class="wrap stack">
  <p class="chapter"><b>Dossier sponsoring</b> Saison 2026–2027 · données au {fr_date(TODAY)}</p><h1>Tidiane Diop × votre marque</h1>
  <p class="lead">Tout ce qu’une entreprise doit savoir avant un premier échange.</p>
  <div class="actions"><a class="btn btn-primary" href="assets/dossier-sponsoring-tidiane-diop.pdf" download>Télécharger le PDF</a><a class="btn btn-line" href="contact.html">Contacter le management</a></div>
</div></section>
<section class="section"><div class="wrap g12">
  <div class="c-1-7 stack"><p class="label">Présentation</p><h2>{esc(P['name'])}</h2><div class="body"><p>Boxeur amateur, catégorie 60 kg, basé au Havre. Parti de Dakar, accueilli au Havre par son cousin Saliou, il construit son parcours avec une méthode : PROCESS.</p></div>
  <p class="label">Vision sportive</p><div class="body"><p>Viser les Jeux de Los Angeles 2028, étape par étape : régional, national, international, puis le parcours de qualification applicable. Un objectif, pas une qualification acquise.</p></div></div>
  <figure class="c-8-13 photo bw">{pic('portrait_nb', ALT['portrait_nb'], '(min-width: 900px) 38vw, 100vw')}</figure>
</div></section>
<section class="section alt"><div class="wrap stack-lg">
  <div class="cols-2">
    <div class="stack-sm"><p class="label">Palmarès vérifié</p><h3>Vice-champion de Normandie · 60 kg · 2025</h3><p class="muted">Justificatif officiel disponible sur demande.</p></div>
    <div class="stack-sm"><p class="label">Calendrier prévisionnel</p><h3>Gala du 19 décembre 2026</h3><p class="muted">Puis la Coupe de Normandie en février 2027 (date à confirmer). Championnats et Coupe de France 2027 : participation non confirmée.</p></div>
  </div>
  <div class="stack"><p class="label">Audience et statistiques réelles</p>{stats_html()}</div>
</div></section>
<section class="section"><div class="wrap stack-lg">
  <div class="stack"><p class="label">Niveaux de partenariat</p><h2>Trois façons de s’engager</h2><p class="muted">Montants et contreparties définis ensemble, par écrit.</p></div>
  <div class="tiers">{tiers_html}</div>
  <div class="cols-2">
    <div class="stack-sm"><p class="label">Exemples de livrables</p><p>Vidéos dédiées, stories, logo sur la tenue d’entraînement, rencontres avec vos équipes, bilan des actions avec preuves.</p></div>
    <div class="stack-sm"><p class="label">Partenaires actuels</p><p>Brothers Kitchen, partenaire officiel nutrition (partenariat signé). Planète Fitness Le Havre, partenaire préparation physique.</p></div>
  </div>
</div></section>
<section class="section alt"><div class="wrap stack">
  <p class="label">Contact management · {mgmt_name()}</p><h2>{esc(M['contact'])}</h2>
  <div class="copy-row"><code>{esc(M['phone'])}</code><button class="btn btn-line btn-sm" type="button" data-copy="{esc(M['phone'])}">Copier le numéro</button></div>
  <div class="copy-row"><code>{esc(M['email'])}</code><button class="btn btn-line btn-sm" type="button" data-copy="{esc(M['email'])}">Copier l’email</button></div>
</div></section>""")

# ---------------------------------------------------------------- contact
pages["contact.html"] = ("Contact — Tidiane Diop",
 "Contacter le management de Tidiane Diop pour un partenariat, une demande média ou un événement.",
 f"""<section class="page-head"><div class="wrap stack">
  {chapter('06', 'Contact')}<h1>Parlons partenariat</h1>
  <p class="lead">Quelques informations suffisent pour que le management vous propose un format adapté.</p>
</div></section>
<section class="section"><div class="wrap g12">
  <form id="contact-form" class="form c-1-7" novalidate>
    <div class="cols-2">
      <div class="field"><label for="f-entreprise">Entreprise <span class="req">*</span></label><input id="f-entreprise" name="entreprise" required autocomplete="organization"></div>
      <div class="field"><label for="f-secteur">Secteur <span class="req">*</span></label><select id="f-secteur" name="secteur" required><option value="">Choisir</option><option>Nutrition & restauration</option><option>Fitness & performance</option><option>Équipement sportif</option><option>Transport & mobilité</option><option>Santé & récupération</option><option>Entreprise ou institution</option><option>Média</option><option>Autre</option></select></div>
      <div class="field"><label for="f-nom">Nom <span class="req">*</span></label><input id="f-nom" name="nom" required autocomplete="name"></div>
      <div class="field"><label for="f-fonction">Fonction</label><input id="f-fonction" name="fonction" autocomplete="organization-title"></div>
    </div>
    <div class="field"><label for="f-email">Email professionnel <span class="req">*</span></label><input id="f-email" name="email" type="email" required autocomplete="email"></div>
    <div class="cols-2">
      <div class="field"><label for="f-type">Type de partenariat <span class="req">*</span></label><select id="f-type" name="type" required><option value="">Choisir</option><option value="officiel">Partenaire officiel</option><option value="performance">Partenaire performance</option><option value="principal">Partenaire principal</option><option value="sur-mesure">Offre sur mesure</option><option value="nutrition">Nutrition & restauration</option><option value="fitness">Fitness & performance</option><option value="equipement">Équipement sportif</option><option value="transport">Transport & mobilité</option><option value="sante">Santé & récupération</option><option value="entreprises">Entreprises & institutions</option><option value="media">Demande média</option></select></div>
      <div class="field"><label for="f-budget">Budget envisagé <span class="hint">(facultatif)</span></label><select id="f-budget" name="budget"><option value="">Je ne sais pas encore</option><option>Moins de 500 €</option><option>500 à 1 500 €</option><option>1 500 à 5 000 €</option><option>Plus de 5 000 €</option><option>Apport en nature</option></select></div>
    </div>
    <div class="field"><label for="f-message">Message <span class="req">*</span></label><textarea id="f-message" name="message" required placeholder="Votre activité, ce que vous souhaitez accomplir, vos délais."></textarea></div>
    <div class="hp" aria-hidden="true"><label for="f-website">Ne pas remplir</label><input id="f-website" name="website" tabindex="-1" autocomplete="off"></div>
    <label class="check" for="f-consent"><input id="f-consent" name="consent" type="checkbox" required><span id="consent-text">J’accepte que mes données soient utilisées par le management de Tidiane Diop pour répondre à ma demande et me recontacter au sujet d’un partenariat. Elles sont conservées 3 ans au plus et ne sont jamais revendues. Détails dans les <a href="mentions-legales.html#donnees">mentions légales</a>.</span></label>
    <div><button class="btn btn-primary" type="submit">Envoyer la demande</button></div>
    <p id="form-status" class="notice" tabindex="-1" hidden role="status"></p>
  </form>
  <aside class="c-8-13 stack">
    <div class="card"><p class="label">Management · {mgmt_name()}</p><h3>{esc(M['contact'])}</h3>
      <div class="copy-row"><code>{esc(M['phone'])}</code><button class="btn btn-line btn-sm" type="button" data-copy="{esc(M['phone'])}">Copier</button></div>
      <div class="copy-row"><code>{esc(M['email'])}</code><button class="btn btn-line btn-sm" type="button" data-copy="{esc(M['email'])}">Copier</button></div>
      <p><a href="mailto:{esc(M['email'])}">Écrire un email</a></p><p class="muted">Réponse sous 72 heures ouvrées.</p></div>
    <div class="card"><p class="label">Réseaux</p><p><a href="{INSTAGRAM}" target="_blank" rel="noopener">Instagram @{P['handle']}</a><br><a href="{TIKTOK}" target="_blank" rel="noopener">TikTok @{P['handle']}</a></p></div>
  </aside>
</div></section>""")

# ---------------------------------------------------------------- mentions légales
pages["mentions-legales.html"] = ("Mentions légales — Tidiane Diop",
 "Mentions légales, données personnelles et cookies du site de Tidiane Diop.",
 f"""<section class="page-head"><div class="wrap stack"><p class="label">Informations légales</p><h1>Mentions légales</h1></div></section>
<section class="section"><div class="wrap body">
  <h2 style="font-size:2rem">Éditeur du site</h2>
  <p>{todo('Nom ou raison sociale, forme juridique, SIREN, adresse')}<br>Management : {esc(M['name'])}<br>Directeur de la publication : {todo('nom')}<br>Contact : {esc(M['contact'])}, {esc(M['phone'])}, {esc(M['email'])}</p>
  <h2 style="font-size:2rem">Hébergement</h2>
  <p>GitHub Pages, GitHub Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.</p>
  <h2 style="font-size:2rem">Propriété intellectuelle</h2>
  <p>Les textes, photos et vidéos de ce site sont protégés. Les photographies restent la propriété de leurs auteurs ({todo('crédits à compléter')}). Les logos des partenaires sont reproduits avec leur accord. Toute reproduction nécessite une autorisation écrite.</p>
  <h2 style="font-size:2rem" id="donnees">Données personnelles</h2>
  <p><b>Responsable du traitement :</b> {todo('éditeur du site')}.</p>
  <p><b>Données collectées :</b> celles saisies dans le formulaire de contact (entreprise, secteur, nom, fonction, email, type de partenariat, budget facultatif, message) et, si vous vous inscrivez aux nouvelles du parcours, votre email.</p>
  <p><b>Finalités et base légale :</b> répondre à votre demande, gérer la relation avec les prospects et partenaires, envoyer les nouvelles du parcours, sur la base de votre consentement.</p>
  <p><b>Destinataires :</b> le management de Tidiane Diop et son outil de gestion de la relation client ({todo('nom du CRM et localisation des données')}). Aucune revente.</p>
  <p><b>Durée de conservation :</b> 3 ans au plus après le dernier contact ; jusqu’à désinscription pour les nouvelles du parcours.</p>
  <p><b>Vos droits :</b> accès, rectification, effacement, opposition, limitation et portabilité, en écrivant à {esc(M['email'])}. Vous pouvez saisir la CNIL (cnil.fr).</p>
  <h2 style="font-size:2rem">Cookies</h2>
  <p>Ce site ne dépose aucun cookie publicitaire ni de mesure d’audience. Les polices sont hébergées sur le site lui-même. La carte « The Journey » mémorise dans votre navigateur (stockage local) les épisodes que vous avez ouverts, pour vous proposer de reprendre la lecture : ces informations restent sur votre appareil, ne sont transmises à personne et s’effacent avec le bouton « Recommencer » ou les données de votre navigateur. Si un outil de mesure est ajouté, un bandeau de consentement sera mis en place avant tout dépôt si la réglementation l’exige.</p>
</div></section>""")

# ---------------------------------------------------------------- écriture
def build(target, index_bare=False):
    os.makedirs(target, exist_ok=True)
    for slug, spec in pages.items():
        title, desc, body = spec[0], spec[1], spec[2]
        ld = spec[3] if len(spec) > 3 else None
        data = spec[4] if len(spec) > 4 else False
        bare = index_bare and slug == "index.html"
        doc = page(slug, title, desc, body, jsonld=ld, full_doc=not bare, data=data)
        open(os.path.join(target, slug), "w", encoding="utf-8").write(doc)
    urls = "".join(f"<url><loc>{SITE_URL}/{'' if s == 'index.html' else s}</loc><lastmod>{TODAY}</lastmod></url>" for s in pages)
    open(os.path.join(target, "sitemap.xml"), "w").write(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n')
    open(os.path.join(target, "robots.txt"), "w").write(f"User-agent: *\nAllow: /\nSitemap: {SITE_URL}/sitemap.xml\n")


if __name__ == "__main__":
    build(DIST)
    if len(sys.argv) > 1:
        build(sys.argv[1], index_bare=True)
    print("ok", len(pages), "pages")
