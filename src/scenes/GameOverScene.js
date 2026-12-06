// GameOverScene.js — écran de fin (défaite ou victoire) avec les statistiques de la partie.
import { GAME_W, GAME_H, C } from '../config.js';
import { audio } from '../systems/AudioSystem.js';
import { label, button, Nav, clock } from '../systems/ui.js';

const CX = GAME_W / 2;

export default class GameOverScene extends Phaser.Scene {
  constructor() { super('GameOver'); }

  /** result = { victory, time, kills, level, gold, score, record } (voir GameScene.finish). */
  create(result) {
    this.add.tileSprite(0, 0, GAME_W, GAME_H, 'ground').setOrigin(0);
    this.add.image(0, 0, 'vignette').setOrigin(0);
    this.add.rectangle(0, 0, GAME_W, GAME_H, C.ink, 0.55).setOrigin(0);
    audio.setMode('menu');

    const win = result.victory;
    label(this, CX, 52, win ? "L'aube se lève !" : "Ta flamme s'éteint...", win ? C.yellow : C.red, 3).setOrigin(0.5);
    label(this, CX, 84, win ? "L'Éteignoir est vaincu, le marais respire." : 'La nuit reprend la tourbière.').setOrigin(0.5);

    const stats = [
      ['Temps', clock(result.time)],
      ['Ennemis tués', result.kills],
      ['Niveau atteint', result.level],
      ['Ambre gagné', `+${result.gold}`],
      ['Score', result.score],
    ];
    stats.forEach(([name, value], i) => {
      label(this, CX - 90, 116 + i * 16, name, C.cyan);
      label(this, CX + 90, 116 + i * 16, value, i === 3 ? C.yellow : C.cream).setOrigin(1, 0);
    });
    if (result.record) label(this, CX, 206, 'Nouveau record !', C.lime, 2).setOrigin(0.5);

    this.nav = new Nav([
      button(this, CX, 250, 150, 'Rejouer', () => this.scene.start('Game')),
      button(this, CX, 272, 150, 'Menu', () => this.scene.start('Menu')),
    ]);
  }

  update() { this.nav.update(); }
}
