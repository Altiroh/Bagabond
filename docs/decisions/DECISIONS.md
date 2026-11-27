# Registre des décisions de game design

Statuts : **À valider** (proposition, valeur provisoire implémentée) · **Validée** (décidée par le GD) · **Rejetée**.
Une décision validée n'est modifiée que sur nouvelle demande du GD. Chaque entrée indique où elle est implémentée.

## À valider

| ID | Sujet | Proposition actuelle (provisoire) | Alternatives | Où |
|---|---|---|---|---|
| D00 | Nom du jeu | « Bagabond » (provisoire) | — | partout |
| D01 | Longueur d'une run | 8 manches, boss à la 8ᵉ | 10–12 manches ; actes multiples | `run.json` |
| D02 | Échec d'un combat | −1 vie, on continue | PV persistants (Dofus/roguelike classique) | moteur `run.ts` |
| D03 | Égalité | Compte comme une défaite | Personne ne perd de vie | moteur `run.ts` |
| D04 | Défaite contre le boss | Nouvelle tentative tant qu'il reste des vies | Run terminée immédiatement | moteur `run.ts` |
| D05 | Événements | Après les manches 2 et 5, tirés au hasard | Carte à embranchements (type Slay the Spire) | `run.json`, `events.json` |
| D06 | Épines | Ne punissent que le corps à corps | Punissent toutes les attaques | moteur `combat.ts` |
| D07 | Poison | Charges permanentes, 1 dégât/charge/s | Charges qui décroissent | moteur `combat.ts` |
| D08 | PV entre combats | Pleins à chaque combat | PV persistants + soins à acheter | moteur |
| D09 | Classes de départ | Guerrier, Rôdeur, Alchimiste | Autres archétypes (Dofus : Iop, Cra, Eniripsa…) | `classes.json` |
| D10 | Interaction du sac | Cliquer pour prendre, cliquer pour poser, R pour pivoter | Glisser-déposer (prévu en v0.2) | UI |
| D11 | Cible d'équilibrage | Le bot de référence gagne 30–75 % des runs par classe | Autres fourchettes | `tools/sim/report.ts` |
| D12 | Recettes | Bouton « fabriquer » quand les ingrédients sont possédés (certaines exigent l'adjacence) | Fusion automatique en fin de boutique (Backpack Battles) | moteur `run.ts` |
| D13 | Hébergement des prévisualisations | Vercel (plan Hobby gratuit, usage non commercial) | GitHub Pages ; Cloudflare Pages | `vercel.json` |
| D14 | Direction artistique | Fantasy nocturne, illustrations peintes, icônes lisibles (voir `docs/art/style-guide.md`) | Pixel art ; style « carte à jouer » | doc art |

## Validées

| ID | Sujet | Décision | Date |
|---|---|---|---|
| T01 | Plateforme | Jeu web (navigateur, ordinateur et mobile) | demande initiale |
| T02 | Organisation | Le GD n'édite aucun fichier ; agents Claude pour tout le développement | demande initiale |
| T03 | Dépenses et production | Rien sans accord explicite du GD | demande initiale |
