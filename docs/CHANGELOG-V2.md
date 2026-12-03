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

## V2.1 — The Journey, carte de l’expédition (2 décembre 2026)

- **Carte narrative** refondue en carte d’expédition : 7 chapitres chronologiques (World 00 The Origins → 05 The Final Conquest, puis The World Beyond dans la brume), îles et courbes de niveau dessinées, rose des vents Marine Ford, coordonnées réelles (Dakar, Le Havre, Los Angeles).
- **14 points sélectionnables**, y compris les épisodes du quotidien. Six marqueurs de tailles différentes : Log, Checkpoint, Territory (avec l’avatar « Tidiane est ici »), Boss Battle, Victory (laurier), Treasure (LA28).
- **Ligne narrative animée au scroll** (tracé complet d’emblée si « réduire les animations » est activé).
- **Fiche épisode** synchronisée avec la carte : date, chapitre, titre, galerie, lecteur ou liens vidéo, mot de Tidiane, récit, résultat vérifié, Allies, source, partage, épisode précédent/suivant (boutons, flèches du clavier, glissement sur mobile), plein écran pour les grands rendez-vous.
- **États vides utiles** : message de Tidiane non publié, vidéo absente, photos à venir. Aucun message, résultat ou événement n’a été inventé.
- **Ancre stable par épisode** : `road-to-la28.html#<id>` (ex. `#gala-19-decembre`).
- **Mobile** : carte verticale tactile, fiche plein écran avec « Retour à la carte ».
- **Save Game** : le visiteur retrouve sa progression de lecture (stockage local, sans transmission) et un bouton « Continue the journey ». Mention ajoutée aux mentions légales.
- **North Star, Territories, Missions** : nouvelles sections ; les missions restent vides tant que Tidiane ne les a pas approuvées.
- **Vocabulaire Marine Ford** : The Journey, Captain’s Log, The Vault, Allies, Legacy, The Crew.
- **Textes réécrits** en ton récit, à partir des seuls faits déjà validés.
- **Nouvel épisode d’origine** « Cap au nord » (Dakar → Le Havre, accueil par son cousin Saliou), daté « Avant 2025 » faute de date précise.
- **Téléphone du management** : 07 64 46 94 42 partout, PDF du dossier régénéré (`tools/make_pdf.py`).
- **Adaptateur Marine Ford OS** : `assets/mfos-adapter.js`, documenté dans `docs/MFOS-ADAPTER.md`.

À fournir pour enrichir la carte : les mots de Tidiane validés par lui, ses missions, les vidéos (fichiers ou liens), la date de son arrivée au Havre.

## V2.2 — Le voyage, journal de bord en 3D (3 décembre 2026)

Refonte complète de la page Road to LA28 après retour de Marine : l’expérience V2.1 était jugée peu claire, trop « scolaire » et trop « back-office ».

- **Un monde 3D à explorer** (Three.js auto-hébergé, `assets/vendor/`) : un archipel en relief de Dakar à Los Angeles, une île par chapitre, des balises lumineuses par étape, la route parcourue en trait plein et la route à venir en pointillés, la brume sur ce qui n’est pas encore écrit. On fait glisser pour tourner, on pince ou on utilise la molette pour zoomer, on touche une balise pour l’ouvrir.
- **Une seule action évidente** : « Commencer le voyage », puis « Étape suivante ». La caméra vole d’étape en étape.
- **Le journal de bord à la première personne** : chaque étape est racontée par Tidiane. Ces 14 textes sont des brouillons du management, à faire relire et valider par Tidiane avant la mise en ligne (`journal.status = "a-valider"`).
- **Français simple** : chapitres « Les origines », « Les premiers rounds », « La préparation », « Les épreuves », « Los Angeles 2028 », « Et après… ». Plus de « Boss Battle », « Territory », « Save game » ni de légende à déchiffrer. Le menu revient à « Le voyage », « Journal de bord », « Médias », « Partenaires ».
- **« Rejoignez ma conquête ! »** en intro, en dernière étape et en appel final.
- **Fiche complète** (« Lire l’épisode ») : photos, texte de Tidiane, ce qui s’est passé, résultat officiel, vidéos, partenaires, partage, étape précédente/suivante.
- **Mobile** : monde 3D plein écran, carte d’étape en bas, glisser pour changer d’étape.
- **Sans WebGL** : la même navigation par étapes fonctionne en 2D.
- **Retour du visiteur** : « Reprendre mon voyage » ou « Recommencer depuis Dakar ».
- **Liste « Toutes les étapes »** sous le voyage, pour le référencement et la lecture rapide.
- **App Marine Ford OS** : contrat `journal_entries[]` documenté dans `docs/MFOS-ADAPTER.md`, exemple `docs/mfos-journal-exemple.json`, test `node tests/test_adapter.mjs`. Une page publiée et validée par Tidiane dans l’app remplace le brouillon de l’étape, ou crée une nouvelle étape.
