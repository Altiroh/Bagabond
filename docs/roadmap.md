# Feuille de route technique

## ✅ Jalon 0 — Fondations du studio (v0.1.0)
Monorepo, moteur séparé, contenu data-driven validé, tests unitaires et e2e, CI, documentation permanente,
agents, labo de combat, atelier de contenu, simulation d'équilibrage, outil d'images sécurisé, boucle jouable minimale.

## Jalon 1 — Boucle de jeu agréable (v0.2)
- Glisser-déposer dans le sac (souris + tactile), aperçu des synergies actives.
- Infobulles de combat, chiffres flottants, sons (après accord), animations d'activation.
- Écran de fin enrichi (statistiques par objet), historique des runs.
- Prévisualisations Vercel par branche (après D13).
- Premières illustrations générées (après D14 + budget).

## Jalon 2 — Profondeur (v0.3)
- Nouveaux mécanismes : étourdissement, vol de vie, critiques, endurance/mana, déclencheurs « à l'impact ».
- Plus de classes (D09) et ~60 objets ; recettes à 3 ingrédients ; objets évolutifs.
- Carte de run avec embranchements (selon D05).

## Jalon 3 — Méta et rejouabilité (v0.4)
- Méta-progression entre les runs (déblocages), succès, défis quotidiens à graine partagée.
- Équilibrage automatique assisté : le bot explore des stratégies variées, rapport par archétype.

## Jalon 4 — Multijoueur asynchrone (à décider)
- Affronter des sacs « fantômes » d'autres joueurs : nécessite un backend (stockage, modération) → décision GD + coût.

## Outillage continu
- Atelier : formulaires dédiés aux déclencheurs (sans JSON), aperçu de l'objet en jeu, ouverture d'une PR depuis l'Atelier.
- Tests de régression visuelle (captures), tests de performance de simulation.
