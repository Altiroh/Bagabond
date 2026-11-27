# Organisation des agents du studio

Le **Lead Developer** (la session Claude principale) orchestre : il reçoit les demandes du GD, découpe le travail,
délègue aux agents spécialisés quand c'est utile, intègre, vérifie (`pnpm check`) et rend compte.
Les définitions sont dans `.claude/agents/` et se chargent automatiquement dans Claude Code.

| Agent | Responsabilité | Fichiers principaux | Ne fait jamais |
|---|---|---|---|
| `game-designer` | Propose mécaniques, contenu, textes ; tient le registre des décisions | `packages/content/data`, `docs/design`, `docs/decisions` | Valider une décision à la place du GD |
| `engine-dev` | Règles du jeu dans le moteur, nouveaux effets/déclencheurs | `packages/engine`, `packages/content/src` | Importer du code d'interface |
| `ui-dev` | Interface, ergonomie, accessibilité, mobile | `apps/web` | Mettre des règles de jeu dans l'interface |
| `balance-analyst` | Simulations, rapports, propositions chiffrées | `tools/sim`, `reports/balance` | Changer l'équilibrage sans le soumettre |
| `asset-artist` | Direction artistique, prompts, génération d'images | `docs/art`, `tools/assets` | Lancer une génération payante sans accord + budget |
| `qa-tester` | Tests unitaires et e2e, scénarios de playtest, captures | `**/test`, `e2e`, `docs/playtests` | Désactiver un test pour faire passer la CI |
| `release-manager` | Branches, CI, prévisualisations, versions, retour arrière | `.github`, `vercel.json`, `CHANGELOG.md`, `docs/workflow.md` | Déployer en production sans accord |

## Circuit type d'une demande du GD
```mermaid
flowchart LR
  GD["Demande du GD"] --> Lead
  Lead -->|"décision de design ?"| GDV["Soumise au GD"]
  Lead --> Agents["Agents spécialisés"]
  Agents --> QA["qa-tester : pnpm check"]
  QA --> RM["release-manager : branche, prévisualisation"]
  RM --> Livraison["Résumé + guide de playtest"]
  Livraison --> GD
```
