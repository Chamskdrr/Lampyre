// config.js — toutes les valeurs d'équilibrage et de contenu du jeu au même endroit.

export const GAME_W = 640;
export const GAME_H = 360;

// Palette de 16 couleurs. L'index (0-f) est le caractère utilisé dans le pixel art de systems/Art.js.
export const PALETTE = [
  '#0b0f1a', '#1a2238', '#24344d', '#2f4a5c', '#3e6b5a', '#6fa35c', '#b7d66b', '#f4e9c1',
  '#ffd24a', '#ff9a3c', '#e0483a', '#8c2f4f', '#6a4a8c', '#a57bd1', '#5ec9d6', '#8a6f5a',
];
const n = i => parseInt(PALETTE[i].slice(1), 16);
export const C = {
  ink: n(0), navy: n(1), slate: n(2), teal: n(3), fern: n(4), moss: n(5), lime: n(6), cream: n(7),
  yellow: n(8), orange: n(9), red: n(10), crimson: n(11), purple: n(12), lilac: n(13), cyan: n(14), brown: n(15),
};

// ---------------------------------------------------------------- Déroulement d'une partie
export const RUN = {
  duration: 600,                // s avant l'arrivée du boss final
  minibossAt: [180, 360, 540],  // s
  minibossHpMul: [1, 2.6, 5.5], // PV du mini-boss à chaque apparition
  spawnRing: [390, 430],        // px : distance d'apparition autour du joueur (hors écran)
  recycleDist: 560,             // px : un ennemi distancé est replacé sur l'anneau
  bossSpawnFactor: 0.4,         // part du rythme d'apparition conservée pendant le boss final
  maxEnemies: 380,              // taille du pool d'ennemis
};

// Durcissement des ennemis avec le chrono (t en secondes). L'exposant > 1 garde le début doux
// et concentre la hausse en fin de partie ; le premier nombre fixe la valeur atteinte à 10:00.
export const enemyHpScale = t => 1 + 5 * Math.pow(t / RUN.duration, 2);       // PV x6 à 10:00 (x1,3 à 2:30)
export const enemyDmgScale = t => 1 + 1.2 * Math.pow(t / RUN.duration, 1.5);  // dégâts x2,2 à 10:00

// ---------------------------------------------------------------- Joueur
export const PLAYER = {
  hp: 100,
  speed: 76,          // px/s
  pickupRadius: 32,   // px
  hitRadius: 4,       // px : la zone touchable est plus petite que le sprite
  iframes: 0.55,      // s d'invulnérabilité après un coup
};

/** XP nécessaire pour passer du niveau lvl au suivant. */
export const xpForLevel = lvl => Math.floor(2 + lvl * 5 + lvl * lvl * 0.8);

export const MAX_LEVEL = 5;   // niveau max d'une arme ou d'un passif

// ---------------------------------------------------------------- Armes
// levels[i] = statistiques complètes au niveau i+1 ; txt = ce que ce niveau apporte (affiché sur la carte).
// dmg = dégâts par coup, cd = délai entre deux attaques (s).
export const WEAPONS = {
  dart: {
    name: 'Dard de braise', icon: 'dart',
    desc: "Tire une braise sur l'ennemi le plus proche.",
    levels: [
      { dmg: 10, cd: 0.85, count: 1, pierce: 0, speed: 260 },
      { dmg: 10, cd: 0.85, count: 2, pierce: 0, speed: 260, txt: '+1 braise par salve' },
      { dmg: 15, cd: 0.80, count: 2, pierce: 1, speed: 280, txt: 'Dégâts +5, traverse 1 ennemi' },
      { dmg: 15, cd: 0.80, count: 3, pierce: 1, speed: 280, txt: '+1 braise par salve' },
      { dmg: 22, cd: 0.60, count: 3, pierce: 2, speed: 300, txt: 'Dégâts +7, cadence +25 %, traverse 2 ennemis' },
    ],
  },
  aura: {
    name: 'Halo ardent', icon: 'i_ring',
    desc: 'Un cercle de lumière brûle tout ce qui approche.',
    levels: [
      { dmg: 4, cd: 0.45, radius: 34 },
      { dmg: 4, cd: 0.45, radius: 43, txt: 'Rayon +25 %' },
      { dmg: 6, cd: 0.45, radius: 43, txt: 'Dégâts +2' },
      { dmg: 6, cd: 0.38, radius: 53, txt: 'Rayon +25 %, brûle plus vite' },
      { dmg: 9, cd: 0.38, radius: 62, txt: 'Dégâts +3, rayon +15 %' },
    ],
  },
  orbit: {
    name: 'Ronde des lucioles', icon: 'firefly',
    desc: 'Des lucioles tournent autour de toi et percutent les ennemis.',
    levels: [
      { dmg: 7,  count: 2, radius: 40, spin: 3.0 },
      { dmg: 7,  count: 3, radius: 40, spin: 3.0, txt: '+1 luciole' },
      { dmg: 11, count: 3, radius: 44, spin: 3.3, txt: 'Dégâts +4, tourne plus vite' },
      { dmg: 11, count: 4, radius: 48, spin: 3.3, txt: '+1 luciole, orbite plus large' },
      { dmg: 15, count: 6, radius: 52, spin: 3.6, txt: '+2 lucioles, dégâts +4' },
    ],
  },
  flask: {
    name: 'Fiole de phosphore', icon: 'flask',
    desc: 'Lance une fiole qui explose en touchant le sol.',
    levels: [
      { dmg: 26, cd: 2.8, count: 1, radius: 34 },
      { dmg: 26, cd: 2.8, count: 1, radius: 43, txt: "Rayon d'explosion +25 %" },
      { dmg: 30, cd: 2.6, count: 2, radius: 43, txt: '+1 fiole' },
      { dmg: 42, cd: 2.6, count: 2, radius: 48, txt: 'Dégâts +12' },
      { dmg: 48, cd: 2.3, count: 3, radius: 54, txt: '+1 fiole, plus grosse explosion' },
    ],
  },
  shard: {
    name: 'Éclat ricochet', icon: 'shard',
    desc: "Un éclat qui rebondit d'ennemi en ennemi.",
    levels: [
      { dmg: 12, cd: 1.8, count: 1, bounces: 3, speed: 230 },
      { dmg: 12, cd: 1.8, count: 1, bounces: 5, speed: 230, txt: '+2 rebonds' },
      { dmg: 18, cd: 1.6, count: 1, bounces: 5, speed: 250, txt: 'Dégâts +6' },
      { dmg: 18, cd: 1.6, count: 2, bounces: 6, speed: 250, txt: '+1 éclat, +1 rebond' },
      { dmg: 25, cd: 1.3, count: 2, bounces: 9, speed: 270, txt: 'Dégâts +7, +3 rebonds' },
    ],
  },
};
export const START_WEAPON = 'dart';

// ---------------------------------------------------------------- Passifs (per = gain par niveau)
export const PASSIVES = {
  boots: { name: 'Bottes de saule', icon: 'i_boot',      per: 0.08, txt: 'Vitesse de déplacement +8 %' },
  heart: { name: 'Coeur de chêne',  icon: 'i_heart',     per: 20,   txt: 'PV max +20 (et soigne 20 PV)' },
  net:   { name: 'Filet à lueurs',  icon: 'magnet',      per: 0.30, txt: 'Zone de ramassage +30 %' },
  wick:  { name: 'Mèche courte',    icon: 'i_hourglass', per: 0.08, txt: 'Délai entre les attaques -8 %' },
  oil:   { name: 'Huile vive',      icon: 'i_flame',     per: 0.12, txt: 'Dégâts +12 %' },
  bark:  { name: 'Écorce',          icon: 'i_shield',    per: 1,    txt: 'Armure +1 : chaque coup reçu fait 1 dégât de moins' },
};

// ---------------------------------------------------------------- Ennemis
// frame = nom du sprite, radius = rayon de collision, xp = valeur de la lueur lâchée, ai = comportement (Enemy.js).
export const ENEMIES = {
  moth:      { name: 'Phalène',    frame: 'moth',      hp: 7,  speed: 58, dmg: 6,  xp: 1, radius: 5, color: C.cream,  ai: 'chase', wobble: 0.6 },
  toad:      { name: 'Bourbeux',   frame: 'toad',      hp: 48, speed: 24, dmg: 10, xp: 5, radius: 8, color: C.moss,   ai: 'chase', heavy: true },
  spitter:   { name: 'Cracheur',   frame: 'spitter',   hp: 18, speed: 36, dmg: 7,  xp: 3, radius: 6, color: C.red,    ai: 'ranged',
               range: 125, shotCd: 2.6, shotSpeed: 82, shotDmg: 8 },
  grisou:    { name: 'Grisou',     frame: 'grisou',    hp: 14, speed: 62, dmg: 0,  xp: 3, radius: 6, color: C.orange, ai: 'exploder',
               fuseDist: 28, fuse: 0.5, blastRadius: 38, blastDmg: 18 },
  cluster:   { name: 'Grappe',     frame: 'cluster',   hp: 32, speed: 30, dmg: 9,  xp: 2, radius: 7, color: C.lilac,  ai: 'chase',
               splitInto: 'spawnling', splitCount: 3 },
  spawnling: { name: 'Grappillon', frame: 'spawnling', hp: 6,  speed: 70, dmg: 4,  xp: 1, radius: 3, color: C.lilac,  ai: 'chase' },
  goliath:   { name: 'Goliath de vase', frame: 'goliath', hp: 650, speed: 30, dmg: 20, xp: 30, radius: 11, color: C.brown, ai: 'charger', boss: 'mini',
               chargeCd: 4.5, windup: 0.6, chargeSpeed: 190, chargeTime: 0.7 },
  snuffer:   { name: "L'Éteignoir", frame: 'snuffer', hp: 9000, speed: 26, dmg: 26, xp: 0, radius: 14, color: C.purple, ai: 'boss', boss: 'final',
               volleyCd: 2.8, volleyCount: 16, shotSpeed: 78, shotDmg: 12, summonCd: 9, summonCount: 8,
               spiralCd: 7, spiralTime: 2.2, rageAt: 0.5 /* sous 50 % PV : plus rapide, spirale */ },
};

// ---------------------------------------------------------------- Vagues
// À partir de t (s) : toutes les `every` secondes, `batch` ennemis apparaissent tant qu'il y en a moins de `max`.
// mix = poids de tirage de chaque type.
export const WAVES = [
  { t: 0,   every: 1.2,  batch: 2, max: 25,  mix: { moth: 1 } },
  { t: 30,  every: 1.0,  batch: 3, max: 45,  mix: { moth: 4, toad: 1 } },
  { t: 75,  every: 0.9,  batch: 3, max: 70,  mix: { moth: 4, toad: 2, cluster: 1 } },
  { t: 120, every: 0.8,  batch: 4, max: 95,  mix: { moth: 4, toad: 2, cluster: 1, spitter: 1 } },
  { t: 180, every: 0.8,  batch: 4, max: 120, mix: { moth: 4, toad: 2, cluster: 2, spitter: 2, grisou: 1 } },
  { t: 240, every: 0.7,  batch: 5, max: 150, mix: { moth: 4, toad: 3, cluster: 2, spitter: 2, grisou: 2 } },
  { t: 300, every: 0.6,  batch: 5, max: 180, mix: { moth: 5, toad: 3, cluster: 2, spitter: 2, grisou: 2 } },
  { t: 360, every: 0.55, batch: 6, max: 210, mix: { moth: 5, toad: 3, cluster: 3, spitter: 3, grisou: 2 } },
  { t: 420, every: 0.5,  batch: 6, max: 240, mix: { moth: 5, toad: 4, cluster: 3, spitter: 3, grisou: 3 } },
  { t: 480, every: 0.45, batch: 7, max: 270, mix: { moth: 6, toad: 4, cluster: 3, spitter: 3, grisou: 3 } },
  { t: 540, every: 0.4,  batch: 8, max: 300, mix: { moth: 6, toad: 4, cluster: 4, spitter: 3, grisou: 3 } },
];

// Nuées : un cercle d'ennemis se referme sur le joueur.
export const SWARMS = [
  { t: 105, enemy: 'moth', count: 18 },
  { t: 270, enemy: 'moth', count: 28 },
  { t: 450, enemy: 'spawnling', count: 40 },
  { t: 570, enemy: 'moth', count: 44 },
];

// ---------------------------------------------------------------- Objets
export const DROPS = {
  coin: 0.01, heal: 0.007, magnet: 0.0028, bomb: 0.0022,  // probabilité par ennemi tué
  healPart: 0.3,            // la baie rend 30 % des PV max
  bombBossDmg: 250,         // la bombe tue tout sauf les boss, qui prennent ces dégâts
  chestEvery: [70, 100],    // s entre deux coffres posés sur la carte
  chestGold: [5, 10],
  maxOrbs: 350,             // au-delà, l'XP est fusionnée dans les lueurs existantes
};

// ---------------------------------------------------------------- Méta-progression (boutique)
// cost = prix du rang 1 ; chaque rang coûte 60 % de plus.
export const SHOP = {
  vigor:  { name: 'Vigueur',  txt: '+10 PV max',       per: 10,   max: 5, cost: 30 },
  might:  { name: 'Ardeur',   txt: '+5 % de dégâts',   per: 0.05, max: 5, cost: 40 },
  haste:  { name: 'Célérité', txt: '+3 % de vitesse',  per: 0.03, max: 5, cost: 30 },
  wisdom: { name: 'Éveil',    txt: "+6 % d'expérience", per: 0.06, max: 5, cost: 40 },
  greed:  { name: 'Glanage',  txt: "+15 % d'ambre",    per: 0.15, max: 5, cost: 35 },
};
export const shopCost = (item, rank) => Math.round(item.cost * Math.pow(1.6, rank));

export const GOLD = { perMinute: 3, victory: 60 };   // bonus d'ambre en fin de partie

export const scoreOf = r => r.kills * 10 + Math.floor(r.time) * 5 + r.level * 100 + (r.victory ? 5000 : 0);
