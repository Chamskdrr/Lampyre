// Art.js — tout le pixel art est décrit ici puis dessiné sur des canvas au démarrage (aucun fichier image).
// Un sprite = un tableau de lignes ; 1 caractère = 1 pixel ; chiffre hexa = index dans PALETTE ; '.' = transparent.
import { PALETTE, GAME_W, GAME_H } from '../config.js';

const mirror = rows => rows.map(r => r + [...r].reverse().join(''));     // sprite symétrique à partir de sa moitié gauche
const bob = rows => ['.'.repeat(rows[0].length), ...rows.slice(0, -1)];  // 2e frame : le sprite se tasse d'un pixel
const swap = (rows, map) => rows.map(r => r.replace(/./g, c => map[c] ?? c));
const patch = (rows, lines) => rows.map((r, i) => lines[i] ?? r);
const diamond = (size, edge, fill) => Array.from({ length: size }, (_, j) => Array.from({ length: size }, (_, i) => {
  const h = size >> 1, d = Math.abs(i - h) + Math.abs(j - h);
  return d > h ? '.' : d === h ? edge : fill;
}).join(''));

const player = [
  '....000000......',
  '...0ffffff0.....',
  '..0ffffffff0....',
  '..0ff7777ff0....',
  '..0f707707f0....',
  '..0f777777f0....',
  '...0f7777f0.....',
  '..0b999999b0.0..',
  '.0b99999999b000.',
  '.0b999999990878.',
  '.0b999999990888.',
  '..0b9999999b000.',
  '...0bbbbbbb0....',
  '....0f0.0f0.....',
  '....0f0.0f0.....',
  '....000.000.....',
];

const moth = mirror(['....0.', '.000.0', '07770a', '07d7cc', '0777dc', '.077dc', '.07dcc', '0777dc', '07d70c', '.070.c', '..0..0', '......']);
const mothFolded = mirror(['....0.', '..00.0', '.0770a', '.07dcc', '.077dc', '..07dc', '..0dcc', '.077dc', '.0d70c', '..00.c', '.....0', '......']);

const toad = mirror([
  '.........', '...000...', '..08880..', '..0808000', '.00888555', '.05555555', '055555555', '055445555',
  '055555555', '055550000', '054556666', '055556666', '.05556666', '.00555666', '0550.0000', '0000.....',
]);

const spitter = mirror([
  '...0000', '..0aaaa', '.0aaaaa', '.0aa7aa', '.0aaaa0', '.0baa00', '..0baa0', '...0bbb',
  '....0bb', '.00.0b4', '0550044', '0555044', '.055544', '..00544', '...0444', '...0000',
]);

const grisou = mirror([
  '....000', '..00999', '.099999', '.099889', '0998888', '0990888', '0990888',
  '0998888', '0999800', '0999988', '.099999', '.0a9999', '..00aaa', '....000',
]);

const cluster = mirror([
  '....0000', '..00dddd', '.0dddd7d', '.0dddddd', '0ddddddd', '0dd70ddd', '0dd00ddd', '0ddddddc',
  '0dddddcc', '0cdddd00', '0cddddcc', '0ccddddc', '.0ccdddd', '.0cccccc', '..00cccc', '....0000',
]);

const spawnling = mirror(['..00', '.0dd', '0ddd', '0d0d', '0ddd', '0cdd', '.0cc', '..00']);

const goliath = mirror([
  '........0000', '......005555', '.....0555555', '....05545555', '....0f555ff5', '...0ffffffff',
  '...0ff0000ff', '...0ff0880ff', '...0ff0880ff', '..00ff0000ff', '.0ff0fffff00', '0ffff0fff070',
  '0ffff0fff000', '0f3ff0ffffff', '0f3ff0ffffff', '0f3ff0f3ffff', '0f3ff0f3ffff', '0ffff0f33fff',
  '0fff00ff3333', '.0000.0fffff', '......0ff000', '.....0fff0..', '.....0fff0..', '.....00000..',
]);

// L'Éteignoir : une cloche d'ombre (éteignoir à bougie) qui garde une flamme prisonnière.
const snuffer = mirror([
  '..............00', '.............0dd', '.............0d0', '.............0dd',
  '............0ccc', '............0ccc', '...........0cccc', '...........0dccc',
  '..........0dcccc', '..........0dcccc', '.........0dccccc', '.........0dccccc',
  '........0dcccccc', '........0dccccbb', '.......0dccccbbb', '.......0dcccbbbb',
  '......0dccc00000', '......0dcc000000', '.....0dcc0000000', '.....0dcc00aa000',
  '....0dccc00a7000', '....0dccc0000000', '...0dcccc0000000', '...0dcccc0000009',
  '..0dccccc0000098', '..0dcccccc000098', '.0dccccccccc0000', '.0dccccccccccccc',
  '0ddccdccccdccccd', '0dc0cc0ccc0ccc0c', '00.0c0.0c0.0c0.0', '.....0...0...0..',
]);

const SPRITES = {
  snuffer_0: snuffer, snuffer_1: swap(snuffer, { 9: '8', 8: '7', a: '9' }),
  goliath_0: goliath, goliath_1: bob(goliath),
  player_0: player,
  player_1: patch(player, { 14: '....0f0.000.....', 15: '....000.........' }),
  player_2: patch(player, { 14: '....000.0f0.....', 15: '........000.....' }),
  toad_0: toad, toad_1: bob(toad),
  cluster_0: cluster, cluster_1: bob(cluster),
  spitter_0: spitter, spitter_1: bob(spitter),
  grisou_0: grisou, grisou_1: swap(grisou, { 9: '8', 8: '7' }),
  moth_0: moth, moth_1: mothFolded,
  spawnling_0: spawnling, spawnling_1: bob(spawnling),

  // Projectiles
  dart: ['.99887.', '9988777', '.99887.'],
  shard: diamond(7, '7', 'd'),
  firefly: ['..686..', '.68886.', '6887886', '8877788', '6887886', '.68886.', '..686..'],
  flask: ['..ff..', '..00..', '.0660.', '066660', '067660', '066660', '.0660.', '..00..'],
  spit: ['..00..', '.0aa0.', '0a7aa0', '0aaab0', '.0bb0.', '..00..'],

  // Ramassables (le nom de frame = le type d'objet dans Pickup.js)
  xp_s: diamond(5, 'e', '7'), xp_m: diamond(7, '6', '7'), xp_l: diamond(9, '8', '7'),
  coin: ['.0000.', '098890', '087890', '088890', '098890', '.0000.'],
  heal: ['...05...', '..0550..', '.0aaaa0.', '0aa7aaa0', '0aaaaaa0', '0aaaaab0', '.0abbb0.', '..0000..'],
  magnet: ['000..000', '070..070', '0e0..0e0', '0e0..0e0', '0e0000e0', '0eeeeee0', '.0eeee0.', '..0000..'],
  bomb: ['.....98.', '....0.9.', '..0000..', '.0cccc0.', '0cdcccc0', '0cccccc0', '.0cccc0.', '..0000..'],
  chest: [
    '..0000000000..', '.0ffffffffff0.', '0f9ffffffff9f0', '0ffffffffffff0', '00000088000000',
    '0ffff8778ffff0', '0fffff88fffff0', '0f9ffffffff9f0', '0ffffffffffff0', '00000000000000',
  ],

  // Icônes d'interface
  i_heart: ['.00..00.', '0aa00aa0', '0a7aaaa0', '0aaaaaa0', '0aaaaaa0', '.0aaaa0.', '..0aa0..', '...00...'],
  i_boot: ['..0000..', '..0ff0..', '..0ff0..', '..0ff0..', '..0ff000', '.0fffff0', '0ffffff0', '00000000'],
  i_hourglass: ['00000000', '.077770.', '..0880..', '...00...', '..0..0..', '.0.88.0.', '.088880.', '00000000'],
  i_flame: ['...0....', '..090...', '..0990..', '.099890.', '.098890.', '09887890', '.098890.', '..0000..'],
  i_shield: ['00000000', '0ff5fff0', '0f5ffff0', '0ffff5f0', '0fff5ff0', '.0ffff0.', '..0ff0..', '...00...'],
  i_ring: ['..8888..', '.8....8.', '8..99..8', '8.9779.8', '8.9779.8', '8..99..8', '.8....8.', '..8888..'],

  // Impact (3 frames)
  impact_0: ['.......', '...7...', '..787..', '.78887.', '..787..', '...7...', '.......'],
  impact_1: ['7..7..7', '.7.8.7.', '..7.7..', '78...87', '..7.7..', '.7.8.7.', '7..7..7'],
  impact_2: ['7..7..7', '.......', '.......', '7.....7', '.......', '.......', '7..7..7'],
};

// Décors estampés sur le sol.
const DECOR = {
  stone: ['..0000..', '.033330.', '03343330', '03333320', '.0322220', '..00000.'],
  reeds: ['..f....', '..f..f.', '..f..f.', '..5..f.', 'f.5..5.', 'f.4..5.', '4.4.54.', '4.4.54.', '4.4.44.', '.44444.'],
  lily: ['..4444..', '.455544.', '4555.444', '.444444.', '..4444..'],
  mushroom: ['..cc..', '.cdcc.', 'ccccdc', 'cdcccc', '..77..', '..77..', '..7f..'],
  twig: ['f....f..', '.ffffff.', '...f...f'],
};

const pair = (name, rate) => ({ frames: [name + '_0', name + '_1'], rate });
export const ANIMS = {
  player_walk: { frames: ['player_1', 'player_0', 'player_2', 'player_0'], rate: 10 },
  moth: pair('moth', 12), toad: pair('toad', 4), spitter: pair('spitter', 4), grisou: pair('grisou', 8),
  cluster: pair('cluster', 5), spawnling: pair('spawnling', 8), goliath: pair('goliath', 4), snuffer: pair('snuffer', 6),
  impact: { frames: ['impact_0', 'impact_1', 'impact_2'], rate: 24, repeat: 0 },
  poof: { frames: ['poof_0', 'poof_1', 'poof_2', 'poof_3'], rate: 20, repeat: 0 },
  boom: { frames: ['boom_0', 'boom_1', 'boom_2', 'boom_3'], rate: 18, repeat: 0 },
};

function drawRows(ctx, rows, ox, oy, name) {
  const w = rows[0].length;
  rows.forEach((row, j) => {
    if (row.length !== w) console.warn(`[art] ${name}, ligne ${j} : ${row.length} px au lieu de ${w}`);
    for (let i = 0; i < row.length; i++) {
      if (row[i] === '.') continue;
      ctx.fillStyle = PALETTE[parseInt(row[i], 16)];
      ctx.fillRect(ox + i, oy + j, 1, 1);
    }
  });
}

/** Atlas unique : tous les sprites sur une seule texture, donc un seul lot de rendu pour des centaines d'objets. */
export function buildAtlas(scene) {
  const SIZE = 256;
  const tex = scene.textures.createCanvas('atlas', SIZE, SIZE);
  const ctx = tex.getContext();
  let x = 1, y = 1, rowH = 0;
  const slot = (name, w, h) => {              // rangement simple par étagères, 1 px de marge
    if (x + w + 1 > SIZE) { x = 1; y += rowH + 1; rowH = 0; }
    const at = { x, y };
    tex.add(name, 0, x, y, w, h);
    x += w + 1; rowH = Math.max(rowH, h);
    return at;
  };
  for (const [name, rows] of Object.entries(SPRITES)) {
    const at = slot(name, rows[0].length, rows.length);
    drawRows(ctx, rows, at.x, at.y, name);
  }

  // Formes calculées : fn(distance au centre, i, j) renvoie une couleur ou rien.
  const plot = (name, size, fn) => {
    const at = slot(name, size, size), c = (size - 1) / 2;
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const col = fn(Math.hypot(i - c, j - c), i, j);
      if (col) { ctx.fillStyle = col; ctx.fillRect(at.x + i, at.y + j, 1, 1); }
    }
  };
  const W = '#ffffff';                        // blanc : teinté à l'affichage
  const [cream, yellow, orange, red] = [7, 8, 9, 10].map(i => PALETTE[i]);
  plot('px1', 1, () => W);
  plot('px2', 2, () => W);
  plot('poof_0', 13, d => d <= 3.2 && W);
  plot('poof_1', 13, d => d > 2.4 && d <= 4.6 && W);
  plot('poof_2', 13, (d, i, j) => d > 4 && d <= 5.6 && (i + j) % 2 === 0 && W);
  plot('poof_3', 13, (d, i, j) => d > 5.2 && d <= 6.4 && i % 2 === 0 && j % 3 === 0 && W);
  plot('boom_0', 48, d => d <= 10 && cream);
  plot('boom_1', 48, d => (d <= 9 ? cream : d <= 17 && yellow));
  plot('boom_2', 48, (d, i, j) => d > 11 && d <= 22 && (d <= 18 || (i + j) % 2 === 0) && orange);
  plot('boom_3', 48, (d, i, j) => d > 19 && d <= 23.5 && (i + j) % 2 === 0 && red);
  tex.refresh();
}

function mulberry32(seed) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Sol : 32x32 tuiles de 16 px (boue, herbe, eau) + décors, sur une texture qui se répète sans couture. */
export function buildGround(scene) {
  const SIZE = 512, T = 16, N = SIZE / T;
  const tex = scene.textures.createCanvas('ground', SIZE, SIZE);
  const ctx = tex.getContext();
  const rnd = mulberry32(11);
  const px = (c, x, y, w = 1, h = 1) => { ctx.fillStyle = PALETTE[c]; ctx.fillRect(x, y, w, h); };
  const wave = (v, freq, phase) => Math.sin(v * freq * 2 * Math.PI / N + phase);   // périodique sur N tuiles
  const kindAt = (i, j) => {
    const f = wave(i, 2, 1) + wave(j, 3, 2) + wave(i + j, 1, 4) + wave(i - j, 2, 0.5);
    return f > 1.5 ? 'water' : f < -0.9 ? 'grass' : 'mud';
  };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const kind = kindAt(i, j), x0 = i * T, y0 = j * T;
    px(kind === 'water' ? 1 : 2, x0, y0, T, T);
    for (let k = 0; k < 7; k++) {
      const x = x0 + Math.floor(rnd() * 13), y = y0 + Math.floor(rnd() * 14);
      if (kind === 'water') px(3, x, y, 2 + Math.floor(rnd() * 2), 1);
      else if (kind === 'grass') { px(4, x, y, 1, 2); if (rnd() < 0.35) px(5, x, y, 1, 1); }
      else px(rnd() < 0.5 ? 1 : 3, x, y, 1, 1);
    }
  }
  const names = Object.keys(DECOR);
  for (let k = 0; k < 90; k++) {
    const x = Math.floor(rnd() * (SIZE - 16)), y = Math.floor(rnd() * (SIZE - 16));
    const water = kindAt(Math.floor(x / T), Math.floor(y / T)) === 'water';
    const name = water ? 'lily' : names[Math.floor(rnd() * names.length)];
    if (name === 'lily' && !water) continue;
    drawRows(ctx, DECOR[name], x, y, name);
  }
  tex.refresh();
}

/** Halo de la lanterne : l'obscurité gagne les bords de l'écran par paliers tramés. */
export function buildVignette(scene) {
  const K = 4, w = GAME_W / K, h = GAME_H / K;
  const small = document.createElement('canvas');
  small.width = w; small.height = h;
  const sctx = small.getContext('2d'), img = sctx.createImageData(w, h);
  const bands = [[105, 0], [150, 0.14], [195, 0.28], [240, 0.42], [290, 0.54], [Infinity, 0.64]];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const d = Math.hypot((i + 0.5) * K - GAME_W / 2, (j + 0.5) * K - GAME_H / 2) + ((i + j) % 2 ? 9 : -9);
    const o = (j * w + i) * 4;
    img.data[o] = 11; img.data[o + 1] = 15; img.data[o + 2] = 26;
    img.data[o + 3] = bands.find(b => d < b[0])[1] * 255;
  }
  sctx.putImageData(img, 0, 0);
  const tex = scene.textures.createCanvas('vignette', GAME_W, GAME_H);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, GAME_W, GAME_H);
  tex.refresh();
}
