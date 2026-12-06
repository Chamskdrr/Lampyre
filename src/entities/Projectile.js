// Projectile.js — projectile poolé (tirs du joueur et crachats ennemis).
export default class Projectile extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'atlas', 'dart');
    this.setDepth(5);
    this.hits = [];   // uid des ennemis déjà touchés (un projectile perforant ne touche qu'une fois chacun)
  }

  fire(frame, x, y, vx, vy, { dmg, life = 1.5, pierce = 0, bounces = 0, spin = 0, radius = 3 }) {
    this.enableBody(true, x, y, true, true);
    this.setFrame(frame);
    this.body.setCircle(radius, this.width / 2 - radius, this.height / 2 - radius);
    this.body.velocity.set(vx, vy);
    this.speed = Math.hypot(vx, vy);
    this.rotation = spin ? 0 : Math.atan2(vy, vx);
    this.dmg = dmg; this.life = life; this.pierce = pierce; this.bounces = bounces; this.spin = spin;
    this.target = null;
    this.hits.length = 0;
    return this;
  }

  /** Fait suivre une cible (l'uid détecte un ennemi mort puis réutilisé par le pool). */
  aimAt(enemy) { this.target = enemy; this.targetUid = enemy.uid; }

  tick(dt) {
    if ((this.life -= dt) <= 0) return this.kill();
    if (this.spin) this.rotation += this.spin * dt;
    const t = this.target;
    if (!t) return;
    if (!t.active || t.uid !== this.targetUid) { this.target = null; return; }
    const dx = t.x - this.x, dy = t.y - this.y, d = Math.hypot(dx, dy) || 1;
    this.body.velocity.set(dx / d * this.speed, dy / d * this.speed);
  }

  kill() { this.disableBody(true, true); }
}
