# Design system — V2 « The Journey »

Un documentaire sportif en chapitres : grandes photos noir et blanc sous un faisceau de lumière, titres monumentaux, dates et numéros de chapitre en mono, un seul accent violet. Toutes les valeurs sont des variables dans `assets/site.css` (bloc `:root`).

## Couleurs

| Variable | Valeur | Usage |
| --- | --- | --- |
| `--ink` | `#08080b` | Noir profond, fond principal |
| `--graphite` / `--graphite-2` | `#15161b` / `#202229` | Sections alternées, cartes, panneau |
| `--line` | `#2e3038` | Filets et séparateurs |
| `--paper` | `#f1ede4` | Blanc cassé, titres et texte fort |
| `--paper-2` | `#d9d4c9` | Texte courant |
| `--mute` | `#9f9da8` | Texte secondaire, dates |
| `--violet` | `#7a3cf0` | Accent : boutons, aplats, étape en cours |
| `--violet-hi` | `#b494ff` | Accent lisible sur fond noir : liens, labels |
| `--ok` | `#8fd6a8` | État « terminé », toujours doublé d'un libellé |

Un seul univers sombre, assumé (`color-scheme: dark`). Pas de dégradé décoratif, sauf le faisceau de lumière du hero, qui reprend l'éclairage des photos.

## Typographie

| Rôle | Police | Réglages |
| --- | --- | --- |
| Titres monumentaux | Archivo variable | Largeur 66 %, graisse 850, capitales, interlignage 0,82 à 0,9 |
| Texte | Public Sans | 17 px, interlignage 1,62, 58 à 64 caractères par ligne |
| Microtypographie | JetBrains Mono | 0,7 à 0,76 rem, capitales, interlettrage 0,12 à 0,16 em : dates, chapitres, labels, sources |

Échelle des titres : `.mega` (jusqu'à 13 rem), `h1` (jusqu'à 8,6 rem), `h2` (jusqu'à 5,4 rem), `h3` (jusqu'à 1,95 rem). Les chiffres utilisent `tabular-nums`.

## Composants

- **Chapitre** (`.chapter`) : « Ch. 02 — Road to LA28 », numéro en violet, filet à droite.
- **Grille asymétrique** (`.g12` + `.c-1-7`, `.c-8-13`, `.push-down`) : 12 colonnes, décalages verticaux pour casser la symétrie.
- **États d'étape** (`.status` et `.dot`, suffixes `s-termine`, `s-en-cours`, `s-a-venir`, `s-a-confirmer`, `s-objectif`) : forme, remplissage et libellé différents. La couleur ne porte jamais seule l'information.
- **Carte narrative** (`.map`, `.node`, `.panel`) : nœuds en boutons HTML posés sur un tracé SVG ; tracé plein pour le passé, pointillé violet pour l'avenir.
- **Timeline mobile** (`.timeline`) et **panneau en feuille** (`.panel.open` + `.scrim`).
- **Épisode** (`.ep-row`, `.episode`, `.ep-no-big`) : grand numéro en contour, date et catégorie en mono.
- **Indicateurs** (`.stats`) : chiffre, libellé, plateforme et date, source sous le bloc.
- **Niveaux** (`.tiers`) : trois colonnes séparées par des filets, sans prix.
- **Boutons** : `.btn-primary` (aplat violet), `.btn-ghost` (contour blanc), `.btn-line` (contour discret).

## Mouvement

- Apparition du hero en cascade (0,8 s), légère mise au point de la photo.
- Pulsation de l'étape en cours sur la carte.
- Ouverture du panneau en feuille sur mobile.
- Tout est coupé avec `prefers-reduced-motion: reduce`.

## Règles éditoriales

- Une date visible sur chaque étape, chaque épisode et chaque chiffre.
- LA28 est toujours présenté comme un objectif, jamais comme une qualification.
- Pas de pourcentage de progression, pas de taux d'engagement, pas de prix publics.
- Pas d'icônes décoratives, pas de bento, pas de cartes en série quand une liste à filets suffit.
