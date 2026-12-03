#!/usr/bin/env python3
"""Tests statiques du site (sans dépendance). Lancer depuis la racine : python3 tests/test_site.py

Vérifie : les données de data/site.json, la reproductibilité de build.py, les métadonnées SEO,
les textes alternatifs, les liens internes, le sitemap et l'absence de données obsolètes ou inventées."""
import json
import os
import re
import subprocess
import sys
import tempfile
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAILS = []


def check(cond, msg):
    if not cond:
        FAILS.append(msg)


# ---------------------------------------------------------------- données
data = json.load(open(os.path.join(ROOT, "data", "site.json"), encoding="utf-8"))
for key in ("meta", "profile", "management", "stats", "partners", "event_types", "statuses", "events"):
    check(key in data, f"data/site.json : clé manquante {key}")
ids = [e["id"] for e in data["events"]]
check(len(ids) == len(set(ids)), "événements : identifiants en double")
partner_ids = {p["id"] for p in data["partners"]}
episodes = []
for e in data["events"]:
    for k in ("id", "date", "date_label", "year", "type", "status", "title", "summary", "body", "photos", "videos", "partners", "source"):
        check(k in e, f"événement {e.get('id')} : champ manquant {k}")
    check(e["type"] in data["event_types"], f"événement {e['id']} : type inconnu {e['type']}")
    check(e["status"] in data["statuses"], f"événement {e['id']} : état inconnu {e['status']}")
    for ph in e["photos"]:
        for ext in ("800.webp", "1600.webp", "800.avif", "1600.avif"):
            check(os.path.exists(os.path.join(ROOT, "assets", "img", f"{ph}-{ext}")), f"image manquante : {ph}-{ext}")
    for pid in e["partners"]:
        check(pid in partner_ids, f"événement {e['id']} : partenaire inconnu {pid}")
    if e["status"] != "termine":
        check(not e.get("result"), f"événement {e['id']} : résultat publié pour une étape non terminée")
    if e.get("episode"):
        episodes.append(e["episode"])
        check(e["status"] == "termine", f"épisode {e['episode']} : seul un événement terminé peut faire l'objet d'un épisode")
check(sorted(episodes) == list(range(1, len(episodes) + 1)), "épisodes : numérotation non continue")
la28 = [e for e in data["events"] if e["id"] == "la28"]
check(la28 and la28[0]["status"] == "objectif", "LA28 doit rester « objectif non acquis »")

# ---------------------------------------------------------------- build reproductible
with tempfile.TemporaryDirectory() as tmp:
    out = subprocess.run([sys.executable, os.path.join(ROOT, "build.py"), tmp], capture_output=True, text=True)
    check(out.returncode == 0, "build.py échoue : " + out.stderr[-400:])
    for f in os.listdir(tmp):
        if f.endswith(".html") and f != "index.html":
            built = open(os.path.join(tmp, f), encoding="utf-8").read()
            committed = open(os.path.join(ROOT, f), encoding="utf-8").read() if os.path.exists(os.path.join(ROOT, f)) else ""
            check(built == committed, f"{f} n'est pas à jour : relancer python3 build.py")


# ---------------------------------------------------------------- pages
class Collect(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links, self.imgs, self.ids, self.title, self.meta = [], [], set(), False, {}
        self._in_title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        if tag == "a" and "href" in a:
            self.links.append(a["href"])
        if tag in ("img", "source", "script", "link"):
            for k in ("src", "href"):
                if k in a:
                    self.links.append(a[k])
            if "srcset" in a:
                self.links += [s.strip().split(" ")[0] for s in a["srcset"].split(",")]
        if tag == "img":
            self.imgs.append(a)
        if tag == "title":
            self._in_title = True
        if tag == "meta":
            self.meta[a.get("name") or a.get("property")] = a.get("content")

    def handle_data(self, d):
        if self._in_title and d.strip():
            self.title = True

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False


pages = sorted(f for f in os.listdir(ROOT) if f.endswith(".html"))
anchors = {}
parsed = {}
for f in pages:
    src = open(os.path.join(ROOT, f), encoding="utf-8").read()
    c = Collect()
    c.feed(src)
    parsed[f] = (c, src)
    anchors[f] = c.ids
for f, (c, src) in parsed.items():
    check(c.title, f"{f} : <title> manquant")
    for k in ("description", "og:title", "og:image", "og:description"):
        check(c.meta.get(k), f"{f} : méta {k} manquante")
    check('rel="canonical"' in src, f"{f} : lien canonique manquant")
    for img in c.imgs:
        check("alt" in img, f"{f} : image sans attribut alt ({img.get('src')})")
        if img.get("src"):  # la visionneuse de la galerie n'a pas de source au chargement
            check("width" in img and "height" in img, f"{f} : image sans dimensions ({img.get('src')})")
    for link in c.links:
        if re.match(r"^(https?:|mailto:|tel:|data:)", link) or link.startswith("#"):
            if link.startswith("#") and len(link) > 1 and link[1:] not in c.ids and f != "road-to-la28.html":
                FAILS.append(f"{f} : ancre interne introuvable {link}")
            continue
        path, _, frag = link.partition("#")
        check(os.path.exists(os.path.join(ROOT, path)), f"{f} : lien cassé {link}")
        if frag and path == "contact.html":  # l'ancre présélectionne le type de partenariat
            check(f'value="{frag}"' in parsed["contact.html"][1], f"{f} : type de partenariat inconnu {link}")
            continue
        if frag and path.endswith(".html") and path != "road-to-la28.html":
            check(frag in anchors.get(path, set()), f"{f} : ancre introuvable {link}")
        if frag and path == "road-to-la28.html":
            check(frag in ids, f"{f} : étape inconnue sur la carte {link}")
    # Données obsolètes, inventées ou interdites
    for bad, why in [("VOTRE-DOMAINE", "domaine provisoire"), ("35 k", "ancienne statistique Instagram"),
                     ("Échanges en cours", "ancien statut Planète Fitness"), ("300 €", "prix non validé"),
                     ("1 200 €", "prix non validé"), ("dès 5 000 €", "prix non validé"), ("taux d’engagement de", "taux d'engagement inventé"),
                     ("qualifié pour les Jeux", "qualification présentée comme acquise"), ("% de progression", "pourcentage de progression")]:
        check(bad not in src, f"{f} : {why} ({bad})")

sitemap = open(os.path.join(ROOT, "sitemap.xml"), encoding="utf-8").read()
for f in pages:
    loc = "" if f == "index.html" else f
    check(f"/{loc}</loc>" in sitemap, f"sitemap : {f} absent")
# Voyage : chapitres, journal de Tidiane, contact
worlds = {w["id"] for w in data.get("worlds", [])}
drafts = []
for e in data["events"]:
    check(e.get("world") in worlds, f"{e['id']} : chapitre inconnu")
    j = e.get("journal") or {}
    check(j.get("author") == "tidiane" and j.get("text"), f"{e['id']} : page de journal absente")
    check(j.get("status") in ("a-valider", "valide"), f"{e['id']} : statut de journal inconnu")
    if j.get("status") == "a-valider":
        drafts.append(e["id"])
    check(e["status"] in ("termine", "en-cours") or not e.get("result"), f"{e['id']} : résultat sur une étape non disputée")
    check(not e.get("cover") or os.path.exists(os.path.join(ROOT, "assets", "img", e["cover"] + "-800.webp")), f"{e['id']} : visuel introuvable")
check(data["management"]["phone"] == "07 64 46 94 42", "management : numéro de téléphone")
for f, (_, src) in parsed.items():
    check("06 16 62 84 86" not in src, f"{f} : ancien numéro de téléphone")
check(os.path.exists(os.path.join(ROOT, "assets", "mfos-adapter.js")), "adaptateur Marine Ford OS absent")
check("apiKey" not in open(os.path.join(ROOT, "assets", "config.js")).read(), "config.js : un secret ne doit pas être publié")

if FAILS:
    print(f"{len(FAILS)} échec(s) :")
    for m in FAILS:
        print(" -", m)
    sys.exit(1)
if drafts:
    print(f"Rappel : {len(drafts)} page(s) de journal rédigée(s) par le management, à faire valider par Tidiane avant la mise en ligne")
print(f"OK · {len(pages)} pages, {len(ids)} étapes, {len(episodes)} épisodes vérifiés")
