// Input.js — clavier + manette, partagé par toutes les scènes.
// On écoute directement la fenêtre (et non le clavier d'une scène Phaser) : une scène en pause
// perd l'état des touches, et le joueur doit pouvoir garder sa direction pendant un choix de niveau.
// event.code désigne la touche physique : KeyW/KeyA valent Z/Q sur un clavier AZERTY, donc
// ZQSD et WASD fonctionnent tous les deux sans réglage.
const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Enter: 'confirm', NumpadEnter: 'confirm', Space: 'confirm',
  Escape: 'back', KeyP: 'back',
  Digit1: 'k1', Digit2: 'k2', Digit3: 'k3', Numpad1: 'k1', Numpad2: 'k2', Numpad3: 'k3',
};
const PAD_BUTTONS = { 0: 'confirm', 1: 'back', 9: 'back', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const DEADZONE = 0.25;

class Input {
  constructor() {
    this.down = {};      // codes de touches enfoncées
    this.state = {};     // actions actives cette frame
    this.edge = {};      // actions qui viennent d'être pressées
    this.ax = 0; this.ay = 0;
    window.addEventListener('keydown', e => {
      if (!KEYS[e.code]) return;
      this.down[e.code] = true;
      e.preventDefault();          // pas de défilement de page avec les flèches ou Espace
    });
    window.addEventListener('keyup', e => { delete this.down[e.code]; });
    window.addEventListener('blur', () => { this.down = {}; });
  }

  /** À appeler une fois par frame (main.js). */
  update() {
    const s = {};
    for (const code in this.down) s[KEYS[code]] = true;
    this.ax = this.ay = 0;
    const pad = [...(navigator.getGamepads?.() ?? [])].find(p => p && p.connected);
    if (pad) {
      for (const i in PAD_BUTTONS) if (pad.buttons[i]?.pressed) s[PAD_BUTTONS[i]] = true;
      const x = pad.axes[0] ?? 0, y = pad.axes[1] ?? 0;
      if (Math.hypot(x, y) > DEADZONE) { this.ax = x; this.ay = y; }
      if (x < -0.5) s.left = true; else if (x > 0.5) s.right = true;
      if (y < -0.5) s.up = true; else if (y > 0.5) s.down = true;
    }
    for (const a in s) this.edge[a] = !this.state[a];
    for (const a in this.edge) if (!s[a]) this.edge[a] = false;
    this.state = s;
  }

  /** Vrai uniquement la frame où l'action est pressée (menus). */
  pressed(action) { return !!this.edge[action]; }

  /** Écrit dans `out` le vecteur de déplacement, de longueur 1 au maximum. */
  move(out) {
    const s = this.state;
    let x = this.ax, y = this.ay;
    if (!x && !y) { x = (s.right ? 1 : 0) - (s.left ? 1 : 0); y = (s.down ? 1 : 0) - (s.up ? 1 : 0); }
    const len = Math.hypot(x, y);
    out.x = len > 1 ? x / len : x;
    out.y = len > 1 ? y / len : y;
    return out;
  }
}

export const input = new Input();
