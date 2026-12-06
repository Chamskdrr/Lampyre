// GameScene.js — la partie : monde, joueur, ennemis, armes, ramassables. Le HUD vit dans UIScene.
import { GAME_W, GAME_H, C, START_WEAPON, RUN, PLAYER, DROPS, GOLD, xpForLevel, scoreOf, enemyDmgScale } from '../config.js';
import { save } from '../systems/SaveSystem.js';
import Enemy from '../entities/Enemy.js';
import Pickup from '../entities/Pickup.js';
import Spawner from '../systems/Spawner.js';
import Bot from '../systems/Bot.js';
import { rollChoices, applyChoice } from '../systems/Upgrades.js';
import { input } from '../systems/Input.js';
import { audio } from '../systems/AudioSystem.js';
import SpatialGrid from '../systems/SpatialGrid.js';
import Fx from '../systems/Fx.js';
import Weapons from '../systems/Weapons.js';
import Player from '../entities/Player.js';
import Projectile from '../entities/Projectile.js';

export default class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  create() {
    this.elapsed = 0;          // s de jeu écoulées (hors pause)
    this.kills = 0;
    this.gold = 0;
    this.over = false;
    this.boss = null;          // boss dont la barre de vie est affichée
    this.move = { x: 0, y: 0 };
    audio.setMode('game');
    this.enemyList = [];       // ennemis actifs de la frame

    // Monde infini : le sol est une texture répétée qui défile sous une caméra centrée sur le joueur.
    this.ground = this.add.tileSprite(0, 0, GAME_W, GAME_H, 'ground').setOrigin(0).setScrollFactor(0).setDepth(0);
    this.add.image(0, 0, 'vignette').setOrigin(0).setScrollFactor(0).setDepth(9);

    this.player = new Player(this, 0, 0);
    this.projectiles = this.physics.add.group({ classType: Projectile, maxSize: 140 });
    this.enemies = this.physics.add.group({ classType: Enemy, maxSize: RUN.maxEnemies });
    this.pickups = this.physics.add.group({ classType: Pickup, maxSize: DROPS.maxOrbs + 40 });
    this.overflowXp = 0;       // XP des lueurs non créées quand il y en a trop ; rendue au prochain ramassage
    this.pendingLevels = 0;    // niveaux gagnés en attente d'un choix
    this.spawner = new Spawner(this);
    this.physics.add.overlap(this.projectiles, this.enemies, this.onProjectileHit, null, this);
    this.physics.add.overlap(this.player, this.enemies, this.onTouch, null, this);
    this.enemyShots = this.physics.add.group({ classType: Projectile, maxSize: 160 });
    this.physics.add.overlap(this.player, this.enemyShots, this.onShotHit, null, this);

    this.grid = new SpatialGrid();
    this.fx = new Fx(this);
    this.weapons = new Weapons(this);
    this.weapons.add(START_WEAPON);
    const bot = new URLSearchParams(location.search).get('bot');      // pilote automatique de test (voir Bot.js)
    this.bot = bot === null ? null : new Bot(this, bot === 'weapons');

    this.scene.launch('UI');
    this.ui = this.scene.get('UI');
    this.time.delayedCall(500, () => this.ui.banner("Tiens jusqu'à l'aube !"));

    // Lucioles d'ambiance qui dérivent autour du joueur.
    this.ambient = this.add.particles(0, 0, 'atlas', {
      frame: 'px1', tint: C.lime, lifespan: 3500, frequency: 160, speed: { min: 3, max: 10 },
      alpha: { start: 0.9, end: 0 }, emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-340, -200, 680, 400) },
    }).setDepth(8);

    // La caméra est recalée après la physique : sol et sprites restent alignés au pixel près.
    this.events.on('postupdate', this.syncCamera, this);
    this.events.once('shutdown', () => this.events.off('postupdate', this.syncCamera, this));
    this.syncCamera();
  }

  syncCamera() {
    const x = Math.round(this.player.x) - GAME_W / 2, y = Math.round(this.player.y) - GAME_H / 2;
    this.cameras.main.setScroll(x, y);
    this.ground.setTilePosition(x, y);
    this.weapons.follow(this.player);
    this.ambient.setPosition(this.player.x, this.player.y);
  }

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    const player = this.player, list = this.enemyList;
    this.fx.update(dt);
    if (this.over) { player.body.velocity.set(0, 0); return; }
    this.elapsed += dt;
    audio.intensity = Math.min(1, this.elapsed / RUN.duration);   // la musique s'étoffe avec le chrono

    player.tick(dt, this.bot ? this.bot.move(this.move) : input.move(this.move));
    list.length = 0;
    for (const e of this.enemies.getChildren()) if (e.active) list.push(e);
    this.grid.rebuild(list, player.x, player.y);
    this.spawner.update(dt);
    for (const e of list) if (e.active) e.tick(dt, this);
    this.weapons.update(dt);
    for (const p of this.projectiles.getChildren()) if (p.active) p.tick(dt);
    for (const s of this.enemyShots.getChildren()) if (s.active) s.tick(dt);
    for (const o of this.pickups.getChildren()) if (o.active && o.tick(dt, player)) this.collect(o);
    if (this.pendingLevels > 0 && !this.over) this.levelUp();
  }

  /** Met la partie en pause et laisse UIScene proposer un choix par niveau gagné. */
  levelUp() {
    this.fx.burst(this.player.x, this.player.y, C.cyan, 24);
    this.ui.flash(C.cyan, 0.25);
    if (!this.bot) {
      this.scene.pause();
      this.ui.showLevelUp();
      return;
    }
    for (; this.pendingLevels > 0; this.pendingLevels--) {
      const choices = rollChoices(this);
      applyChoice(this, choices[this.bot.pick(choices)]);
    }
    this.ui.refreshBuild();
  }

  /** Abandon depuis le menu pause : compte comme une défaite (l'ambre ramassé est gardé). */
  quit() {
    this.showResult(this.finish(false));
  }

  // ------------------------------------------------------------------ Combat
  onProjectileHit(p, e) {
    if (!p.active || !e.active || p.hits.includes(e.uid)) return;
    p.hits.push(e.uid);
    this.fx.anim('impact', p.x, p.y);
    this.damageEnemy(e, p.dmg, p.x - p.body.velocity.x, p.y - p.body.velocity.y);   // recul dans le sens du tir
    if (p.bounces > 0) {                       // ricochet : repart vers l'ennemi le plus proche pas encore touché
      p.bounces--;
      const next = this.grid.nearest(e.x, e.y, 150, p.hits);
      if (next) p.aimAt(next); else p.target = null;
    } else if (p.pierce > 0) p.pierce--;
    else p.kill();
  }

  /** Dégâts d'une arme du joueur sur un ennemi : chiffre flottant, flash, recul, mort éventuelle. */
  damageEnemy(e, base, sx, sy, knock) {
    if (!e.active) return;
    const dmg = Math.max(1, Math.round(base * this.player.dmgMul));
    this.fx.number(e.x, e.y - e.radius - 4, dmg, dmg >= 30 ? C.yellow : C.cream);
    audio.sfx('hit');
    if (e.hurt(dmg, sx, sy, knock)) this.killEnemy(e);
  }

  killEnemy(e) {
    const d = e.def;
    this.kills++;
    this.fx.anim('poof', e.x, e.y, d.color, d.boss ? 4 : e.radius > 6 ? 2 : 1);
    this.fx.burst(e.x, e.y, d.color, d.boss ? 30 : 5);
    audio.sfx('kill');
    if (d.xp) this.dropXp(e.x, e.y, d.xp);
    if (Math.random() < DROPS.coin) this.drop('coin', e.x, e.y, 1);
    const roll = Math.random();                  // objets rares : un seul tirage, donc jamais deux sur le même ennemi
    if (roll < DROPS.heal) this.drop('heal', e.x, e.y);
    else if (roll < DROPS.heal + DROPS.magnet) this.drop('magnet', e.x, e.y);
    else if (roll < DROPS.heal + DROPS.magnet + DROPS.bomb) this.drop('bomb', e.x, e.y);
    e.kill();
    for (let i = 0; i < (d.splitCount ?? 0); i++) {        // la Grappe éclate en Grappillons projetés autour
      const a = Math.random() * Math.PI * 2;
      const child = this.spawner.spawn(d.splitInto, e.x + Math.cos(a) * 5, e.y + Math.sin(a) * 5);
      if (child) { child.kx = Math.cos(a) * 110; child.ky = Math.sin(a) * 110; }
    }
    if (!d.boss) return;
    if (this.boss === e) this.boss = null;
    this.cameras.main.shake(350, 0.012);
    this.ui.flash(0xffffff, 0.5, 400);
    if (d.boss === 'mini') this.drop('chest', e.x, e.y);
    else this.endRun(true);                    // l'Éteignoir est vaincu : victoire
  }

  /** Explosion de zone : blesse les ennemis du disque, et le joueur si playerDmg est donné (Grisou). */
  explode(x, y, radius, dmg, playerDmg = 0) {
    this.fx.anim('boom', x, y, undefined, radius / 22);
    this.fx.burst(x, y, C.orange, 10);
    this.cameras.main.shake(90, 0.004);
    audio.sfx('boom');
    this.grid.query(x, y, radius, e => this.damageEnemy(e, dmg, x, y, 120));
    if (playerDmg && Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y) < radius) this.hurtPlayer(playerDmg);
  }

  enemyShoot(x, y, vx, vy, dmg) {
    if (this.enemyShots.get()?.fire('spit', x, y, vx, vy, { dmg, life: 4, spin: 6 })) audio.sfx('spit');
  }

  onShotHit(player, shot) {
    if (!shot.active) return;
    this.hurtPlayer(shot.dmg);
    shot.kill();
  }

  onTouch(player, e) {
    if (e.def.dmg) this.hurtPlayer(e.def.dmg);
  }

  /** Coup reçu : `amount` grandit avec le chrono, l'armure le réduit, puis invulnérabilité brève. */
  hurtPlayer(amount) {
    const p = this.player;
    if (p.invuln > 0 || this.over) return;
    const dmg = Math.max(1, Math.round(amount * enemyDmgScale(this.elapsed) - p.armor));
    p.hp = Math.max(0, p.hp - dmg);
    p.invuln = PLAYER.iframes;
    p.flash = 0.1;
    p.setTintFill(0xffffff);
    this.fx.number(p.x, p.y - 14, dmg, C.red);
    this.fx.burst(p.x, p.y, C.red, 8);
    this.cameras.main.shake(120, 0.006);
    this.ui.flash();
    audio.sfx('hurt');
    if (p.hp <= 0) this.endRun(false);
  }

  // ------------------------------------------------------------------ Ramassables et expérience
  drop(kind, x, y, value) {
    return this.pickups.get()?.drop(kind, x, y, value);
  }

  dropXp(x, y, value) {
    if (this.pickups.countActive() >= DROPS.maxOrbs) this.overflowXp += value;
    else this.drop('xp', x, y, value);
  }

  collect(o) {
    if (o.kind === 'xp') {
      this.gainXp(o.value + this.overflowXp);
      this.overflowXp = 0;
      audio.sfx('xp');
    } else if (o.kind === 'coin') {
      this.gold += o.value;
      audio.sfx('coin');
    } else if (o.kind === 'heal') {
      const p = this.player, heal = Math.round(p.maxHp * DROPS.healPart);
      p.hp = Math.min(p.maxHp, p.hp + heal);
      this.fx.number(p.x, p.y - 14, `+${heal}`, C.lime);
      this.fx.burst(p.x, p.y, C.lime, 14);
      audio.sfx('heal');
    } else if (o.kind === 'magnet') {            // toutes les lueurs et l'ambre de la carte filent vers le joueur
      for (const q of this.pickups.getChildren()) if (q.active && (q.kind === 'xp' || q.kind === 'coin')) q.pull = true;
      this.fx.burst(o.x, o.y, C.cyan, 20);
      audio.sfx('magnet');
    } else if (o.kind === 'bomb') this.bomb();
    else if (o.kind === 'chest') this.openChest();
    o.kill();
  }

  /** Graine de foudre : tue tout ce qui est à l'écran (les boss encaissent de gros dégâts) et efface les tirs. */
  bomb() {
    const p = this.player;
    this.ui.flash(0xffffff, 0.8, 500);
    this.cameras.main.shake(400, 0.012);
    audio.sfx('bomb');
    for (const e of this.enemyList) {
      if (!e.active || Math.abs(e.x - p.x) > GAME_W / 2 + 20 || Math.abs(e.y - p.y) > GAME_H / 2 + 20) continue;
      if (e.def.boss) this.damageEnemy(e, DROPS.bombBossDmg, e.x, e.y, 0);
      else this.killEnemy(e);
    }
    for (const s of this.enemyShots.getChildren()) if (s.active) s.kill();
  }

  /** Coffre : une amélioration gratuite (une arme en priorité) et de l'ambre. */
  openChest() {
    const p = this.player, choice = rollChoices(this, 1)[0], gold = Phaser.Math.Between(...DROPS.chestGold);
    applyChoice(this, choice);
    this.gold += gold;
    this.ui.refreshBuild();
    this.ui.banner(`Coffre : ${choice.name}${choice.level > 1 ? ` niv. ${choice.level}` : ''}  +${gold} ambre`);
    this.ui.flash(C.yellow, 0.3, 300);
    this.fx.burst(p.x, p.y, C.yellow, 30);
    audio.sfx('chest');
  }

  gainXp(value) {
    const p = this.player;
    p.xp += value * p.xpMul;
    while (p.xp >= p.xpNeed) {
      p.xp -= p.xpNeed;
      p.level++;
      p.xpNeed = xpForLevel(p.level);
      this.pendingLevels++;
    }
  }

  // ------------------------------------------------------------------ Fin de partie
  endRun(victory) {
    if (this.over) return;
    const p = this.player, result = this.finish(victory);
    this.physics.pause();
    audio.setMode('off');
    audio.sfx(victory ? 'victory' : 'death');
    for (const s of this.enemyShots.getChildren()) if (s.active) s.kill();
    if (victory) {                               // la nuit se dissipe : tout ce qui reste s'évapore
      for (const e of this.enemyList) if (e.active) { this.fx.anim('poof', e.x, e.y, e.def.color); e.kill(); }
    } else {
      p.setVisible(false);
      this.fx.anim('boom', p.x, p.y, undefined, 1.5);
      this.fx.burst(p.x, p.y, C.yellow, 40);
    }
    this.time.delayedCall(victory ? 2600 : 1700, () => this.showResult(result));
  }

  /** Clôt la partie : calcule le résultat, crédite l'ambre et met à jour les records sauvegardés. */
  finish(victory) {
    this.over = true;
    const p = this.player, best = save.data.best;
    const bonus = Math.floor(this.elapsed / 60) * GOLD.perMinute + (victory ? GOLD.victory : 0);
    const result = { victory, time: this.elapsed, kills: this.kills, level: p.level, gold: Math.round((this.gold + bonus) * p.goldMul) };
    result.score = scoreOf(result);
    result.record = result.score > best.score;
    best.score = Math.max(best.score, result.score);
    best.time = Math.max(best.time, result.time);
    best.kills = Math.max(best.kills, result.kills);
    if (victory) best.wins++;
    save.data.gold += result.gold;
    save.write();
    return this.result = result;
  }

  showResult(result) {
    this.scene.stop('UI');
    this.scene.start('GameOver', result);
  }

  /** Tire un projectile du joueur (pris dans le pool ; ignoré si le pool est plein). */
  shoot(frame, x, y, vx, vy, opts) {
    return this.projectiles.get()?.fire(frame, x, y, vx, vy, opts);
  }
}
