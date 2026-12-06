// Pickup.js — objet au sol poolé : lueur d'XP, ambre, baie, aimant, bombe, coffre.
// `kind` est aussi le nom de la frame ('xp' choisit sa taille selon la valeur).
export default class Pickup extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'atlas', 'xp_s');
    this.setDepth(2);
  }

  drop(kind, x, y, value = 0) {
    this.enableBody(true, x, y, true, true);
    this.kind = kind; this.value = value;
    this.pull = false;        // aspiré vers le joueur
    this.pullT = 0;
    this.age = 0;
    this.setFrame(kind === 'xp' ? (value >= 10 ? 'xp_l' : value >= 3 ? 'xp_m' : 'xp_s') : kind).setScale(1);
    const a = Math.random() * Math.PI * 2, s = kind === 'chest' ? 0 : 40 + Math.random() * 50;
    this.body.velocity.set(Math.cos(a) * s, Math.sin(a) * s);   // petit saut d'apparition
    return this;
  }

  /** Renvoie true quand le joueur le ramasse. */
  tick(dt, p) {
    this.age += dt;
    const dx = p.x - this.x, dy = p.y - this.y, d2 = dx * dx + dy * dy;
    const chest = this.kind === 'chest';
    if (d2 < (chest ? 200 : 81) && this.age > 0.15) return true;
    if (!this.pull && !chest && this.age > 0.25 && d2 < p.pickupRadius * p.pickupRadius) this.pull = true;
    const v = this.body.velocity;
    if (this.pull) {
      this.pullT += dt;
      const d = Math.sqrt(d2) || 1, s = Math.min(160 + this.pullT * 500, 700);   // accélère pour toujours rattraper le joueur
      if (d < s * dt + 9) return true;          // atteint pendant cette frame (évite de le dépasser)
      v.set(dx / d * s, dy / d * s);
    } else if (v.x || v.y) {
      v.scale(Math.max(0, 1 - dt * 6));
      if (v.lengthSq() < 1) v.set(0, 0);
    }
    if (this.kind !== 'xp' && this.kind !== 'coin') this.setScale(1 + 0.12 * Math.sin(this.age * 6));   // les objets rares pulsent
    return false;
  }

  kill() { this.disableBody(true, true); }
}
