# Journal des sessions

Chaque session ajoute une entrée en haut : ce qui a été fait, ce qui reste, les points d'attention.

## 2026-11-27 — Session 1 : fondations (v0.1.0)
**Fait**
- Dépôt initialisé (il était vide). Monorepo pnpm : `packages/content`, `packages/engine`, `apps/web`, `tools/*`, `e2e`.
- Moteur : RNG déterministe, sac (formes, rotations, adjacence), combat à pas fixe avec journal, run complète, bot, analyses, sauvegarde.
- Contenu v0.1 : 3 classes, 21 objets, 4 compétences, 9 ennemis, 3 recettes, 3 événements (valeurs provisoires).
- Interface : jeu complet, labo de combat, atelier de contenu avec brouillon activable et export pour Claude.
- Outils : simulation d'équilibrage, génération d'images OpenAI (planification seulement), application d'export.
- Tests : unitaires (Vitest) + bout en bout (Playwright, ordinateur et mobile). CI GitHub Actions.
- Vercel : CLI installée et authentifiée dans l'environnement cloud « bagabond » (jeton en secret réseau).
  Plugin Vercel et MCP non installés (refusé par la sécurité de session / passe par les connecteurs claude.ai).

**Équilibrage provisoire** : épines limitées au corps à corps (D06) — sans cela, le Rôdeur gagnait 5 % de ses runs.

**Vercel** : projet `bagabond` créé et relié au dépôt GitHub ; prévisualisations automatiques par branche ;
déploiement automatique de `main` (production) désactivé dans `vercel.json` en attendant l'accord du GD.

**Incident Vercel** : à la création du projet, Vercel a automatiquement promu le tout premier déploiement
(branche `claude/fondations-v0.1`, commit cd018a7) en « production » (alias bagabond-seven.vercel.app), car le projet
n'en avait aucune. Ce déploiement reste protégé par l'authentification Vercel (non public). Signalé au GD ; conservé
en attendant sa décision (le supprimer ferait promouvoir le prochain déploiement de la même manière).

**À faire ensuite** : réponses du GD aux décisions D00–D14 ; projet Vercel (après D13) ; jalon 1 de la roadmap.
