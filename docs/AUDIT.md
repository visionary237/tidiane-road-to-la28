# Audit initial et plan de refonte — V2 « The Journey »

Audit réalisé le 2 décembre 2026 sur la branche `main` (commit `bfbffd4`).

## 1. Ce que contient le dépôt

| Élément | Constat |
| --- | --- |
| `build.py` | **Source de génération de toutes les pages.** Relancé tel quel, il reproduit à l'octet près les 16 pages en ligne. Toute modification passe donc par lui, pas par les fichiers HTML. |
| Pages | 16 pages statiques : accueil, l'athlète, Road to LA28, media, partenaires, devenir partenaire, 7 pages opportunités, dossier sponsoring, contact, mentions légales. |
| `assets/site.css` | Une feuille de 300 lignes environ, univers sombre et violet, polices auto-hébergées (Archivo variable, Public Sans, JetBrains Mono). |
| `assets/site.js` | Menu mobile, compte à rebours LA28, visionneuse, copie, formulaire de contact avec champ piège et délai anti-spam. |
| `assets/config.js` | Adresse du CRM vide : le formulaire l'annonce et n'envoie rien. |
| `assets/img/` | 18 photos réelles en WebP (800 et 1600 px), 4 vignettes, logo Planète Fitness, image Open Graph. |
| `sitemap.xml`, `robots.txt` | Présents, domaine GitHub Pages. |
| Historique | 10 commits, dont plusieurs suppressions et ré-envois du dossier `assets` le 10 novembre 2026, faits depuis l'interface web de GitHub. |

## 2. Points forts conservés

- Les photos réelles de Tidiane et de Brothers Kitchen, déjà optimisées.
- Les contenus vérifiés : vice-champion de Normandie 2025 en 60 kg, clubs, équipe, contact du management.
- Les pages commerciales utiles : sept pages opportunités, dossier sponsoring, formulaire qualifiant.
- L'architecture statique compatible GitHub Pages, sans dépendance ni étape de compilation côté serveur.
- Les polices hébergées sur le site, sans cookie.

## 3. Limites relevées

| Limite | Conséquence |
| --- | --- |
| Les faits (statistiques, partenaires, calendrier) sont écrits en dur dans `build.py` | Chaque mise à jour oblige à modifier du code Python. |
| Données obsolètes : 35 k vues Instagram, Planète Fitness « échanges en cours », calendrier régional de novembre déjà passé | Le site affichait des informations dépassées. |
| La page Road to LA28 est une liste statique | Le parcours ne se « suit » pas : pas de chronologie, pas d'états, pas de navigation entre étapes. |
| Pas de journal de bord | Rien à partager après chaque étape, peu de raisons de revenir. |
| Prix publics (300 € à 5 000 €) | Le brief V2 demande de ne pas afficher de prix non validés. |
| Images en WebP seulement, sans AVIF | Poids des pages perfectible. |
| Pas de tests automatiques | Liens cassés et données obsolètes non détectés. |
| Envois depuis l'interface web | Risque de perte d'arborescence, déjà constaté pour le dossier `assets`. |

## 4. Plan de refonte appliqué

1. **Données centralisées** : `data/site.json` regroupe profil, management, statistiques, partenaires, types et états d'étapes, événements et épisodes. `build.py` le lit ; le JavaScript le lit aussi, embarqué dans les pages, et peut le remplacer par un futur endpoint public de Marine Ford OS (`dataEndpoint` dans `config.js`).
2. **Design system V2** : même identité (noir, blanc cassé, violet), poussée vers l'éditorial. Titres monumentaux, chapitres numérotés, dates en mono, grilles asymétriques.
3. **Accueil** : les 13 blocs demandés, avec la headline « Le rêve est à Los Angeles. Le travail commence ici. »
4. **Carte narrative** : chemin SVG continu, étapes cliquables, panneau éditorial, filtres par année et par type, cinq états visuels, timeline verticale et panneau en feuille sur mobile, liens directs vers chaque étape.
5. **Journal de bord** : 7 épisodes numérotés, datés et sourcés, avec navigation, partage et lien vers la carte.
6. **Sponsoring** : section « Pourquoi rejoindre l'aventure ? », trois niveaux sans prix, audience réelle datée, formulaire qualifiant conservé.
7. **Marine Ford — Talent Hunter** : mention discrète, lien vers le futur site configurable dans `data/site.json` (vide = pas de lien).
8. **Qualité** : AVIF + WebP, dimensions explicites, chargement différé, Open Graph et sitemap complétés, tests statiques et navigateur.

Choix technique : **pas de migration vers React, Vite ou Next.js.** Le site reste statique, déployé tel quel sur GitHub Pages, et les besoins (carte, filtres, panneau) tiennent en environ 400 lignes de JavaScript sans dépendance. Une migration n'apporterait pas de bénéfice concret aujourd'hui.
