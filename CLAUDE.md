# Bagabond — manuel du studio (à lire en début de chaque session)

Bagabond est un roguelite web de type *backpack auto-battler* (inspirations : Backpack Battles, Dofus,
Overgeared Hero, Diablo). Ce dépôt est développé **exclusivement par des agents Claude**.
L'humain est le **Game Director (GD)** : il intervient par prompts, playtests, retours et validations.
Il ne lit ni n'écrit de code et ne modifie aucun fichier à la main.

## Règles non négociables

1. Le GD ne doit jamais avoir à modifier un fichier. Tout passe par nous.
2. Toute fonctionnalité est testée (unitaires + bout en bout) **avant** d'être présentée.
3. Toute décision importante de game design est **soumise au GD** (registre `docs/decisions/DECISIONS.md`, statut « À valider »).
   En attendant, on peut implémenter une valeur **provisoire**, clairement marquée comme telle.
4. Les décisions validées sont documentées (registre + doc concernée).
5. Ne jamais casser l'existant : `pnpm check` doit passer avant tout commit poussé.
6. Tout est versionné : une branche par chantier, commits clairs, jamais de push direct sur `main`.
7. Chaque livraison = résumé clair + instructions de playtest (`docs/playtests/`).
8. **Aucun déploiement en production, aucune dépense** (API payantes, plan Vercel payant, génération d'images) sans accord explicite du GD dans la conversation.

## Commandes

| Commande | Rôle |
|---|---|
| `pnpm install` | Installer les dépendances |
| `pnpm dev` | Lancer le jeu en local (Vite) |
| `pnpm check` | **Tout vérifier** : types, contenu, tests unitaires, build, tests e2e |
| `pnpm typecheck` / `pnpm test` / `pnpm test:e2e` | Vérifications séparées |
| `pnpm content:validate` | Valider les données de jeu |
| `pnpm content:apply -- <fichier>` | Appliquer un export de l'Atelier de contenu |
| `pnpm sim -- --runs 500` | Simulation d'équilibrage → `reports/balance/latest.md` |
| `pnpm assets:plan` | Planifier la génération d'images (aucun appel, aucune dépense) |
| `pnpm build:artifact` | Build en fichier unique pour une page de playtest privée |

## Carte du dépôt

```
packages/content   Données de jeu (JSON) + schémas zod + validation de cohérence
packages/engine    Moteur pur TypeScript (aucun DOM) : RNG, sac, combat, run, bot, analyses, sauvegarde
apps/web           Interface React : Jeu (#jeu), Labo de combat (#labo), Atelier de contenu (#atelier)
tools/sim          Simulation d'équilibrage en ligne de commande
tools/assets       Génération d'images OpenAI (planification par défaut, exécution sous budget)
tools/content      Application d'un export de l'Atelier aux fichiers JSON
e2e/               Tests Playwright (navigateur réel)
docs/              Documentation permanente (voir docs/README.md)
.claude/agents/    Agents spécialisés du studio
```

## Principes d'architecture (détail : docs/architecture.md)

- **Le moteur ne connaît pas l'interface.** `packages/engine` n'importe jamais `apps/web`, n'utilise ni DOM ni `window`.
- **Data-driven.** Aucune donnée de jeu en dur dans le code : classes, objets, compétences, ennemis, recettes,
  événements et règles de run vivent dans `packages/content/data/*.json`. Un nouveau mécanisme = un nouveau type
  d'effet/déclencheur dans le schéma + son implémentation moteur + tests.
- **Déterminisme.** Toute aléatoire passe par `createRng` (graine). Même graine ⇒ même partie. Jamais `Math.random()` dans le moteur.
- **État immuable.** `applyAction(content, state, action)` renvoie un nouvel état ; c'est l'unique point d'entrée.
- L'UI rejoue les journaux de combat produits par le moteur ; elle ne calcule rien.

## Déroulé d'une session de travail

1. Lire `docs/journal.md` (dernières entrées) et `docs/decisions/DECISIONS.md`.
2. Créer une branche `feat/…`, `fix/…`, `content/…` ou `balance/…` depuis `main`.
3. Déléguer aux agents adaptés (`.claude/agents/`) si le GD le souhaite ; sinon travailler directement.
4. Écrire/adapter les tests, lancer `pnpm check`.
5. Mettre à jour : `CHANGELOG.md`, `docs/journal.md`, le registre des décisions, un guide de playtest si livraison.
6. Commit + push de la branche ; prévisualisation (Vercel) si configurée ; présenter le résumé au GD.
7. Fusion dans `main` uniquement après validation du GD, puis tag `vX.Y.Z`.

## Définition de « terminé »

- `pnpm check` vert ; aucun test désactivé pour faire passer.
- Les nouvelles règles ont des tests unitaires ; les nouveaux parcours joueur ont un test e2e.
- Si le contenu change : `pnpm sim` relancé et rapport commenté.
- Documentation et journal à jour ; décisions nouvelles inscrites « À valider ».

## Langue

Échanges avec le GD, documentation et textes du jeu : **français**. Code, noms de fichiers et identifiants : anglais.
