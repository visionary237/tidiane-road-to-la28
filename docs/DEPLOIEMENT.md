# Instructions de déploiement

Le site est statique et publié par GitHub Pages depuis la branche `main`, dossier racine. La V2 est sur la branche `feat/road-to-la28-v2` : elle n'est pas en ligne tant qu'elle n'est pas fusionnée.

## Relire la V2 avant de la publier

En local, depuis la racine du dépôt :

```bash
git checkout feat/road-to-la28-v2
python3 -m http.server 8770
# ouvrir http://localhost:8770/
```

## Vérifier

```bash
python3 tests/test_site.py      # données, liens, SEO, build à jour (aucune dépendance)
pip install playwright && playwright install chromium
python3 tests/e2e.py            # carte, filtres, mobile, formulaires, captures dans docs/captures/
```

## Mettre en production

1. Sur GitHub, ouvrir une pull request de `feat/road-to-la28-v2` vers `main`.
2. Relire les captures (`docs/captures/`) et la liste des informations manquantes (`docs/CHANGELOG-V2.md`).
3. Fusionner la pull request. GitHub Pages republie le site automatiquement en une à deux minutes.
4. Retour arrière si besoin : « Revert » sur la pull request fusionnée.

Éviter les envois de fichiers par l'interface web de GitHub : ils peuvent perdre l'arborescence du dossier `assets`.

## Mettre à jour les contenus

1. Modifier `data/site.json` : statistiques, événements, épisodes, partenaires.
   - Un événement **terminé** peut devenir un épisode : renseigner `episode` avec le numéro suivant.
   - Un **résultat** ne se renseigne que pour un événement terminé, avec sa source.
   - Les états possibles : `termine`, `en-cours`, `a-venir`, `a-confirmer`, `objectif`.
2. Ajouter les photos dans `assets/img/` en quatre versions : `nom-800.webp`, `nom-1600.webp`, `nom-800.avif` et `nom-1600.avif`. Déclarer ensuite leurs dimensions dans `img_meta.json` et un texte alternatif dans le dictionnaire `ALT` de `build.py`.
3. Relancer `python3 build.py`, puis `python3 tests/test_site.py`.
4. Si le dossier sponsoring a changé, régénérer le PDF : ouvrir `dossier-sponsoring.html` dans Chrome, Imprimer, Enregistrer en PDF au format A4, arrière-plans activés. Remplacer ensuite `assets/dossier-sponsoring-tidiane-diop.pdf`.

## Brancher les services

Dans `assets/config.js` :

| Réglage | Effet |
| --- | --- |
| `crmEndpoint` | Adresse HTTPS qui reçoit le formulaire de contact en POST JSON, vers le CRM MFM |
| `newsletterEndpoint` | Adresse HTTPS qui reçoit les inscriptions aux nouvelles |
| `dataEndpoint` | Futur endpoint public de Marine Ford OS, au même format que `data/site.json`. En cas d'échec, le site garde ses données embarquées. |

Ne jamais mettre de clé secrète dans ce fichier : il est public. Côté serveur, chaque adresse doit :
- revalider les champs ;
- rejeter les envois dont le champ piège `website` est rempli ;
- limiter le nombre d'envois par adresse IP ;
- conserver la preuve du consentement.

## Domaine personnalisé

Changer `SITE_URL` dans `build.py`, relancer le build, ajouter un fichier `CNAME` contenant le domaine, puis configurer le DNS chez le registraire. Enfin, déclarer le domaine dans Settings › Pages.
