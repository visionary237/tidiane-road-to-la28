#!/usr/bin/env python3
"""Régénère assets/dossier-sponsoring-tidiane-diop.pdf depuis dossier-sponsoring.html.
Prérequis : serveur local sur le port 8770 (python3 -m http.server 8770) et Playwright + Chromium."""
import os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page()
    pg.goto(os.environ.get("BASE_URL", "http://localhost:8770/") + "dossier-sponsoring.html", wait_until="networkidle")
    pg.emulate_media(media="print")
    pg.pdf(path=os.path.join(ROOT, "assets", "dossier-sponsoring-tidiane-diop.pdf"), format="A4", print_background=True,
           margin={"top": "12mm", "bottom": "12mm", "left": "12mm", "right": "12mm"})
    b.close()
print("PDF régénéré")
