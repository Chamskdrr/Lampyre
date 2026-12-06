# Lampyre — la nuit des tourbières

Roguelike de survie en vue du dessus. Tu es le Veilleur, dernier porteur de lanterne du marais :
tiens 10 minutes, puis vaincs l'Éteignoir. Phaser 3.80.1, JavaScript en modules ES, sans étape de build.
Tous les graphismes et tous les sons sont générés par le code. Le thème est décrit dans [DESIGN.md](DESIGN.md).

## Lancer le jeu

Depuis ce dossier :

```bash
npx serve .
```

puis ouvrir l'adresse affichée (http://localhost:3000 par défaut).
Sous PowerShell, si `npx` est refusé (« l'exécution de scripts est désactivée »), utiliser `npx.cmd serve .` à la place. Il faut un serveur parce que les modules ES
ne se chargent pas en `file://`, et une connexion Internet pour charger Phaser depuis le CDN.
Sans Node : `python -m http.server 8000`, puis http://localhost:8000 (vérifié : il sert bien les modules en `text/javascript`).

## Contrôles

| Action | Clavier | Manette |
|---|---|---|
| Se déplacer | ZQSD, WASD ou flèches | Stick gauche ou croix |
| Attaquer | automatique | automatique |
| Pause | Échap ou P | Start |
| Choisir une amélioration | flèches + Entrée, touches 1 2 3, ou clic | croix + A |
| Menus | flèches, Entrée, Échap (retour), ou souris | croix, A, B |

ZQSD et WASD marchent tous les deux sans réglage : le jeu lit la position physique des touches.

## Où modifier l'équilibrage

Tout est dans [src/config.js](src/config.js), rien n'est codé en dur ailleurs :

| Constante | Ce qu'elle règle |
|---|---|
| `RUN` | durée de la partie, minutes des mini-boss et leurs PV, distance d'apparition |
| `enemyHpScale`, `enemyDmgScale` | durcissement des ennemis au fil du chrono |
| `PLAYER`, `xpForLevel` | PV, vitesse, zone de ramassage, invulnérabilité, courbe d'XP |
| `WEAPONS` | les 5 armes, une ligne de statistiques par niveau (dégâts, cadence, nombre, rayon...) |
| `PASSIVES` | gain par niveau de chaque passif |
| `ENEMIES` | PV, vitesse, dégâts, XP et paramètres de comportement de chaque ennemi et boss |
| `WAVES`, `SWARMS` | qui arrive, à quel rythme, et combien d'ennemis au maximum à chaque période |
| `DROPS` | chances d'objets, soin de la baie, dégâts de la bombe, fréquence des coffres |
| `SHOP`, `GOLD`, `scoreOf` | boutique permanente, gains d'ambre, calcul du score |

## Organisation du code

```
index.html            page, Phaser (CDN), mise à l'échelle par zoom entier
src/main.js           configuration Phaser, liste des scènes
src/config.js         toutes les valeurs d'équilibrage
src/scenes/           Boot (génère les assets), Menu, Game, UI (HUD, choix, pause), GameOver
src/entities/         Player, Enemy, Projectile, Pickup (tous poolés sauf le joueur)
src/systems/
  Art.js              pixel art décrit en texte, dessiné sur un atlas (palette de 16 couleurs)
  PixelFont.js        police bitmap 5x7 générée
  AudioSystem.js      effets et musique chiptune en Web Audio
  Weapons.js          comportement des 5 armes
  Spawner.js          vagues, nuées, coffres, boss
  Upgrades.js         tirage et application des améliorations
  SpatialGrid.js      grille spatiale (requêtes de voisinage rapides)
  Fx.js               particules, animations ponctuelles, chiffres de dégâts
  Input.js            clavier + manette
  SaveSystem.js       sauvegarde localStorage (clé `lampyre.save.v1`)
  ui.js               texte, boutons, navigation des menus
  Bot.js              pilote automatique de test
```

## Outils de test

- `?bot` dans l'URL : un bot joue à ta place en choisissant ses améliorations au hasard.
  `?bot=weapons` : il prend une arme dès qu'il peut (joueur sensé).
- Dans la console du navigateur : `sim(60)` avance la partie de 60 secondes sans rendu, `game` donne accès à Phaser.
- Au démarrage, `Art.js` signale dans la console toute ligne de sprite de mauvaise largeur.

## Ce qui a été mesuré

Parties complètes jouées par le bot, en accéléré, sans aucun bonus de boutique :

- profil « armes d'abord » : 5 victoires sur 6 parties, niveau 38-39, victoire entre 11:20 et 12:30 ;
- profil « au hasard » : 3 victoires sur 7, défaites réparties entre 1:40 et 10:00.

Performance : 314 ennemis actifs, 180 images/s en rendu réel, pire image à 8,5 ms.

Limites connues : le bot esquive mieux qu'un humain et construit moins bien, donc ces chiffres encadrent
la difficulté sans la garantir ; le jeu n'a pas été testé avec une vraie manette ni sur mobile (pas de commandes tactiles).
