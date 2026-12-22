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
        b = await p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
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
        # Le voyage (desktop, WebGL logiciel)
        g = await b.new_context(viewport={"width": 1440, "height": 900})
        v = await g.new_page()
        v.on("pageerror", lambda e: errors.append(str(e)))
        await v.goto(BASE + "road-to-la28.html", wait_until="networkidle")
        await v.wait_for_timeout(2500)
        check(await v.is_visible("#v-start"), "voyage : l'intro et « Commencer le voyage » sont absents")
        check("has-3d" in (await v.get_attribute("#voyage", "class") or ""), "voyage : le monde 3D n'a pas démarré")
        await v.click("#v-start")
        await v.wait_for_timeout(700)
        check("CAP AU NORD" in (await v.inner_text("#v-card .c-title")).upper(), "voyage : la première étape ne s'ouvre pas")
        check("TIDIANE" in (await v.inner_text("#v-card .c-quote")).upper(), "voyage : la page de journal de Tidiane est absente")
        await v.click("#v-card .c-next")
        check(v.url.endswith("#nouveau-cap"), "voyage : l'URL de l'étape n'est pas mise à jour")
        await v.keyboard.press("ArrowRight")
        check("VICE-CHAMPION" in (await v.inner_text("#v-card .c-title")).upper(), "voyage : flèche droite inopérante")
        check("Vice-champion de Normandie · 60 kg" in await v.inner_text("#v-card"), "voyage : résultat officiel absent")
        await v.click('.r-dot[data-i="14"]')
        await v.wait_for_timeout(400)
        check("rien n'est acquis" in (await v.inner_text("#v-card")).replace("’", "'").lower(), "voyage LA28 : l'objectif ne doit pas paraître acquis")
        check(await v.is_visible('#v-card a.c-next[href="devenir-partenaire.html"]'), "voyage : appel « Rejoindre ma conquête » absent à la dernière étape")
        await v.click("#v-card [data-more]")
        await v.wait_for_timeout(450)
        check(await v.is_visible("#v-drawer") and "ce qui s’est passé" in (await v.inner_text("#v-drawer")).lower(), "voyage : la fiche complète ne s'ouvre pas")
        await v.screenshot(path=os.path.join(OUT, "voyage-desktop-fiche.jpg"), type="jpeg", quality=72)
        await v.keyboard.press("Escape")
        try:
            await v.wait_for_selector("#v-drawer", state="hidden", timeout=3000)
        except Exception:
            pass
        check(await v.is_hidden("#v-drawer"), "voyage : Échap ne ferme pas la fiche")
        # clic sur une balise du monde 3D (projection de la balise « Tidiane est ici »)
        await v.click("#v-overview")
        await v.wait_for_timeout(3500)
        await v.screenshot(path=os.path.join(OUT, "voyage-desktop-vue-ensemble.jpg"), type="jpeg", quality=72)
        # liens de la liste vers une étape
        await v.click('a[data-step="brothers-kitchen"]')
        await v.wait_for_timeout(500)
        check("UN ALLIÉ À TABLE" in (await v.inner_text("#v-card .c-title")).upper(), "voyage : la liste n'ouvre pas l'étape")
        # reprise du voyage
        await v.goto(BASE + "road-to-la28.html", wait_until="networkidle")
        check("Reprendre" in await v.inner_text("#v-start"), "voyage : « Reprendre mon voyage » absent au retour")
        await v.goto(BASE + "road-to-la28.html#gala-19-decembre")
        await v.wait_for_timeout(2500)
        check("ELBEUF" in (await v.inner_text("#v-card .c-title")).upper() and await v.is_hidden("#v-intro"), "voyage : lien direct vers une étape inopérant")
        await v.screenshot(path=os.path.join(OUT, "voyage-desktop.jpg"), type="jpeg", quality=72)
        await g.close()
        # Mobile tactile
        mc = await b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        m2 = await mc.new_page()
        m2.on("pageerror", lambda e: errors.append(str(e)))
        await m2.goto(BASE + "road-to-la28.html", wait_until="networkidle")
        await m2.wait_for_timeout(2000)
        await m2.tap("#v-start")
        await m2.wait_for_timeout(600)
        await m2.evaluate("""() => { const p = document.getElementById('v-card');
          const t = (x) => new Touch({identifier: 1, target: p, clientX: x, clientY: 600});
          p.dispatchEvent(new TouchEvent('touchstart', {touches: [t(320)], changedTouches: [t(320)], bubbles: true}));
          p.dispatchEvent(new TouchEvent('touchend', {touches: [], changedTouches: [t(100)], bubbles: true})); }""")
        check("NOUVEAU CAP" in (await m2.inner_text("#v-card .c-title")).upper(), "mobile : le glissement ne change pas d'étape")
        await m2.wait_for_timeout(2500)
        await m2.screenshot(path=os.path.join(OUT, "voyage-mobile.jpg"), type="jpeg", quality=75)
        await m2.tap("#v-card [data-more]")
        await m2.wait_for_timeout(450)
        check(await m2.is_visible("#d-close"), "mobile : la fiche complète ne s'ouvre pas")
        await m2.tap("#d-close")
        await m2.wait_for_timeout(450)
        check(await m2.is_hidden("#v-drawer"), "mobile : « Retour au voyage » ne ferme pas la fiche")
        await mc.close()
        # Sans WebGL : l'expérience reste complète en 2D
        ng = await b.new_context(viewport={"width": 1280, "height": 800})
        await ng.add_init_script("HTMLCanvasElement.prototype.getContext = function () { return null; };")
        nw = await ng.new_page()
        nw.on("pageerror", lambda e: errors.append(str(e)))
        await nw.goto(BASE + "road-to-la28.html", wait_until="networkidle")
        await nw.click("#v-start")
        await nw.click("#v-card .c-next")
        check("NOUVEAU CAP" in (await nw.inner_text("#v-card .c-title")).upper(), "sans WebGL : la navigation par étapes ne fonctionne pas")
        await nw.screenshot(path=os.path.join(OUT, "voyage-sans-3d.jpg"), type="jpeg", quality=72)
        await ng.close()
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
