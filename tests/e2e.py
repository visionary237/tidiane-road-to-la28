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
        # Carte narrative (desktop)
        await d.goto(BASE + "road-to-la28.html", wait_until="networkidle")
        check(await d.inner_text("#panel-title") != "", "carte : panneau vide au chargement")
        await d.click('.node[data-id="brothers-kitchen"]')
        check("BROTHERS" in (await d.inner_text("#panel-title")).upper(), "carte : le clic sur une étape n'ouvre pas son panneau")
        await d.click('[data-filter-year="2027"]')
        dim = await d.eval_on_selector_all(".node.is-dim", "n => n.length")
        check(dim > 0, "carte : le filtre par année ne masque rien")
        await d.click('[data-filter-year="all"]')
        await d.goto(BASE + "road-to-la28.html#la28")
        await d.wait_for_timeout(300)
        check("LOS ANGELES" in (await d.inner_text("#panel-title")).upper(), "carte : lien direct vers une étape inopérant")
        # Clavier : les étapes sont des boutons focusables
        await d.focus('.node[data-id="process"]')
        await d.keyboard.press("Enter")
        check("PROCESS" in (await d.inner_text("#panel-title")).upper(), "carte : étape non activable au clavier")
        # Mobile : timeline verticale + feuille
        await m.goto(BASE + "road-to-la28.html", wait_until="networkidle")
        check(not await m.is_visible("#map") and await m.is_visible("#timeline"), "mobile : la timeline verticale doit remplacer la carte")
        await m.click('.tl-btn[data-open="gala-19-decembre"]')
        await m.wait_for_timeout(450)
        check(await m.evaluate("document.getElementById('panel').classList.contains('open')"), "mobile : le panneau ne s'ouvre pas")
        await m.screenshot(path=os.path.join(OUT, "road-to-la28-mobile-panneau.jpg"), type="jpeg", quality=75)
        await m.keyboard.press("Escape")
        await m.wait_for_timeout(450)
        check(not await m.evaluate("document.getElementById('panel').classList.contains('open')"), "mobile : Échap ne ferme pas le panneau")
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
