// MenuScene.js — menu principal et ses pages : atelier (boutique permanente), contrôles, options.
import { GAME_W, GAME_H, C, SHOP, shopCost } from '../config.js';
import { audio } from '../systems/AudioSystem.js';
import { save } from '../systems/SaveSystem.js';
import { label, button, Nav, clock } from '../systems/ui.js';

const CX = GAME_W / 2;

export default class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    this.ground = this.add.tileSprite(0, 0, GAME_W, GAME_H, 'ground').setOrigin(0);
    this.add.image(0, 0, 'vignette').setOrigin(0);
    audio.setMode('menu');
    this.show('main');
  }

  update(time, delta) {
    this.ground.tilePositionX += delta * 0.006;
    this.nav.update();
  }

  /** Remplace la page affichée ; chaque page remplit le conteneur et renvoie sa navigation. */
  show(page, index = 0) {
    this.page?.destroy();
    this.page = this.add.container(0, 0);
    this.nav = this[page](this.page, index);
  }

  back(y, index) {
    return button(this, CX, y, 140, 'Retour', () => this.show('main', index));
  }

  main(c, index) {
    const best = save.data.best;
    const items = [
      button(this, CX, 168, 150, 'Jouer', () => this.scene.start('Game')),
      button(this, CX, 190, 150, "L'atelier", () => this.show('shop')),
      button(this, CX, 212, 150, 'Contrôles', () => this.show('controls')),
      button(this, CX, 234, 150, 'Options', () => this.show('options')),
    ];
    c.add([
      label(this, CX, 62, 'LAMPYRE', C.yellow, 6).setOrigin(0.5),
      label(this, CX, 98, 'La nuit des tourbières').setOrigin(0.5),
      this.add.sprite(CX, 130, 'atlas').setScale(2).play('player_walk'),
      this.add.sprite(CX - 46, 124, 'atlas').play('moth'),
      this.add.sprite(CX + 46, 134, 'atlas').play('moth'),
      label(this, 8, GAME_H - 28, `Meilleur score : ${best.score}`, C.cyan),
      label(this, 8, GAME_H - 16, `Record de survie : ${clock(best.time)}   Victoires : ${best.wins}`, C.moss),
      label(this, GAME_W - 8, GAME_H - 16, `Ambre : ${save.data.gold}`, C.yellow).setOrigin(1, 0),
      ...items,
    ]);
    return new Nav(items, { index });
  }

  // ---- Atelier : l'ambre gagné en partie achète des bonus permanents.
  shop(c, index) {
    const items = Object.entries(SHOP).map(([key, item], i) => {
      const rank = save.rank(key);
      const price = rank >= item.max ? ' MAX' : String(shopCost(item, rank)).padStart(4);
      const text = `${item.name.padEnd(9)} ${'*'.repeat(rank).padEnd(item.max, '-')}  ${item.txt.padEnd(18)} ${price}`;
      return button(this, CX, 100 + i * 24, 280, text, () => this.buy(key, i));
    });
    items.push(this.back(100 + items.length * 24 + 10, 1));
    c.add([
      label(this, CX, 34, "L'atelier du lampiste", C.yellow, 2).setOrigin(0.5),
      label(this, CX, 58, `Ambre : ${save.data.gold}`, C.yellow).setOrigin(0.5),
      label(this, CX, 72, 'Bonus permanents, valables à chaque partie', C.moss).setOrigin(0.5),
      ...items,
    ]);
    return new Nav(items, { index, onBack: () => this.show('main', 1) });
  }

  buy(key, i) {
    const item = SHOP[key], rank = save.rank(key), cost = shopCost(item, rank);
    if (rank >= item.max || save.data.gold < cost) return audio.sfx('deny');
    save.data.gold -= cost;
    save.data.shop[key] = rank + 1;
    save.write();
    audio.sfx('coin');
    this.show('shop', i);
  }

  controls(c) {
    const lines = [
      ['Se déplacer', 'ZQSD, WASD ou flèches / stick gauche'],
      ['Attaquer', 'Automatique : les armes tirent seules'],
      ['Pause', 'Échap ou P / bouton Start'],
      ['Choisir', 'Flèches + Entrée, touches 1 2 3, ou clic'],
      ['Objectif', "Tenir 10 minutes, puis vaincre l'Éteignoir"],
    ];
    const back = this.back(250, 2);
    c.add([label(this, CX, 40, 'Contrôles', C.yellow, 2).setOrigin(0.5), back]);
    lines.forEach(([name, text], i) => c.add([
      label(this, 150, 90 + i * 24, name, C.cyan),
      label(this, 240, 90 + i * 24, text),
    ]));
    return new Nav([back], { onBack: () => this.show('main', 2) });
  }

  options(c) {
    const o = save.data.options;
    const volume = (y, name, key) => {
      const b = button(this, CX, y, 220, '', () => b.adjust(o[key] >= 10 ? -10 : 1));   // Entrée / clic : +1, puis retour à 0
      const draw = () => b.label.setText(`${name.padEnd(8)} < ${'='.repeat(o[key]).padEnd(10, '-')} >`);
      b.adjust = dir => {
        o[key] = Phaser.Math.Clamp(o[key] + dir, 0, 10);
        save.write();
        audio.setVolumes(o.music / 10, o.sfx / 10);
        audio.sfx('move');
        draw();
      };
      draw();
      return b;
    };
    const items = [volume(120, 'Musique', 'music'), volume(144, 'Effets', 'sfx'), this.back(190, 3)];
    c.add([
      label(this, CX, 40, 'Options', C.yellow, 2).setOrigin(0.5),
      label(this, CX, 88, 'Gauche / droite pour régler', C.moss).setOrigin(0.5),
      ...items,
    ]);
    return new Nav(items, { onBack: () => this.show('main', 3) });
  }
}
