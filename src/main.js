// main.js — configuration Phaser et mise à l'échelle pixel-perfect.
import { GAME_W, GAME_H } from './config.js';
import { input } from './systems/Input.js';
import BootScene from './scenes/BootScene.js';
import GameScene from './scenes/GameScene.js';
import UIScene from './scenes/UIScene.js';
import MenuScene from './scenes/MenuScene.js';
import GameOverScene from './scenes/GameOverScene.js';
import { audio } from './systems/AudioSystem.js';

// Zoom entier le plus grand qui tient dans la fenêtre : chaque pixel du jeu fait exactement N pixels écran.
// (Sous 640x360, on réduit quand même pour rester visible.)
const fitZoom = () => {
  const fit = Math.min(window.innerWidth / GAME_W, window.innerHeight / GAME_H);
  return fit >= 1 ? Math.floor(fit) : fit;
};

const game = new Phaser.Game({
  type: Phaser.AUTO,
  width: GAME_W,
  height: GAME_H,
  backgroundColor: '#0b0f1a',
  pixelArt: true,
  scale: { mode: Phaser.Scale.NONE, zoom: fitZoom() },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } },
  scene: [BootScene, MenuScene, GameScene, UIScene, GameOverScene],
});

// Les navigateurs n'autorisent le son qu'après un geste de l'utilisateur.
for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, () => audio.unlock());

window.addEventListener('resize', () => game.scale.setZoom(fitZoom()));
game.events.on('prestep', () => input.update());

// Outils de test (console du navigateur) : `game`, et `sim(s)` qui avance la partie de s secondes sans rendu.
window.game = game;
let simClock = 0;
window.sim = (seconds = 10) => {
  for (let i = 0; i < seconds * 60; i++) game.headlessStep(simClock += 1000 / 60, 1000 / 60);
};
