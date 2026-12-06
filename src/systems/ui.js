// ui.js — briques d'interface partagées par les scènes : texte, bouton, navigation clavier/manette/souris.
import { C } from '../config.js';
import { input } from './Input.js';
import { audio } from './AudioSystem.js';

export function label(scene, x, y, text, color = C.cream, scale = 1) {
  return scene.add.bitmapText(x, y, 'pix', String(text)).setTint(color).setScale(scale);
}

/** Secondes → "mm:ss". */
export const clock = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Change le texte seulement s'il a changé (évite de recalculer le HUD à chaque frame). */
export function setText(obj, text) {
  if (obj.text !== text) obj.setText(text);
}

/** Bouton utilisable dans une Nav : conteneur cliquable avec setFocus(on) et activate(). */
export function button(scene, x, y, w, text, onClick) {
  const bg = scene.add.rectangle(0, 0, w, 16, C.navy).setStrokeStyle(1, C.teal);
  const tx = label(scene, 0, 0, text).setOrigin(0.5);
  const b = scene.add.container(x, y, [bg, tx]).setSize(w, 16).setInteractive({ useHandCursor: true });
  b.label = tx;
  b.setFocus = on => {
    bg.setFillStyle(on ? C.crimson : C.navy).setStrokeStyle(1, on ? C.yellow : C.teal);
    tx.setTint(on ? C.yellow : C.cream);
  };
  b.activate = onClick;
  return b;
}

/**
 * Liste d'éléments navigable. Chaque élément fournit setFocus(on) et activate(), et peut fournir
 * adjust(±1) (réglage gauche/droite, pour les volumes). Clic et survol passent par les mêmes méthodes.
 */
export class Nav {
  constructor(items, { horizontal = false, onBack = null, index = 0 } = {}) {
    this.items = items; this.horizontal = horizontal; this.onBack = onBack; this.index = -1;
    items.forEach((item, i) => {
      item.on('pointerover', () => this.focus(i));
      item.on('pointerdown', () => { this.focus(i); this.activate(); });
    });
    this.focus(index, true);
  }

  focus(i, silent = false) {
    if (i === this.index) return;
    this.items[this.index]?.setFocus(false);
    this.index = i;
    this.items[i].setFocus(true);
    if (!silent) audio.sfx('move');
  }

  activate() {
    audio.sfx('select');
    this.items[this.index].activate();
  }

  /** À appeler à chaque frame par la scène tant que la liste est affichée. */
  update() {
    const n = this.items.length, item = this.items[this.index];
    const [prev, next] = this.horizontal ? ['left', 'right'] : ['up', 'down'];
    if (input.pressed(prev)) this.focus((this.index + n - 1) % n);
    else if (input.pressed(next)) this.focus((this.index + 1) % n);
    else if (input.pressed('confirm')) this.activate();
    else if (input.pressed('back')) this.onBack?.();
    else if (!this.horizontal && item.adjust) {
      if (input.pressed('left')) item.adjust(-1);
      else if (input.pressed('right')) item.adjust(1);
    }
  }
}
