# Règles implémentées — v0.1.0

> Toutes les valeurs numériques viennent de `packages/content/data/*.json` et sont **provisoires**.
> Les règles marquées (Dxx) renvoient au registre des décisions.

## Déroulé d'une run
- Choix d'une classe (Guerrier, Rôdeur, Alchimiste).
- **8 manches** : paliers d'ennemis 1, 1, 2, 2, 3, 3, 4, puis le **boss** (Roi gobelin). (D01)
- **3 vies**. Une défaite (ou une égalité) coûte une vie ; on passe quand même à la manche suivante. (D02, D03)
- Le boss doit être vaincu : tant qu'il reste des vies, une défaite contre lui donne une nouvelle boutique puis une nouvelle tentative. (D04)
- Événement narratif après les manches 2 et 5 (marchand, autel, feu de camp). (D05)
- Victoire = boss vaincu. Défaite = plus de vies.

## Économie
- Or de départ selon la classe (8–9). +6 or par manche, +2 or et la récompense de l'ennemi en cas de victoire.
- Boutique de 5 offres ; relance : 1 or. Revente : 50 % du prix.
- Les raretés apparaissent selon la manche (épique à partir de la manche 3, légendaire à partir de la 5).
- Certains objets sont réservés à une classe ; les objets de recette n'apparaissent pas en boutique.

## Sac
- Grille 5×4 pour toutes les classes. Les objets ont des formes (1 à 4 cases) et peuvent pivoter.
- Seuls les objets **dans le sac** combattent ; la réserve sert de stockage.
- **Synergies d'adjacence** : un objet peut être renforcé par ses voisins (arête commune) portant une étiquette donnée
  (ex. pierre à aiguiser à côté d'une arme : +dégâts ; carquois à côté d'un arc : −20 % de recharge).

## Recettes
- Épée en fer + pierre à aiguiser **adjacentes** → Lame affûtée.
- 2 miches de pain → Festin. 2 fioles de poison → Décoction toxique.

## Combat (automatique, ~10–25 s)
- Simulation par pas de 0,1 s. Chaque objet/compétence a des déclencheurs :
  début de combat, toutes les X s, ou une fois sous X % des PV.
- Effets : dégâts (avec précision), soin, armure, poison, épines.
- **Armure** : absorbe les dégâts avant les PV ; ne bloque ni le poison ni la fatigue.
- **Poison** : inflige chaque seconde autant de dégâts que de charges ; les charges ne diminuent pas. (D07)
- **Épines** : renvoient des dégâts à chaque coup reçu **de corps à corps** uniquement. (D06)
- **Fatigue** à partir de 20 s : 1, 2, 3… dégâts par seconde aux deux camps, ignore l'armure.
- Limite de 60 s : le camp avec le plus de PV en pourcentage gagne.
- Les PV sont pleins au début de chaque combat (pas de PV persistants entre les combats). (D08)
