# Workflow : Git, CI, prévisualisations, versions, retour arrière

## Branches
- `main` : **toujours stable et jouable**. Pas de push direct ; fusion après validation du GD.
- Branches de travail : `feat/…`, `fix/…`, `content/…`, `balance/…`, `docs/…`, `claude/…`.
- Un commit = une intention claire, en français ou en anglais, au présent.

## Intégration continue (GitHub Actions, `.github/workflows/ci.yml`)
À chaque push et pull request : types → validation du contenu → tests unitaires → build → vérification d'absence de secrets
dans le build → tests e2e (Chromium) → simulation d'équilibrage (rapport en artefact).

## Prévisualisations
- **Page de playtest privée** (immédiate, gratuite) : `pnpm build:artifact` produit un fichier unique publié comme page
  privée claude.ai ; le GD reçoit le lien. Lien actuel : https://claude.ai/artifact/FneHoWFUMjfJBmum4LWc2f
- **Vercel** (projet `bagabond`, relié au dépôt GitHub) : chaque branche poussée (hors `main`) obtient
  automatiquement une URL de prévisualisation, protégée par la connexion Vercel du GD.
  Le déploiement automatique de `main` est **désactivé** dans `vercel.json` (`git.deploymentEnabled.main: false`) :
  fusionner dans `main` ne met donc rien en production. La production se fait uniquement sur accord explicite du GD
  (`vercel deploy --prod`, ou réactivation du déploiement automatique de `main` si le GD le décide).

## Versions
- Numérotation `MAJEUR.MINEUR.CORRECTIF` (0.x tant que le jeu est en construction).
- À chaque livraison validée : entrée dans `CHANGELOG.md`, guide `docs/playtests/vX.Y.Z.md`, tag Git `vX.Y.Z` sur `main`.
- Les tags marquent les **versions stables** auxquelles on peut revenir.

## Retour à une version stable (à demander simplement à Claude : « reviens à la v0.1.0 »)
1. Le code : `git revert` des commits fautifs sur une branche `fix/rollback-…` (l'historique est conservé),
   ou nouvelle branche depuis le tag stable. Jamais de réécriture forcée de `main`.
2. Le déploiement : redéployer le build du tag stable (Vercel : « Promote » d'un déploiement antérieur, ou rebuild du tag).
3. Le contenu : les données de jeu étant versionnées avec le code, elles reviennent avec lui.
4. Les sauvegardes de joueurs : format versionné (`RUN_STATE_VERSION`) ; une sauvegarde incompatible est ignorée proprement.
5. Le brouillon de l'Atelier : bouton « Tout annuler » (retour au contenu officiel du build).
