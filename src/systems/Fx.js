// Fx.js — retours visuels : étincelles, animations ponctuelles (impact, mort, explosion), chiffres de dégâts.
// Tout est poolé : aucun objet n'est créé pendant le jeu.
import { C } from '../config.js';

export default class Fx {
  constructor(scene) {
    this.scene = scene;
    this.sparks = scene.add.particles(0, 0, 'atlas', {
      frame: 'px2', lifespan: { min: 180, max: 420 }, speed: { min: 25, max: 120 },
      alpha: { start: 1, end: 0 }, emitting: false, maxAliveParticles: 350,
    }).setDepth(6);
    this.sprites = scene.add.group({ classType: Phaser.GameObjects.Sprite, maxSize: 70 });
    this.free = []; this.live = [];
    for (let i = 0; i < 48; i++) {
      this.free.push(scene.add.bitmapText(0, 0, 'pix', '').setOrigin(0.5).setDepth(10).setVisible(false));
    }
  }

  /** Gerbe d'étincelles colorées. */
  burst(x, y, color, count = 6) {
    this.sparks.setParticleTint(color);
    this.sparks.emitParticleAt(x, y, count);
  }

  /** Joue une animation ponctuelle ('impact', 'poof', 'boom') puis rend le sprite au pool. */
  anim(key, x, y, tint, scale = 1) {
    const s = this.sprites.get(x, y, 'atlas', key + '_0');
    if (!s) return;
    s.setActive(true).setVisible(true).setDepth(6).setScale(scale).setAngle(90 * Math.floor(Math.random() * 4));
    if (tint === undefined) s.clearTint(); else s.setTint(tint);
    s.play(key);
    s.once('animationcomplete', () => s.setActive(false).setVisible(false));
  }

  /** Chiffre flottant. S'il n'y en a plus de libre, on recycle le plus ancien. */
  number(x, y, value, color = C.cream, scale = 1) {
    const t = this.free.pop() ?? this.live.shift();
    t.setText(String(value)).setTint(color).setScale(scale).setAlpha(1).setVisible(true);
    t.setPosition(x + Math.random() * 8 - 4, y);
    t.life = 0.55;
    this.live.push(t);
  }

  update(dt) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const t = this.live[i];
      t.y -= 26 * dt;
      t.life -= dt;
      if (t.life < 0.2) t.setAlpha(Math.max(0, t.life * 5));
      if (t.life <= 0) { t.setVisible(false); this.live.splice(i, 1); this.free.push(t); }
    }
  }
}
