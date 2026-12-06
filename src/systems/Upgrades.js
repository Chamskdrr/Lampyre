// Upgrades.js — tirage et application des améliorations proposées à chaque niveau (et dans les coffres).
import { WEAPONS, PASSIVES, MAX_LEVEL } from '../config.js';

// Proposés seulement quand il ne reste plus assez d'améliorations à offrir.
const CONSOLATIONS = [
  { kind: 'heal', name: 'Rosée du matin', icon: 'heal', text: 'Rend 30 PV' },
  { kind: 'gold', name: "Pépite d'ambre", icon: 'coin', text: '+10 ambre' },
];

/** Tire `count` améliorations différentes : arme nouvelle ou à monter, passif à monter. */
export function rollChoices(scene, count = 3) {
  const pool = [];
  for (const key in WEAPONS) {
    const level = scene.weapons.level(key), def = WEAPONS[key];
    if (level < MAX_LEVEL) {
      pool.push({ kind: 'weapon', key, level: level + 1, name: def.name, icon: def.icon, text: level ? def.levels[level].txt : def.desc });
    }
  }
  for (const key in PASSIVES) {
    const level = scene.player.passives[key] ?? 0, def = PASSIVES[key];
    if (level < MAX_LEVEL) pool.push({ kind: 'passive', key, level: level + 1, name: def.name, icon: def.icon, text: def.txt });
  }
  Phaser.Utils.Array.Shuffle(pool);
  const weapon = pool.findIndex(c => c.kind === 'weapon');     // toujours une arme parmi les choix si possible
  if (weapon > 0) pool.unshift(pool.splice(weapon, 1)[0]);
  const picks = Phaser.Utils.Array.Shuffle(pool.slice(0, count));
  for (const c of CONSOLATIONS) if (picks.length < count) picks.push(c);
  return picks;
}

export function applyChoice(scene, choice) {
  const p = scene.player;
  if (choice.kind === 'weapon') scene.weapons.add(choice.key);
  else if (choice.kind === 'passive') { p.passives[choice.key] = choice.level; p.recalc(); }
  else if (choice.kind === 'heal') p.hp = Math.min(p.maxHp, p.hp + 30);
  else scene.gold += 10;
}
