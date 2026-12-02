# V2 « The Journey » — liste des modifications

Branche : `feat/road-to-la28-v2`. Rien n'est déployé : la production (`main`) reste inchangée tant que la branche n'est pas fusionnée.

## Nouveau

- `data/site.json` : source de données publique (profil, management, statistiques, partenaires, types et états d'étapes, 13 événements, 7 épisodes).
- `journal.html` : journal de bord, 7 épisodes numérotés et datés, partage, navigation, lien vers la carte.
- Carte narrative interactive sur `road-to-la28.html`, avec :
  - un tracé SVG ;
  - un panneau éditorial ;
  - des filtres par année et par type ;
  - cinq états d'étape ;
  - des liens directs (`road-to-la28.html#gala-19-decembre`) ;
  - une timeline verticale et un panneau en feuille sur mobile.
- Accueil refait :
  - hero, headline et prochaine échéance avec compte à rebours ;
  - aperçu du parcours et dernier épisode ;
  - présentation, partenaires, audience vérifiée et opportunités ;
  - inscription aux nouvelles et pied de page éditorial.
- Section « Pourquoi rejoindre l'aventure ? » et trois niveaux : officiel, performance, principal.
- Mention « Management · Marine Ford — Talent Hunter », avec un lien configurable sans URL fictive.
- Formulaire d'inscription aux nouvelles du parcours, qui indique clairement qu'il n'est pas encore relié à un service.
- Images AVIF en plus du WebP (balise `<picture>`), nouvelle photo de la séance avec Coach du peuple.
- `tests/test_site.py` (tests statiques) et `tests/e2e.py` (tests navigateur et captures).
- Documentation : `docs/AUDIT.md`, `docs/DESIGN-SYSTEM.md`, `docs/DEPLOIEMENT.md`, ce fichier, `docs/captures/`.

## Modifié

- `build.py` lit désormais `data/site.json`, génère 17 pages et embarque les données publiques pour la carte.
- `assets/site.css` est réécrit en design system V2. Les polices et l'identité sont conservées.
- `assets/site.js` est réécrit : carte narrative, filtres, panneau, partage, newsletter, et lecture des données embarquées ou d'un endpoint.
- `assets/config.js` reçoit trois nouveaux réglages : `newsletterEndpoint`, `dataEndpoint` et `contactEmail`.
- Statistiques mises à jour au 2 décembre 2026 : 445 abonnés Instagram et 51,9 k vues cumulées (période à préciser). Les 35 k vues ont été supprimées partout, PDF compris.
- Partenaires : Brothers Kitchen apparaît en « partenariat signé ». Planète Fitness apparaît en « Partenaire », sans contrepartie chiffrée.
- Calendrier :
  - les tours du championnat régional de novembre 2026, passés, sont retirés ;
  - ajoutés : le gala du 19 décembre 2026 et la Coupe de Normandie (février 2027, date à confirmer) ;
  - Championnats et Coupe de France 2027 : « participation non confirmée ».
- Sponsoring : les prix publics (300 €, 1 200 €, 2 000 €, à partir de 5 000 €) sont retirés, conformément au brief V2. Les montants se définissent avec l'entreprise.
- Dossier sponsoring, page et PDF, régénéré avec les nouvelles données.
- Mentions légales : hébergeur renseigné (GitHub Pages), données de la newsletter ajoutées.
- Sitemap avec `lastmod`, Open Graph avec dimensions d'image, 17 URL.

## Informations manquantes à fournir avant la mise en production

| Information | Où elle apparaît |
| --- | --- |
| Lieu du gala du 19 décembre 2026 | Accueil, carte, calendrier |
| Date et lieu exacts de la Coupe de Normandie 2027 | Carte, calendrier, dossier |
| Plateforme et période des 51,9 k vues cumulées (Instagram seul ou toutes plateformes) | Accueil, sponsoring, dossier |
| Statistiques TikTok à jour (les chiffres affichés datent d'octobre 2026) | Accueil, sponsoring, dossier |
| Statut et contreparties du partenariat Planète Fitness (signé ou non ?) | Partenaires, accueil |
| Date de signature du partenariat Brothers Kitchen (les photos datent du 6 novembre 2026) | Épisode 07 |
| Année des publications « PROCESS » (12 mars) et « I'M HIM » (2 septembre) : déduite (2026) car Instagram n'affiche pas l'année en cours | Épisodes 03 et 05 |
| Justificatif officiel du titre de vice-champion de Normandie 2025 | Palmarès |
| Histoire de Tidiane racontée par lui | L'athlète |
| Éditeur du site, directeur de la publication, crédits photo | Mentions légales, Media |
| Adresse du site de l'agence Marine Ford (facultatif) | Pied de page, contact |
| Adresses de réception du CRM MFM et de la newsletter | `assets/config.js` |
| Liens vers des vidéos précises (aujourd'hui, liens vers les profils) | Épisodes, carte |
