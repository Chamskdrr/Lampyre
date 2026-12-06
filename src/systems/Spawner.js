// Spawner.js — fait arriver les ennemis selon les tables WAVES et SWARMS de config.js.
import { WAVES, SWARMS, RUN, ENEMIES, DROPS, C, enemyHpScale } from '../config.js';
import { audio } from './AudioSystem.js';

function pick(mix) {            // tirage pondéré
  let total = 0;
  for (const k in mix) total += mix[k];
  let r = Math.random() * total;
  for (const k in mix) if ((r -= mix[k]) < 0) return k;
}

export default class Spawner {
  constructor(scene) {
    this.scene = scene;
    this.acc = 0;               // temps accumulé depuis la dernière fournée
    this.swarm = 0;             // prochaine nuée de SWARMS
    this.mini = 0;              // prochain mini-boss de RUN.minibossAt
    this.chestT = Phaser.Math.Between(...DROPS.chestEvery);
    this.finalBoss = null;
  }

  update(dt) {
    const sc = this.scene, t = sc.elapsed;
    let wave = WAVES[0];
    for (const w of WAVES) if (t >= w.t) wave = w;
    this.acc += dt * (this.finalBoss ? RUN.bossSpawnFactor : 1);
    while (this.acc >= wave.every) {
      this.acc -= wave.every;
      for (let i = 0; i < wave.batch && sc.enemyList.length + i < wave.max; i++) this.spawn(pick(wave.mix), ...this.ringPoint());
    }
    while (this.swarm < SWARMS.length && t >= SWARMS[this.swarm].t) {
      const s = SWARMS[this.swarm++], p = sc.player;
      for (let i = 0; i < s.count; i++) {
        const a = i / s.count * Math.PI * 2;
        this.spawn(s.enemy, p.x + Math.cos(a) * 300, p.y + Math.sin(a) * 300);
      }
      sc.ui.banner('Une nuée se referme !', C.lilac);
    }
    if ((this.chestT -= dt) <= 0) {             // un coffre posé pas trop loin, signalé par le HUD
      this.chestT = Phaser.Math.Between(...DROPS.chestEvery);
      const a = Math.random() * Math.PI * 2, r = 200 + Math.random() * 80;
      sc.drop('chest', sc.player.x + Math.cos(a) * r, sc.player.y + Math.sin(a) * r);
    }
    if (this.mini < RUN.minibossAt.length && t >= RUN.minibossAt[this.mini]) {
      this.announce('goliath', RUN.minibossHpMul[this.mini++], 'Un Goliath de vase approche !');
    }
    if (!this.finalBoss && t >= RUN.duration) {
      this.finalBoss = this.announce('snuffer', 1, "L'Éteignoir vient souffler ta flamme !");
      audio.setMode('boss');
    }
  }

  /** Fait entrer un boss : sa barre de vie s'affiche (scene.boss), avec annonce et alarme. */
  announce(key, hpMul, text) {
    const sc = this.scene;
    sc.boss = this.spawn(key, ...this.ringPoint(), hpMul);
    sc.ui.banner(text, C.red);
    sc.cameras.main.shake(300, 0.005);
    audio.sfx('warn');
    return sc.boss;
  }

  /** Point au hasard sur l'anneau hors écran autour du joueur. */
  ringPoint() {
    const p = this.scene.player, a = Math.random() * Math.PI * 2;
    const r = RUN.spawnRing[0] + Math.random() * (RUN.spawnRing[1] - RUN.spawnRing[0]);
    return [p.x + Math.cos(a) * r, p.y + Math.sin(a) * r];
  }

  /** Fait apparaître un ennemi (null si le pool est plein). Ses PV suivent le chrono, sauf ceux des boss. */
  spawn(key, x, y, hpMul = 1) {
    const scale = ENEMIES[key].boss ? hpMul : enemyHpScale(this.scene.elapsed);
    return this.scene.enemies.get()?.spawn(key, x, y, scale) ?? null;
  }

  relocate(enemy) { enemy.body.reset(...this.ringPoint()); }
}
