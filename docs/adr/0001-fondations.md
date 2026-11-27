# ADR 0001 — Fondations techniques

- **Statut** : acceptée (v0.1.0)
- **Contexte** : jeu web développé uniquement par des agents ; il faut un code facile à comprendre, à tester et à faire évoluer sans régression.

## Décisions
1. **Monorepo pnpm + TypeScript strict.** Un seul langage du moteur à l'interface et aux outils.
2. **Moteur séparé de l'interface** (`packages/engine` sans DOM). Le même moteur sert au jeu, au labo, aux simulations et aux tests.
3. **Contenu data-driven validé par zod.** Les types découlent des schémas ; l'Atelier génère ses formulaires à partir des mêmes schémas.
4. **Déterminisme par graine.** Rejouer un bug ou un combat = rejouer la graine.
5. **Combat à pas fixe produisant un journal.** L'interface relit le journal ; l'équilibrage n'a pas besoin de l'interface.
6. **React 18** (et non 19) pour pouvoir charger React depuis un CDN en version UMD dans la page de playtest privée.
7. **Brouillons de contenu côté navigateur** plutôt qu'un serveur : zéro coût, zéro secret ; l'intégration au dépôt passe par Claude (export → `content:apply` → tests → commit).

## Conséquences
- Pas de backend pour l'instant : pas de comptes, pas de multijoueur. À revoir si le multijoueur asynchrone est validé.
- Les sauvegardes sont locales à chaque navigateur.
