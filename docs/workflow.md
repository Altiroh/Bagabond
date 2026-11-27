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
- **Vercel** (D13, en attente de validation) : chaque branche poussée obtient une URL de prévisualisation.
  La production (`main` → domaine principal) n'est activée qu'avec l'accord du GD.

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
