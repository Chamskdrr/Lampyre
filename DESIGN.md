# LAMPYRE — document de design

## Pitch
Tu es **le Veilleur**, dernier porteur de lanterne d'une tourbière engloutie par la nuit.
Tout ce qui vit dans le marais est attiré par ta lumière. Tiens **10 minutes**, jusqu'à ce que
**l'Éteignoir** vienne en personne souffler ta flamme : le vaincre fait lever l'aube.

Roguelike de survie en vue du dessus : on ne fait que se déplacer, les armes tirent seules.

## Direction
- 640x360, pixel art procédural, palette de 16 couleurs : nuit froide (bleus, verts) contre lumière chaude (jaune, orange).
- Un halo de lumière entoure le joueur, les ennemis sortent de l'ombre des bords de l'écran.
- Chiptune en la mineur dont les pistes s'ajoutent et le tempo monte avec le chrono.

## Armes (5 niveaux chacune)
| Arme | Comportement |
|---|---|
| Dard de braise | Projectile ciblé sur l'ennemi le plus proche (salves, puis perforation) |
| Halo ardent | Aura : brûle tout ce qui entre dans le cercle |
| Ronde des lucioles | Lucioles en orbite autour du joueur |
| Fiole de phosphore | Fiole lancée en cloche, explosion de zone |
| Éclat ricochet | Éclat qui rebondit d'ennemi en ennemi |

## Passifs (5 niveaux chacun)
Bottes de saule (vitesse) · Coeur de chêne (PV max) · Filet à lueurs (zone de ramassage) ·
Mèche courte (cadence) · Huile vive (dégâts) · Écorce (armure)

## Ennemis
| Ennemi | Rôle |
|---|---|
| Phalène | Rapide et fragile, vole en zigzag |
| Bourbeux | Lent et costaud |
| Cracheur | Tireur : garde ses distances et crache |
| Grisou | Fonce, s'allume puis explose (tuable avant) |
| Grappe | Se divise en 3 Grappillons à sa mort |
| Goliath de vase | Mini-boss (3:00, 6:00, 9:00) : charge après un temps d'arrêt, lâche un coffre |
| L'Éteignoir | Boss final (10:00) : salves radiales, spirale, invocations, 2 phases |

## Objets
Lueurs (XP, 3 tailles) · Ambre (or) · Baie (soin) · Aimant (attire toute l'XP) ·
Graine de foudre (bombe : vide l'écran) · Coffre (amélioration gratuite + ambre).

## Courbe de difficulté
- 0:00-1:00 : phalènes seules, on apprend à bouger. Premier niveau en ~10 s.
- 1:00-3:00 : bourbeux et grappes, la densité double. Premier Goliath à 3:00.
- 3:00-6:00 : cracheurs et grisous obligent à se replacer. ~150 ennemis.
- 6:00-10:00 : tout mélangé, jusqu'à ~300 ennemis, nuées en encerclement.
- 10:00 : l'Éteignoir. Le chrono s'arrête, les vagues ralentissent sans cesser.
- PV et dégâts ennemis augmentent avec le chrono, doucement au début puis fortement après 6:00 ;
  une partie gagnée se termine vers le niveau 35-40.

## Méta-progression
L'ambre ramassé est gardé entre les parties (localStorage) et s'échange à **l'Atelier** contre
des bonus permanents : Vigueur, Ardeur, Célérité, Éveil, Glanage (5 rangs chacun).
