// Bot.js — pilote automatique, pour tester l'équilibrage (ajouter ?bot à l'URL). Inactif en jeu normal.
// Il note 16 directions (danger des ennemis et des tirs, attrait du butin) et prend la meilleure ;
// il choisit ses améliorations au hasard. Un joueur humain construit mieux son personnage :
// si le bot gagne une partie sur deux ou trois, la partie est tendue mais gagnable.
const DIRS = Array.from({ length: 16 }, (_, i) => ({ x: Math.cos(i / 8 * Math.PI), y: Math.sin(i / 8 * Math.PI) }));

export default class Bot {
  constructor(scene, preferWeapons = false) {
    this.scene = scene;
    this.preferWeapons = preferWeapons;
    this.dx = 1; this.dy = 0;
    this.wait = 0;
    this.threats = []; this.loot = [];
  }

  move(out) {
    if (--this.wait <= 0) { this.wait = 3; this.decide(); }    // une décision toutes les 3 frames
    out.x = this.dx; out.y = this.dy;
    return out;
  }

  decide() {
    const s = this.scene, p = s.player, threats = this.threats, loot = this.loot;
    threats.length = loot.length = 0;
    s.grid.query(p.x, p.y, 140, e => threats.push(e));
    for (const b of s.enemyShots.getChildren()) if (b.active && Math.abs(b.x - p.x) < 110 && Math.abs(b.y - p.y) < 110) threats.push(b);
    for (const o of s.pickups.getChildren()) if (o.active && !o.pull && Math.abs(o.x - p.x) < 400 && Math.abs(o.y - p.y) < 400) loot.push(o);

    // Comme un joueur, il tourne autour de la horde au lieu de fuir tout droit : il repasse ainsi sur l'XP laissée derrière.
    let cx = 0, cy = 0;
    for (const e of threats) { cx += e.x - p.x; cy += e.y - p.y; }
    const cl = Math.hypot(cx, cy) || 1;
    const tx = -cy / cl, ty = cx / cl;

    let best = -Infinity, pick = DIRS[0];
    for (const d of DIRS) {
      const x = p.x + d.x * 34, y = p.y + d.y * 34;           // où il serait dans ~0,45 s
      let score = (d.x * this.dx + d.y * this.dy) * 0.15;      // légère inertie : pas de tremblement
      if (threats.length) score += (d.x * tx + d.y * ty) * 0.5;
      for (const e of threats) {
        const dx = e.x - x, dy = e.y - y, weight = e.def?.boss ? 6 : e.def ? 1 : 1.5;
        score -= weight * 900 / (dx * dx + dy * dy + 60);
      }
      for (const o of loot) {
        const value = o.kind === 'xp' ? 0.5 + o.value * 0.1 : 3;
        score += value * 60 / (Math.hypot(o.x - x, o.y - y) + 25);
      }
      if (score > best) { best = score; pick = d; }
    }
    this.dx = pick.x; this.dy = pick.y;
  }

  /** ?bot : choix au hasard (joueur brouillon). ?bot=weapons : prend une arme dès qu'il peut (joueur sensé). */
  pick(choices) {
    const weapon = choices.findIndex(c => c.kind === 'weapon');
    return this.preferWeapons && weapon >= 0 ? weapon : Math.floor(Math.random() * choices.length);
  }
}
