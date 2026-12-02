# Adaptateur Marine Ford OS → The Journey

Le site lit ses contenus dans **une seule source** : `data/site.json` (schéma `road-to-la28/2`), embarquée dans chaque page au moment du build.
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
