// Weapons.js — les armes du joueur. Chaque arme est une méthode appelée à chaque frame avec son état (w),
// ses statistiques de niveau (s, lues dans config.js), dt et le joueur. Toutes tirent seules.
import { WEAPONS, C } from '../config.js';
import { audio } from './AudioSystem.js';

const RANGE = 240;   // px : portée de la visée automatique

export default class Weapons {
  constructor(scene) {
    this.scene = scene;
    this.owned = {};   // clé → { level, t: délai restant, burst: tirs restants dans la salve }
  }

  level(key) { return this.owned[key]?.level ?? 0; }

  /** Ajoute l'arme, ou la monte d'un niveau si elle est déjà équipée. */
  add(key) {
    const w = this.owned[key] ??= { level: 0, t: 0, burst: 0, burstT: 0 };
    w.level++;
  }

  update(dt) {
    const p = this.scene.player;
    for (const key in this.owned) {
      const w = this.owned[key];
      this[key](w, WEAPONS[key].levels[w.level - 1], dt, p);
    }
  }

  /** Délai + salve : renvoie true à chaque fois qu'un projectile doit partir. */
  volley(w, s, dt, p) {
    if ((w.t -= dt) <= 0) { w.t += s.cd * p.cdMul; w.burst = s.count; w.burstT = 0; }
    if (w.burst > 0 && (w.burstT -= dt) <= 0) { w.burstT = 0.08; w.burst--; return true; }
    return false;
  }

  // ---- Dard de braise : projectile ciblé sur l'ennemi le plus proche (ou devant soi s'il n'y a personne).
  dart(w, s, dt, p) {
    if (!this.volley(w, s, dt, p)) return;
    const target = this.scene.grid.nearest(p.x, p.y, RANGE);
    const aim = target ? Math.atan2(target.y - p.y, target.x - p.x) : Math.atan2(p.facing.y, p.facing.x);
    const a = aim + (Math.random() - 0.5) * 0.12;
    this.scene.shoot('dart', p.x, p.y, Math.cos(a) * s.speed, Math.sin(a) * s.speed, { dmg: s.dmg, pierce: s.pierce });
    audio.sfx('shoot');
  }

  // ---- Halo ardent : aura qui brûle à intervalle régulier tout ce qui est dans le cercle.
  aura(w, s, dt, p) {
    const g = this.auraGfx ??= this.scene.add.graphics().setDepth(1);
    if (w.drawn !== s.radius) {                 // redessiné seulement quand le rayon change
      w.drawn = s.radius;
      g.clear().fillStyle(C.yellow, 0.1).fillCircle(0, 0, s.radius).lineStyle(1, C.orange, 0.8).strokeCircle(0, 0, s.radius);
    }
    w.pulse = Math.max(0, (w.pulse ?? 0) - dt * 3);
    g.setAlpha(0.5 + w.pulse * 0.5);
    if ((w.t -= dt) > 0) return;
    w.t += s.cd * p.cdMul;
    w.pulse = 1;
    this.scene.grid.query(p.x, p.y, s.radius, e => this.scene.damageEnemy(e, s.dmg, p.x, p.y, 25));
  }

  // ---- Ronde des lucioles : orbite ; chaque ennemi ne peut être touché que toutes les 0,45 s.
  orbit(w, s, dt, p) {
    const sc = this.scene, flies = this.flies ??= [];
    while (flies.length < s.count) flies.push(Object.assign(sc.add.image(0, 0, 'atlas', 'firefly').setDepth(5), { ox: 0, oy: 0 }));
    w.angle = (w.angle ?? 0) + s.spin * dt;
    flies.forEach((f, i) => {
      const a = w.angle + i / flies.length * Math.PI * 2;
      f.ox = Math.cos(a) * s.radius; f.oy = Math.sin(a) * s.radius;
      const x = p.x + f.ox, y = p.y + f.oy;
      sc.grid.query(x, y, 6, e => {
        if (sc.elapsed - e.orbitHit < 0.45) return;
        e.orbitHit = sc.elapsed;
        sc.fx.anim('impact', x, y);
        sc.damageEnemy(e, s.dmg, p.x, p.y, 90);
      });
    });
  }

  // ---- Fiole de phosphore : lancée en cloche vers un ennemi proche, explose à l'atterrissage.
  flask(w, s, dt, p) {
    const sc = this.scene, flying = this.flasks ??= [], spare = this.spareFlasks ??= [];
    if ((w.t -= dt) <= 0) {
      w.t += s.cd * p.cdMul;
      const near = [];
      sc.grid.query(p.x, p.y, 170, e => near.push(e));
      for (let i = 0; i < s.count; i++) {
        const e = near[Math.floor(Math.random() * near.length)];
        const a = Math.random() * Math.PI * 2, r = 50 + Math.random() * 60;   // personne en vue : au hasard autour
        const sprite = (spare.pop() ?? sc.add.image(0, 0, 'atlas', 'flask').setDepth(6)).setVisible(true);
        flying.push({ sprite, s, t: 0, x0: p.x, y0: p.y, x1: e ? e.x : p.x + Math.cos(a) * r, y1: e ? e.y : p.y + Math.sin(a) * r });
      }
      audio.sfx('throw');
    }
    for (let i = flying.length - 1; i >= 0; i--) {
      const f = flying[i];
      f.t += dt / 0.5;                          // 0,5 s de vol
      if (f.t >= 1) {
        sc.explode(f.x1, f.y1, f.s.radius, f.s.dmg);
        spare.push(f.sprite.setVisible(false));
        flying.splice(i, 1);
        continue;
      }
      f.sprite.setPosition(f.x0 + (f.x1 - f.x0) * f.t, f.y0 + (f.y1 - f.y0) * f.t - Math.sin(f.t * Math.PI) * 26).setRotation(f.t * 9);
    }
  }

  // ---- Éclat ricochet : file sur l'ennemi le plus proche puis rebondit de cible en cible (voir GameScene.onProjectileHit).
  shard(w, s, dt, p) {
    if (!this.volley(w, s, dt, p)) return;
    const target = this.scene.grid.nearest(p.x, p.y, RANGE);
    const a = target ? Math.atan2(target.y - p.y, target.x - p.x) : Math.random() * Math.PI * 2;
    const shot = this.scene.shoot('shard', p.x, p.y, Math.cos(a) * s.speed, Math.sin(a) * s.speed, { dmg: s.dmg, bounces: s.bounces, spin: 14, life: 3 });
    if (shot && target) shot.aimAt(target);
    audio.sfx('shard');
  }

  /** Recale les visuels attachés au joueur une fois sa position finale connue (après la physique). */
  follow(p) {
    this.auraGfx?.setPosition(p.x, p.y);
    if (this.flies) for (const f of this.flies) f.setPosition(p.x + f.ox, p.y + f.oy);
  }
}
