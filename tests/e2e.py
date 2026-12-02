#!/usr/bin/env python3
"""Tests de navigateur (Playwright + Chromium) et captures d'écran.
Prérequis : pip install playwright && playwright install chromium
Lancer depuis la racine : python3 -m http.server 8770 &  puis  python3 tests/e2e.py
Écrit les captures dans docs/captures/."""
import asyncio
import os
import sys

from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://localhost:8770/")
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs", "captures")
PAGES = ["index", "athlete", "road-to-la28", "journal", "media", "partenaires", "devenir-partenaire",
         "opportunites", "opportunites-fitness", "dossier-sponsoring", "contact", "mentions-legales"]
FAILS = []


def check(cond, msg):
    if not cond:
        FAILS.append(msg)


async def scroll_all(pg):
    h = await pg.evaluate("document.body.scrollHeight")
    for y in range(0, h, 700):
        await pg.evaluate(f"window.scrollTo(0,{y})")
        await pg.wait_for_timeout(30)
    await pg.evaluate("window.scrollTo(0,0)")
    await pg.wait_for_timeout(300)


async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        errors = []
        d = await b.new_page(viewport={"width": 1440, "height": 900})
        m = await b.new_page(viewport={"width": 390, "height": 844})
        for pg in (d, m):
            pg.on("pageerror", lambda e: errors.append(str(e)))
        # Débordement horizontal et captures
        for name in PAGES:
            for pg, tag in ((d, "desktop"), (m, "mobile")):
                await pg.goto(BASE + name + ".html", wait_until="networkidle")
                sw = await pg.evaluate("document.documentElement.scrollWidth")
                vw = await pg.evaluate("window.innerWidth")
                check(sw <= vw, f"{name} ({tag}) : défilement horizontal ({sw}px > {vw}px)")
        for name in ("index", "road-to-la28", "journal", "devenir-partenaire", "partenaires"):
            for pg, tag in ((d, "desktop"), (m, "mobile")):
                await pg.goto(BASE + name + ".html", wait_until="networkidle")
                await scroll_all(pg)
                await pg.screenshot(path=os.path.join(OUT, f"{name}-{tag}.jpg"), full_page=True, type="jpeg", quality=68)
        # Carte de l'expédition (desktop)
        await d.goto(BASE + "road-to-la28.html", wait_until="networkidle")
        check(await d.inner_text("#panel-title") != "", "carte : fiche vide au chargement")
        n_nodes = await d.eval_on_selector_all(".node", "n => n.length")
        check(n_nodes == 14, f"carte : {n_nodes} points au lieu de 14 (chaque épisode doit être sélectionnable)")
        sizes = await d.eval_on_selector_all(".node .glyph", "n => [...new Set(n.map(e => Math.round(e.getBoundingClientRect().width)))].length")
        check(sizes >= 4, "carte : les marqueurs doivent avoir des tailles différentes")
        check(await d.eval_on_selector_all(".world-head", "n => n.length") == 7, "carte : chapitres absents")
        await d.click('.node[data-id="process"]')
        check("PROCESS" in (await d.inner_text("#panel-title")).upper(), "carte : le clic sur un petit épisode n'ouvre pas sa fiche")
        check(d.url.endswith("#process"), "carte : l'URL de l'épisode n'est pas mise à jour")
        txt = await d.inner_text("#panel-content")
        check("aucun mot ne lui est prêté" in txt, "fiche : état vide du message de Tidiane absent")
        await d.click('#panel-content [data-go]:not([disabled]) >> nth=1')
        check("AU SAC" in (await d.inner_text("#panel-title")).upper(), "fiche : épisode suivant inopérant")
        check(await d.get_attribute('.node[data-id="au-sac"]', "aria-current") == "true", "fiche et carte désynchronisées")
        check("Pas de vidéo" in await d.inner_text("#panel-content"), "fiche : état vide vidéo absent")
        await d.keyboard.press("ArrowLeft")
        check("PROCESS" in (await d.inner_text("#panel-title")).upper(), "fiche : flèche gauche inopérante")
        await d.click('.node[data-id="vice-champion-normandie"]')
        check("Vice-champion de Normandie · 60 kg" in await d.inner_text("#panel-content"), "fiche : résultat vérifié absent")
        await d.goto(BASE + "road-to-la28.html#la28")
        await d.wait_for_timeout(500)
        check("LOS ANGELES" in (await d.inner_text("#panel-title")).upper(), "carte : lien direct vers un épisode inopérant")
        check("Rien n’est acquis" in await d.inner_text("#panel-content"), "fiche LA28 : objectif présenté comme acquis")
        await d.click("#panel-full")
        check(await d.evaluate("document.getElementById('panel').classList.contains('full')"), "fiche : plein écran inopérant")
        await d.screenshot(path=os.path.join(OUT, "road-to-la28-desktop-plein-ecran.jpg"), type="jpeg", quality=72)
        await d.keyboard.press("Escape")
        # Save Game : proposer de reprendre là où le visiteur s'était arrêté
        await d.goto(BASE + "road-to-la28.html", wait_until="networkidle")
        check(await d.is_visible("#save-continue"), "save game : bouton « Continue the journey » absent")
        await d.click("#save-continue")
        check("LOS ANGELES" in (await d.inner_text("#panel-title")).upper(), "save game : reprise inopérante")
        # Clavier
        await d.focus('.node[data-id="im-him"]')
        await d.keyboard.press("Enter")
        check("I'M HIM" in (await d.inner_text("#panel-title")).upper(), "carte : épisode non activable au clavier")
        # Mobile : carte verticale tactile + fiche plein écran
        mc = await b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        m2 = await mc.new_page()
        m2.on("pageerror", lambda e: errors.append(str(e)))
        await m2.goto(BASE + "road-to-la28.html", wait_until="networkidle")
        check(await m2.is_visible("#map"), "mobile : la carte verticale doit être visible")
        await m2.tap('.node[data-id="gala-19-decembre"]')
        await m2.wait_for_timeout(500)
        check(await m2.evaluate("document.getElementById('panel').classList.contains('open')"), "mobile : la fiche ne s'ouvre pas")
        await m2.screenshot(path=os.path.join(OUT, "road-to-la28-mobile-fiche.jpg"), type="jpeg", quality=75)
        await m2.evaluate("""() => { const p = document.getElementById('panel');
          const t = (x) => new Touch({identifier: 1, target: p, clientX: x, clientY: 400});
          p.dispatchEvent(new TouchEvent('touchstart', {touches: [t(320)], changedTouches: [t(320)], bubbles: true}));
          p.dispatchEvent(new TouchEvent('touchend', {touches: [], changedTouches: [t(120)], bubbles: true})); }""")
        check("CHAMPIONNATS" in (await m2.inner_text("#panel-title")).upper(), "mobile : le glissement ne change pas d'épisode")
        await m2.click("#panel-close")
        await m2.wait_for_timeout(450)
        check(not await m2.evaluate("document.getElementById('panel').classList.contains('open')"), "mobile : « Retour à la carte » ne ferme pas la fiche")
        await mc.close()
        # Formulaires non configurés : message explicite, aucun envoi
        await m.goto(BASE + "contact.html#principal", wait_until="networkidle")
        check(await m.eval_on_selector("#f-type", "e => e.value") == "principal", "contact : niveau non présélectionné depuis l'ancre")
        await m.goto(BASE + "index.html", wait_until="networkidle")
        await m.wait_for_timeout(2100)
        await m.fill("#nl-email", "test@example.com")
        await m.check("#nl-consent")
        await m.click("#newsletter-form [type=submit]")
        msg = await m.inner_text("#nl-status")
        check("pas encore ouvertes" in msg, "newsletter : l'absence de service n'est pas signalée")
        # Mouvement réduit
        ctx = await b.new_context(reduced_motion="reduce")
        rp = await ctx.new_page()
        await rp.goto(BASE + "index.html", wait_until="networkidle")
        check(await rp.eval_on_selector(".hero h1", "e => getComputedStyle(e).animationName") == "none", "prefers-reduced-motion non respecté")
        check(not errors, "erreurs JavaScript : " + "; ".join(errors))
        await b.close()
    if FAILS:
        print(f"{len(FAILS)} échec(s) :")
        for f in FAILS:
            print(" -", f)
        sys.exit(1)
    print("OK · tests navigateur réussis, captures dans docs/captures/")


asyncio.run(main())
