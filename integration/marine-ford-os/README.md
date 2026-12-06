# Relier le voyage de Tidiane au back-office Marine Ford OS

Ce dossier explique et fournit tout ce qu'il faut pour que le contenu de la page « Le voyage » du site Road to LA28 soit saisi dans l'outil de gestion Marine Ford OS, puis affiché automatiquement sur le site.

Il est écrit pour être transmis tel quel dans la conversation qui contient le code de l'outil. Les noms de tables ou de composants marqués « hypothèse » sont à aligner sur le code réel.

---

## 1. Qui écrit quoi, et où

Chaque étape du voyage affiche deux textes, qui viennent de deux personnes et de deux écrans différents.

| Sur le site | Contenu | Qui l'écrit | Écran de l'outil | Champ en base |
|---|---|---|---|---|
| Carte d'étape et fiche : « Le mot de Tidiane » (« … » — Tidiane) | Première personne : ce qu'il a vécu et ressenti | **Tidiane**, ou l'équipe qui propose et **Tidiane qui valide** | Talent → **Mon journal de bord** (`CaptainsLog.tsx`) | `journey_steps.talent_text` + `talent_text_status` |
| Fiche : « Ce qui s'est passé » | Faits, à la troisième personne, vérifiables | **Management** | Management → **Le voyage** (`JourneyEditor.tsx`) | `journey_steps.facts` (+ `source`) |
| Titre, date, lieu, chapitre | Repères | Management | Le voyage | `title`, `date`, `date_label`, `place`, `chapter_id` |
| Pastille « À venir », « Tidiane est ici »… | État de l'étape | Management | Le voyage | `status` |
| Taille de la balise 3D | Importance | Management | Le voyage | `importance` |
| ★ Résultat officiel | Uniquement si vérifié | Management | Le voyage | `result` + `result_verified` + `result_source` |
| Photos (cadrées sur les visages) | Photo principale, galerie, illustration | Management (le talent peut proposer) | Le voyage → sélecteur de point d'intérêt | `journey_media` (`focus_x`, `focus_y`, `is_cover`, `is_illustration`) |
| Vidéos | Fichier ou lien Instagram/TikTok | Management | Le voyage | `journey_media` (`kind` = `video` ou `link`) |
| « Ils soutiennent cette étape » | Partenaires | Management | Le voyage | `journey_step_allies` |
| Phrase de repli | Affichée tant que Tidiane n'a pas validé son mot | Management | Le voyage | `summary` |

**Règle d'or :** le site n'affiche jamais « Le mot de Tidiane » tant que Tidiane ne l'a pas écrit ou validé. Si le management modifie un texte déjà validé, il repart automatiquement chez Tidiane et disparaît du site jusqu'à son accord. C'est un trigger de la base, il ne dépend pas de l'interface.

## 2. Le circuit d'un texte

```
Management propose un texte ──► « À valider par le talent »  ──► Tidiane : « Oui, c'est moi » ──► visible sur le site
                                         │                     └─► « Je le réécris »   ──► visible sur le site
                                         └─► « Dis à l'équipe ce qu'il faut changer » ──► retour au management
Tidiane écrit lui-même ─────────────────────────────────────────────────────────────────► visible sur le site
Tidiane écrit une nouvelle page ─► le management ajoute faits, photos, chapitre ─► « Publier sur le site »
```

Les 14 textes actuels du site sont importés au statut « À valider par le talent ». À la mise en service de la connexion, ils disparaissent du site jusqu'à ce que Tidiane les approuve un par un dans l'app.

## 3. Contenu du dossier

| Fichier | Rôle |
|---|---|
| `supabase/migrations/20261206_journey.sql` | Tables `journey_chapters`, `journey_steps`, `journey_media`, `journey_step_allies` ; sécurité RLS ; fonctions du talent (`talent_write_page`, `talent_approve_page`, `talent_request_change`, `talent_new_page`) ; vue publique `journey_public` |
| `supabase/migrations/20261206_journey_seed.sql` | Import du voyage actuel : 6 chapitres, 14 étapes, 23 médias avec leur cadrage, partenaires |
| `generate_seed.py` | Régénère l'import depuis `data/site.json` si le site change avant la bascule |
| `supabase/functions/public-journey/index.ts` | Fonction publique qui renvoie le voyage **au format exact du site** |
| `src/types/journey.ts` | Types TypeScript et libellés français |
| `src/components/journey/CaptainsLog.tsx` | Écran du talent : « Mon journal de bord » |
| `src/components/journey/JourneyEditor.tsx` | Écran du management : « Le voyage » |
| `src/components/journey/FocusPicker.tsx` | Cliquer sur le visage pour cadrer une photo, avec aperçu des 3 formats du site |

Stack supposée : celle d'un projet Lovable standard (React, TypeScript, Tailwind, shadcn/ui, Supabase, client dans `@/integrations/supabase/client`).

## 4. Intégration dans l'outil, pas à pas

1. **Aligner les hypothèses.** La migration suppose trois tables existantes : `talents (id, slug)`, `allies (id, slug, name, public)` et `profiles (id = auth.uid(), role 'manager' | 'talent', talent_id)`. Renommer dans la migration si l'outil utilise d'autres noms, par exemple `sponsors` au lieu d'`allies` ou `user_roles` au lieu de `profiles`.
2. **Extension** : `create extension if not exists unaccent;` (pour générer l'adresse d'une nouvelle page).
3. **Appliquer** la migration, puis l'import (`..._journey_seed.sql`).
4. **Stockage** : créer un bucket public `journey` dans Supabase Storage. Écriture réservée au management ; lecture publique.
5. **Écrans** :
   - Espace talent → menu « Mon journal de bord » → `<CaptainsLog />` (vocabulaire Marine Ford : Captain's Log).
   - Fiche talent côté management → onglet « Le voyage » → `<JourneyEditor talentId={talent.id} />` (vocabulaire Marine Ford : Expedition Map).
6. **Fonction publique** : `supabase functions deploy public-journey --no-verify-jwt`. Elle lit avec la clé service côté serveur et ne renvoie que la vue publique. Aucune clé n'est exposée.
7. **Brancher le site** : dans `assets/config.js` du site,
   ```js
   dataEndpoint: "https://<projet>.supabase.co/functions/v1/public-journey?talent=tidiane-diop"
   ```
   Le site garde ses données embarquées comme filet de sécurité. Si la fonction ne répond pas en 2,5 s, il affiche la dernière version publiée avec le site.

## 5. Ce que renvoie la fonction (extrait)

```json
{
  "meta": { "schema": "road-to-la28/3", "source": "marine-ford-os" },
  "worlds": [{ "id": "preparation", "no": "3", "name": "La préparation", "period": "2026", "visibility": "revealed", "island": { "x": 6, "z": -4, "r": 14 } }],
  "events": [{
    "id": "im-him", "world": "preparation", "date_label": "2 septembre 2026", "place": "Le Havre",
    "title": "I'M HIM", "status": "termine", "marker": "log",
    "body": "2 septembre 2026. Kettlebell calée sur l'épaule…",
    "journal": { "text": "Kettlebell sur l'épaule…", "author": "tidiane", "status": "valide", "origin": "app" },
    "result": null, "photos": ["kettlebell"], "cover": "kettlebell", "videos": [{ "label": "Voir la publication", "url": "https://…", "kind": "link" }],
    "partners": [], "source": "Publication Instagram"
  }],
  "photo_focus": { "kettlebell": "65% 14%" }
}
```

`body` = « Ce qui s'est passé ». `journal.text` = « Le mot de Tidiane », absent tant qu'il n'est pas validé. `photo_focus` = cadrage des photos.

## 6. Vérifié de notre côté

- La migration et l'import s'exécutent sur PostgreSQL 16 (avec des tables `talents`, `allies`, `profiles` minimales) : 14 étapes, 23 médias, 5 liens partenaires, 1 résultat vérifié, 0 texte de Tidiane visible avant validation.
- Le circuit a été testé : approuver, réécrire et publier, demander une modification, créer une nouvelle page, et le renvoi automatique chez Tidiane quand le management retouche un texte validé.
- Les composants passent la vérification TypeScript stricte (avec des types shadcn/Supabase simulés).
- **Non testé ici** : les règles RLS avec de vrais comptes Supabase, la fonction déployée, et le rendu des écrans dans l'outil. C'est à vérifier dans le projet réel.
