// Enemy.js — ennemi poolé. Son type (config.ENEMIES) fixe ses statistiques et son comportement :
// `ai` est le nom de la méthode appelée à chaque frame pour ajuster la vitesse (this.vx, this.vy).
import { ENEMIES, RUN, C } from '../config.js';
import { audio } from '../systems/AudioSystem.js';

let nextUid = 1;

export default class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'atlas', 'moth_0');
    this.setDepth(3);
    this.cell = 0;
  }

  /** (Ré)initialise un ennemi sorti du pool. */
  spawn(key, x, y, hpScale = 1) {
    const d = this.def = ENEMIES[key];
    this.uid = nextUid++;                     // distingue deux vies du même objet poolé
    this.enableBody(true, x, y, true, true);
    this.clearTint().setAlpha(1);
    this.play(d.frame);
    this.radius = d.radius;
    this.body.setCircle(d.radius, this.width / 2 - d.radius, this.height / 2 - d.radius);
    this.maxHp = this.hp = Math.round(d.hp * hpScale);
    this.speed = d.speed * (0.9 + Math.random() * 0.2);
    this.kx = this.ky = 0;                    // recul en cours
    this.flash = 0;
    this.orbitHit = -9;                       // dernier contact avec une luciole
    this.age = Math.random() * 6;
    this.state = 0;
    this.timer = d.shotCd ?? d.chargeCd ?? d.volleyCd ?? 0;
    this.summonT = d.summonCd ?? 0; this.spiralT = 0; this.spiralShot = 0; this.volleys = 0;   // boss final
    return this;
  }

  tick(dt, scene) {
    const p = scene.player, d = this.def;
    let dx = p.x - this.x, dy = p.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > RUN.recycleDist) return scene.spawner.relocate(this);   // distancé : il revient par un autre côté
    dx /= dist; dy /= dist;
    this.age += dt;
    this.vx = dx * this.speed;
    this.vy = dy * this.speed;
    this[d.ai]?.(dt, dist, dx, dy, scene);

    // Les ennemis d'une même case se repoussent : la horde s'étale au lieu de s'empiler.
    // shortcut: seuls 8 voisins de la même case sont testés (pas les cases voisines) ; à élargir si des tas se voient.
    if (!d.boss) {
      const cell = scene.grid.cells[this.cell];
      for (let i = 0, n = Math.min(cell.length, 8); i < n; i++) {
        const o = cell[i];
        if (o === this) continue;
        const ox = this.x - o.x, oy = this.y - o.y, min = this.radius + o.radius, dd = ox * ox + oy * oy;
        if (dd < min * min && dd > 0.01) { const k = 28 / Math.sqrt(dd); this.vx += ox * k; this.vy += oy * k; }
      }
    }
    if (this.kx || this.ky) {
      this.vx += this.kx; this.vy += this.ky;
      const keep = Math.max(0, 1 - dt * 9);
      this.kx *= keep; this.ky *= keep;
      if (Math.abs(this.kx) + Math.abs(this.ky) < 2) this.kx = this.ky = 0;
    }
    this.body.velocity.set(this.vx, this.vy);
    if (this.flash > 0 && (this.flash -= dt) <= 0) this.clearTint();
  }

  // ---- Comportements
  chase() {
    const w = this.def.wobble;                // zigzag des phalènes
    if (!w) return;
    const s = Math.sin(this.age * 5) * w;
    const vx = this.vx, vy = this.vy;
    this.vx += -vy * s; this.vy += vx * s;
  }

  // Cracheur : s'approche, puis garde ses distances en tournant autour du joueur, et crache.
  ranged(dt, dist, dx, dy, scene) {
    const d = this.def;
    if (dist < d.range * 0.7) { this.vx *= -0.6; this.vy *= -0.6; }
    else if (dist < d.range) { const vx = this.vx; this.vx = -this.vy * 0.5; this.vy = vx * 0.5; }
    if ((this.timer -= dt) <= 0 && dist < d.range * 1.6) {
      this.timer = d.shotCd * (0.8 + Math.random() * 0.4);
      scene.enemyShoot(this.x, this.y, dx * d.shotSpeed, dy * d.shotSpeed, d.shotDmg);
    }
  }

  // Grisou : fonce ; une fois tout près il s'arrête, clignote, puis explose. Le tuer avant annule l'explosion.
  exploder(dt, dist, dx, dy, scene) {
    const d = this.def;
    if (this.state === 0) {
      if (dist < d.fuseDist) { this.state = 1; this.timer = d.fuse; audio.sfx('fuse'); }
      return;
    }
    this.vx = this.vy = 0;
    this.setTintFill(Math.floor(this.timer * 20) % 2 ? 0xffffff : C.red);
    if ((this.timer -= dt) > 0) return;
    this.kill();                                // avant l'explosion, pour ne pas se compter dedans
    scene.explode(this.x, this.y, d.blastRadius, d.blastDmg, d.blastDmg);
  }

  // Goliath : marche (0), prend son élan en clignotant (1), puis charge en ligne droite (2).
  charger(dt, dist, dx, dy, scene) {
    const d = this.def;
    this.timer -= dt;
    if (this.state === 0) {
      if (this.timer <= 0 && dist < 240) { this.state = 1; this.timer = d.windup; audio.sfx('charge'); }
    } else if (this.state === 1) {
      this.vx = this.vy = 0;
      this.setTintFill(Math.floor(this.timer * 16) % 2 ? 0xffffff : C.red);
      if (this.timer <= 0) { this.state = 2; this.timer = d.chargeTime; this.cx = dx; this.cy = dy; this.clearTint(); }
    } else {
      this.vx = this.cx * d.chargeSpeed; this.vy = this.cy * d.chargeSpeed;
      scene.fx.burst(this.x, this.y + 8, d.color, 1);
      if (this.timer <= 0) { this.state = 0; this.timer = d.chargeCd; }
    }
  }

  // L'Éteignoir : avance lentement, tire des salves radiales et invoque des phalènes.
  // Sous `rageAt` de ses PV : plus rapide, salves rapprochées, et une spirale de tirs par intermittence.
  boss(dt, dist, dx, dy, scene) {
    const d = this.def, rage = this.hp < this.maxHp * d.rageAt;
    const ring = (count, fn) => { for (let i = 0; i < count; i++) fn((i + this.volleys % 2 / 2) / count * Math.PI * 2); };
    if (rage) { this.vx *= 1.5; this.vy *= 1.5; }
    if ((this.timer -= dt) <= 0) {
      this.timer = d.volleyCd * (rage ? 0.65 : 1);
      this.volleys++;                           // une salve sur deux est décalée d'un demi-pas
      ring(d.volleyCount, a => scene.enemyShoot(this.x, this.y, Math.cos(a) * d.shotSpeed, Math.sin(a) * d.shotSpeed, d.shotDmg));
    }
    if ((this.summonT -= dt) <= 0) {
      this.summonT = d.summonCd;
      ring(d.summonCount, a => scene.spawner.spawn('moth', this.x + Math.cos(a) * 40, this.y + Math.sin(a) * 40));
    }
    if (!rage) return;
    this.spiralT = (this.spiralT + dt) % d.spiralCd;
    if (this.spiralT < d.spiralTime && (this.spiralShot -= dt) <= 0) {
      this.spiralShot = 0.09;
      const a = this.age * 4.5, v = d.shotSpeed * 1.2;
      scene.enemyShoot(this.x, this.y, Math.cos(a) * v, Math.sin(a) * v, d.shotDmg);
    }
  }

  /** Applique des dégâts et un recul depuis (sx, sy) ; renvoie true si l'ennemi meurt. */
  hurt(dmg, sx, sy, knock = 60) {
    this.hp -= dmg;
    this.flash = 0.08;
    this.setTintFill(0xffffff);
    if (knock && !this.def.heavy && !this.def.boss) {
      const dx = this.x - sx, dy = this.y - sy, d = Math.hypot(dx, dy) || 1;
      this.kx = dx / d * knock; this.ky = dy / d * knock;
    }
    return this.hp <= 0;
  }

  kill() { this.disableBody(true, true); }
}
