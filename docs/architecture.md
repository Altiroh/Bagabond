# Architecture technique

## Vue d'ensemble

```mermaid
flowchart LR
  subgraph content["packages/content"]
    JSON["data/*.json"] --> Schema["schémas zod + validation"]
  end
  subgraph engine["packages/engine (TS pur, sans DOM)"]
    RNG["rng"] --> Combat["combat"]
    Backpack["backpack"] --> Combat
    Combat --> Run["run (machine à états)"]
    Run --> Bot["bot"] --> Analysis["analyses / simulations"]
    Run --> Save["sauvegarde"]
  end
  subgraph web["apps/web (React)"]
    Game["Jeu"] & Lab["Labo"] & Admin["Atelier"]
  end
  Schema --> engine
  Schema --> web
  engine --> web
  engine --> Sim["tools/sim"]
  Schema --> Assets["tools/assets → OpenAI"]
  Admin -- "export JSON" --> Apply["tools/content/apply"] --> JSON
```

Dépendances autorisées : `content ← engine ← web` et `content, engine ← tools`. Jamais l'inverse.

## packages/content
- `schema.ts` : schémas zod de toutes les entités. Les types TypeScript en sont **dérivés** (une seule source de vérité).
- `validate.ts` : validation structurelle + cohérence (références, doublons, formes, ennemis disponibles pour chaque manche).
- Ajouter un type d'effet : l'ajouter à `Effect`, l'implémenter dans `engine/combat.ts`, l'afficher dans `web/lib/format.ts`, tester.

## packages/engine
| Module | Rôle |
|---|---|
| `rng.ts` | mulberry32, état sérialisable (un entier) |
| `backpack.ts` | rotations, placement, recherche de place, adjacence |
| `combat.ts` | simulation à pas fixe (100 ms) ; produit un **journal** d'événements avec instantanés |
| `run.ts` | état d'une run + `applyAction` (pur) : achat, vente, placement, recettes, combat, événements |
| `bot.ts` | joueur automatique de référence pour les simulations |
| `analysis.ts` | `simulateMatchup` (labo), `runBalanceSimulation` (outil sim) |
| `save.ts` | sérialisation versionnée des parties |

Propriétés garanties par les tests : déterminisme, immutabilité, terminaison des runs, règles de combat.

## apps/web
- React 18, Vite, aucune bibliothèque d'état : l'état de run vient du moteur.
- Routage par ancre : `#jeu`, `#labo`, `#atelier` (compatible hébergement statique et pages privées).
- `lib/contentStore.ts` : contenu officiel ou **brouillon** de l'Atelier (stocké dans le navigateur, activable).
- Sauvegarde automatique de la run dans le `localStorage` (`bagabond.save.v1`).
- Deux builds : `dist/` (site statique classique) et `dist-artifact/` (fichier unique, React chargé depuis cdnjs).

## Tests
- **Unitaires** (Vitest) : `packages/*/test`, `tools/**/*.test.ts`.
- **Bout en bout** (Playwright) : `e2e/`, sur le build de production, ordinateur + mobile.
- **Équilibrage** : `pnpm sim` (rapport Markdown, option `--strict` pour la CI).
