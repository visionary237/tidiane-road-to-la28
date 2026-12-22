# Tidiane Diop — Road to LA28

Site officiel de Tidiane Diop, boxeur amateur 60 kg du Havre. La V2, « The Journey », se lit comme un documentaire sportif. Le parcours vers Los Angeles 2028 sert de fil narratif : c'est un objectif sportif, pas une qualification acquise.

Le site est statique (HTML, CSS, JavaScript sans dépendance) et publié par GitHub Pages : https://visionary237.github.io/tidiane-road-to-la28/

## Structure

| Chemin | Rôle |
| --- | --- |
| `data/site.json` | **Source des faits** : profil, management, statistiques, partenaires, événements, épisodes |
| `build.py` | **Générateur des pages** à partir des données et des textes éditoriaux. Relancer `python3 build.py` après chaque modification. |
| `*.html` | Les 17 pages générées. Ne pas les modifier à la main. |
| `assets/site.css`, `assets/site.js` | Design system et interactions : carte narrative, filtres, journal, formulaires |
| `assets/config.js` | Adresses du CRM, de la newsletter et du futur endpoint Marine Ford OS (vides pour l'instant) |
| `assets/img/` | Photos en AVIF et WebP, en 800 et 1600 px |
| `tests/` | `test_site.py` (statique, sans dépendance), `e2e.py` (navigateur, captures) |
| `docs/` | Audit, design system, liste des modifications, déploiement, captures |

## Pages

Accueil, L'athlète, Road to LA28 (carte narrative), Journal de bord, Media, Partenaires, Devenir partenaire, Opportunités et ses six pages sectorielles, Dossier sponsoring (page et PDF), Contact, Mentions légales.

## Documentation

- [Audit initial et plan de refonte](docs/AUDIT.md)
- [Design system](docs/DESIGN-SYSTEM.md)
- [Liste des modifications V2 et informations manquantes](docs/CHANGELOG-V2.md)
- [Déploiement, mise à jour des contenus, branchement des services](docs/DEPLOIEMENT.md)

## Règles de contenu

- Aucune donnée inventée : chaque étape, épisode et chiffre est daté et sourcé dans `data/site.json`.
- Aucune donnée sportive confidentielle sur le site public.
- Pas de prix publics ni de garantie de visibilité : les contreparties se définissent avec chaque partenaire.
- Les formulaires annoncent clairement quand ils ne sont pas reliés à un service.

Management : Marine Ford — Talent Hunter · marinefordmanagement@gmail.com
