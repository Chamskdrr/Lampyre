// SpatialGrid.js — grille spatiale centrée sur le joueur, reconstruite à chaque frame.
// Elle évite de comparer chaque arme ou chaque ennemi à tous les autres (300+ ennemis à l'écran).
export default class SpatialGrid {
  constructor(cell = 32, cols = 44, rows = 32) {
    this.cell = cell; this.cols = cols; this.rows = rows;
    this.cells = Array.from({ length: cols * rows }, () => []);
    this.used = [];                 // index des cases non vides, pour vider vite
    this.ox = 0; this.oy = 0;
  }

  // Les positions hors grille sont rabattues sur le bord : les tests de distance restent exacts.
  col(x) { const c = Math.floor((x - this.ox) / this.cell); return c < 0 ? 0 : c >= this.cols ? this.cols - 1 : c; }
  row(y) { const r = Math.floor((y - this.oy) / this.cell); return r < 0 ? 0 : r >= this.rows ? this.rows - 1 : r; }

  rebuild(list, cx, cy) {
    for (const i of this.used) this.cells[i].length = 0;
    this.used.length = 0;
    this.ox = cx - this.cols * this.cell / 2;
    this.oy = cy - this.rows * this.cell / 2;
    for (const e of list) {
      const i = this.row(e.y) * this.cols + this.col(e.x), c = this.cells[i];
      if (!c.length) this.used.push(i);
      c.push(e);
      e.cell = i;
    }
  }

  /** Appelle fn(ennemi) pour chaque ennemi actif qui touche le disque (x, y, r). */
  query(x, y, r, fn) {
    const pad = r + 16;             // 16 = marge pour le plus gros rayon d'ennemi
    const c0 = this.col(x - pad), c1 = this.col(x + pad), r0 = this.row(y - pad), r1 = this.row(y + pad);
    for (let j = r0; j <= r1; j++) for (let i = c0; i <= c1; i++) {
      const cell = this.cells[j * this.cols + i];
      for (let k = cell.length - 1; k >= 0; k--) {
        const e = cell[k];
        if (!e.active) continue;
        const dx = e.x - x, dy = e.y - y, rr = r + e.radius;
        if (dx * dx + dy * dy <= rr * rr) fn(e);
      }
    }
  }

  /** Ennemi actif le plus proche de (x, y) à moins de maxR, en ignorant les uid de `skip`. */
  nearest(x, y, maxR, skip) {
    let best = null, bestD = maxR * maxR;
    const c0 = this.col(x - maxR), c1 = this.col(x + maxR), r0 = this.row(y - maxR), r1 = this.row(y + maxR);
    for (let j = r0; j <= r1; j++) for (let i = c0; i <= c1; i++) {
      const cell = this.cells[j * this.cols + i];
      for (let k = 0; k < cell.length; k++) {
        const e = cell[k];
        if (!e.active || (skip && skip.includes(e.uid))) continue;
        const dx = e.x - x, dy = e.y - y, d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; best = e; }
      }
    }
    return best;
  }
}
