// Player.js — le Veilleur : déplacement, statistiques (base + boutique + passifs), expérience.
import { PLAYER, PASSIVES, SHOP, xpForLevel } from '../config.js';
import { save } from '../systems/SaveSystem.js';

export default class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'atlas', 'player_0');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(4);
    const r = PLAYER.hitRadius;
    this.body.setCircle(r, 7 - r, 9 - r);
    this.passives = {};                    // clé → niveau
    this.level = 1; this.xp = 0; this.xpNeed = xpForLevel(1);
    this.facing = new Phaser.Math.Vector2(1, 0);
    this.invuln = 0; this.flash = 0;
    this.recalc();
    this.hp = this.maxHp;
  }

  /** Recalcule les statistiques ; à appeler après chaque passif gagné. */
  recalc() {
    const p = key => (this.passives[key] ?? 0) * PASSIVES[key].per;
    const shop = key => save.rank(key) * SHOP[key].per;
    const before = this.maxHp;
    this.maxHp = PLAYER.hp + shop('vigor') + p('heart');
    if (before && this.maxHp > before) this.hp += this.maxHp - before;   // un gain de PV max soigne d'autant
    this.speed = PLAYER.speed * (1 + p('boots') + shop('haste'));
    this.pickupRadius = PLAYER.pickupRadius * (1 + p('net'));
    this.cdMul = Math.pow(1 - PASSIVES.wick.per, this.passives.wick ?? 0);
    this.dmgMul = 1 + p('oil') + shop('might');
    this.armor = p('bark');
    this.xpMul = 1 + shop('wisdom');
    this.goldMul = 1 + shop('greed');
  }

  tick(dt, move) {
    this.body.velocity.set(move.x * this.speed, move.y * this.speed);
    if (move.x || move.y) {
      this.facing.set(move.x, move.y).normalize();
      if (move.x) this.setFlipX(move.x < 0);
      this.anims.play('player_walk', true);
    } else {
      this.anims.stop();
      this.setFrame('player_0');
    }
    if (this.flash > 0 && (this.flash -= dt) <= 0) this.clearTint();
    if (this.invuln > 0) {                 // clignote pendant l'invulnérabilité
      this.invuln -= dt;
      this.setAlpha(this.invuln > 0 && Math.floor(this.invuln * 16) % 2 ? 0.35 : 1);
    }
  }
}
