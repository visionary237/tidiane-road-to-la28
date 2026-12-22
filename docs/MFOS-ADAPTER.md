# Adaptateur Marine Ford OS → Le voyage (journal de bord)

Le site lit ses contenus dans **une seule source** : `data/site.json` (schéma `road-to-la28/3`), embarquée dans chaque page au moment du build.
Quand l’API publique de Marine Ford OS sera en ligne, il suffit de renseigner son adresse dans `assets/config.js` :

```js
window.SITE_CONFIG = { dataEndpoint: "https://…/public/talents/tidiane-diop/journey", … };
```

Au chargement, `site.js` interroge cet endpoint (2,5 s maximum, sinon il garde les données embarquées).
- Si la réponse est déjà au format du site (`events`, `worlds`…), elle est utilisée telle quelle.
- Si c’est un payload Marine Ford OS (`conquest`, `territories`, `episodes`…), `assets/mfos-adapter.js` le convertit.

## Correspondance des entités

| Marine Ford OS | Site (`data/site.json`) | Rôle sur la carte |
|---|---|---|
| `conquest` | `north_star` | The Conquest / North Star : Los Angeles 2028, jamais présenté comme acquis |
| `territories[]` | `worlds[]` | Chapitres (World 00 → 05, The World Beyond). `fog: "partial" | "full"` → brume |
| `episodes[]`, `milestones[]` | `events[]` | Points de la carte. `kind` → marqueur (log, checkpoint, boss, territory, treasure) |
| `achievements[]` | `events[].result` | Laurier « Victory », **uniquement si `verified: true`** |
| `missions[]` | `missions[]` | Publiées **uniquement si `defined_by: "talent"` ou `approved_by_talent: true`** |
| `allies[]` | `partners[]` | Allies associés aux épisodes (`ally_ids`) |
| `crew[]` | `crew[]` | The Crew (nom public et rôle seulement) |

## Garde-fous intégrés à l’adaptateur

- Seuls les éléments `visibility: "public"` passent.
- Un message n’est attribué à Tidiane que si `message.approved_by_talent === true`. Sinon la fiche affiche l’état vide « aucun mot ne lui est prêté ».
- Un résultat n’apparaît que s’il est vérifié.
- Aucun champ privé n’est lu (santé, poids, contrats, montants), même s’il est présent dans la réponse.
- Aucune clé d’API côté client : l’endpoint doit être public et en lecture seule.

## Champs d’un épisode (format du site)

`id` (ancre stable : `road-to-la28.html#<id>`), `date`, `date_label`, `year`, `world`, `marker`, `type`, `status`,
`title`, `summary`, `body`, `photos[]`, `videos[] {label, url, kind: "file" | "link"}`, `message` (null tant que Tidiane n’a rien validé),
`result` (null si non vérifié), `partners[]`, `episode` (numéro dans le Captain’s Log), `source`.

Pour publier un mot de Tidiane directement dans `data/site.json`, renseigner `message` **et** `"message_validated_by_tidiane": true` : le test `tests/test_site.py` refuse tout message sans cette validation.

## Le journal de bord écrit par Tidiane dans l'app (JournalEntry)

Objectif : Tidiane écrit sa page de journal dans l'app Marine Ford OS, la valide, et elle apparaît dans le voyage sans intervention technique.

Ce que l'app doit exposer dans le payload public, sous `journal_entries[]` (exemple complet : `docs/mfos-journal-exemple.json`) :

| Champ | Obligatoire | Rôle |
|---|---|---|
| `id` | oui | identifiant interne |
| `status` | oui | `"published"` pour apparaître ; tout autre statut est ignoré |
| `validated_by_talent` | oui | `true` uniquement si Tidiane a écrit ou validé le texte |
| `visibility` | non | `"public"` (par défaut) ; `"private"` n'est jamais lu |
| `text` | oui | sa page, à la première personne |
| `step_id` | non | identifiant d'une étape existante (ex. `gala-19-decembre`) : le texte de Tidiane remplace alors le brouillon du management |
| `slug`, `chapter_id`, `date`, `date_label`, `place`, `title` | si nouvelle étape | créent une nouvelle étape dans le chapitre indiqué, rangée par date |
| `facts` | non | « Ce qui s'est passé », en quelques lignes factuelles |
| `photos[] {url, visibility}` | non | la première sert de visuel de la carte d'étape |
| `videos[] {url, label, hosted}` | non | `hosted: true` = fichier lu dans le site, sinon lien |
| `ally_ids[]` | non | partenaires associés à l'étape |
| `importance` | non | `"major"` = grande balise (combat, gala) |

Parcours dans l'app (à prévoir côté back) : **écrire → relire → valider → publier**. Le site ne lit que la dernière étape.
Les textes actuels du site sont des brouillons rédigés par le management (`journal.status = "a-valider"`) : dès qu'une page validée arrive de l'app pour la même étape, elle les remplace.

Test : `node tests/test_adapter.mjs`.
