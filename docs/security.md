# Sécurité, secrets et dépenses

## Secrets
- Aucun secret dans le dépôt. `.env` est ignoré par Git ; `.env.example` liste les variables attendues.
- **Clé OpenAI** : lue uniquement par les outils Node (`tools/assets`) depuis l'environnement du processus.
  Le client web n'y a jamais accès (Vite n'expose que les variables préfixées `VITE_`, et aucune n'est utilisée).
  La CI vérifie qu'aucune chaîne ressemblant à une clé (`sk-…`) n'apparaît dans le build.
- **Sessions cloud Claude** : les clés sont enregistrées comme *secrets réseau* de l'environnement et injectées par le proxy
  dans les requêtes vers l'hôte concerné ; l'agent ne voit jamais leur valeur.
- **Vercel** : un jeton d'accès est enregistré de cette façon pour `api.vercel.com` (environnement « bagabond »).

## Dépenses
- `pnpm assets:plan` ne fait **que** planifier. L'exécution exige `--execute`, une clé, et `BAGABOND_IMAGE_BUDGET_USD`
  supérieur au coût estimé. Une limite par exécution (`--limit`, 5 par défaut) s'applique en plus.
- Le coût par image est une **estimation à vérifier** sur la grille tarifaire OpenAI avant toute exécution.
- Aucun agent ne lance de génération, ne change de plan Vercel ou ne déploie en production sans accord explicite du GD.
