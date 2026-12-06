// BootScene.js — génère tous les assets (pixel art, police, animations) puis lance le jeu.
import { buildAtlas, buildGround, buildVignette, ANIMS } from '../systems/Art.js';
import { buildFont } from '../systems/PixelFont.js';
import { save } from '../systems/SaveSystem.js';
import { audio } from '../systems/AudioSystem.js';

export default class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    buildAtlas(this);
    buildGround(this);
    buildVignette(this);
    buildFont(this);
    for (const [key, a] of Object.entries(ANIMS)) {
      this.anims.create({
        key, frames: a.frames.map(frame => ({ key: 'atlas', frame })), frameRate: a.rate, repeat: a.repeat ?? -1,
      });
    }
    save.load();
    audio.setVolumes(save.data.options.music / 10, save.data.options.sfx / 10);
    this.scene.start(new URLSearchParams(location.search).has('bot') ? 'Game' : 'Menu');   // ?bot : partie de test directe
  }
}
