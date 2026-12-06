// UIScene.js — tout ce qui s'affiche par-dessus la partie : HUD, choix de niveau, pause, annonces.
// Elle tourne en parallèle de GameScene et continue quand celle-ci est en pause.
import { GAME_W, GAME_H, C, WEAPONS, PASSIVES, RUN, MAX_LEVEL } from '../config.js';
import { input } from '../systems/Input.js';
import { audio } from '../systems/AudioSystem.js';
import { label, setText, button, Nav, clock } from '../systems/ui.js';
import { rollChoices, applyChoice } from '../systems/Upgrades.js';

const CX = GAME_W / 2;

export default class UIScene extends Phaser.Scene {
  constructor() { super('UI'); }

  create() {
    this.g = this.scene.get('Game');
    this.overlay = null;     // conteneur du panneau ouvert (choix de niveau ou pause)
    this.nav = null;
    this.paused = false;
    this.lock = 0;           // s pendant lesquelles un choix ne peut pas être validé (anti-clic réflexe)

    // Barre d'XP sur toute la largeur, niveau à droite
    this.add.rectangle(0, 0, GAME_W, 6, C.ink).setOrigin(0);
    this.xpBar = this.add.rectangle(0, 0, GAME_W, 5, C.cyan).setOrigin(0);
    this.levelText = label(this, GAME_W - 4, 8, '', C.cyan).setOrigin(1, 0);
    this.killText = label(this, GAME_W - 4, 19, '').setOrigin(1, 0);
    this.goldText = label(this, GAME_W - 4, 30, '', C.yellow).setOrigin(1, 0);

    // PV
    this.add.rectangle(4, 10, 92, 10, C.ink).setOrigin(0).setStrokeStyle(1, C.teal);
    this.hpBar = this.add.rectangle(5, 11, 90, 8, C.red).setOrigin(0);
    this.hpText = label(this, 50, 10, '').setOrigin(0.5, 0);
    this.build = this.add.container(4, 24);      // armes et passifs équipés

    this.timeText = label(this, CX, 8, '00:00', C.cream, 2).setOrigin(0.5, 0);

    // Barre de vie du boss
    this.bossName = label(this, 0, -16, '', C.lilac).setOrigin(0.5, 0);
    this.bossBar = this.add.rectangle(-150, 0, 300, 6, C.crimson).setOrigin(0, 0.5);
    this.bossBox = this.add.container(CX, GAME_H - 14, [
      this.add.rectangle(0, 0, 304, 10, C.ink).setStrokeStyle(1, C.lilac), this.bossBar, this.bossName,
    ]).setVisible(false);

    this.chestHint = this.add.image(0, 0, 'atlas', 'chest').setVisible(false);   // indique un coffre hors écran
    this.bannerText = label(this, CX, 62, '', C.yellow, 2).setOrigin(0.5).setAlpha(0);
    this.flashRect = this.add.rectangle(0, 0, GAME_W, GAME_H, 0xffffff).setOrigin(0).setAlpha(0).setDepth(50);
    this.refreshBuild();
  }

  update(time, delta) {
    const g = this.g, p = g.player;
    if (!p) return;
    this.xpBar.scaleX = Math.min(1, p.xp / p.xpNeed);
    this.hpBar.scaleX = p.hp / p.maxHp;
    this.hpBar.setFillStyle(p.hp < p.maxHp * 0.3 && Math.floor(time / 140) % 2 ? C.cream : C.red);   // clignote quand la vie est basse
    setText(this.hpText, `${Math.ceil(p.hp)}/${p.maxHp}`);
    setText(this.levelText, `Niveau ${p.level}`);
    setText(this.killText, `Tués ${g.kills}`);
    setText(this.goldText, `Ambre ${g.gold}`);
    setText(this.timeText, g.elapsed >= RUN.duration ? 'BOSS' : clock(g.elapsed));

    const boss = g.boss?.active ? g.boss : null;
    this.bossBox.setVisible(!!boss);
    if (boss) { this.bossBar.scaleX = Math.max(0, boss.hp / boss.maxHp); setText(this.bossName, boss.def.name); }
    this.pointToChest(g, p);

    if (this.lock > 0) this.lock -= delta / 1000;
    if (this.nav) {
      const nav = this.nav;
      nav.update();
      if (this.nav === nav && !this.paused) {                  // raccourcis 1/2/3 sur les cartes de niveau
        ['k1', 'k2', 'k3'].forEach((k, i) => { if (input.pressed(k)) nav.items[i]?.activate(); });
      }
    } else if (input.pressed('back') && !g.over) this.togglePause();
  }

  pointToChest(g, p) {
    let chest = null;
    for (const o of g.pickups.getChildren()) if (o.active && o.kind === 'chest') { chest = o; break; }
    const dx = chest ? chest.x - p.x : 0, dy = chest ? chest.y - p.y : 0;
    const k = Math.min(300 / Math.abs(dx), 150 / Math.abs(dy));   // < 1 : le coffre est hors écran
    this.chestHint.setVisible(!!chest && k < 1);
    if (chest && k < 1) this.chestHint.setPosition(CX + dx * k, GAME_H / 2 + dy * k).setAlpha(0.55 + 0.45 * Math.sin(g.elapsed * 8));
  }

  // ------------------------------------------------------------------ HUD
  refreshBuild() {
    const g = this.g;
    this.build.removeAll(true);
    const row = (levels, defs, y) => Object.keys(levels).forEach((key, i) => {
      const level = levels[key].level ?? levels[key], x = i * 22;
      this.build.add([
        this.add.rectangle(x + 5, y, 12, 12, C.ink, 0.7),
        this.add.image(x + 5, y, 'atlas', defs[key].icon),
        label(this, x + 13, y - 5, level, level >= MAX_LEVEL ? C.yellow : C.cream),
      ]);
    });
    row(g.weapons.owned, WEAPONS, 8);
    row(g.player.passives, PASSIVES, 22);
  }

  /** Flash plein écran (coup reçu, bombe). */
  flash(color = 0xffffff, alpha = 0.35, duration = 180) {
    this.tweens.killTweensOf(this.flashRect);
    this.flashRect.setFillStyle(color).setAlpha(alpha);
    this.tweens.add({ targets: this.flashRect, alpha: 0, duration });
  }

  /** Annonce en haut de l'écran (boss, coffre, nuée). */
  banner(text, color = C.yellow) {
    this.tweens.killTweensOf(this.bannerText);
    this.bannerText.setText(text).setTint(color).setAlpha(1);
    this.tweens.add({ targets: this.bannerText, alpha: 0, delay: 1800, duration: 500 });
  }

  // ------------------------------------------------------------------ Panneaux
  openOverlay() {
    this.overlay = this.add.container(0, 0).setDepth(20);
    this.overlay.add(this.add.rectangle(0, 0, GAME_W, GAME_H, C.ink, 0.72).setOrigin(0));
    return this.overlay;
  }

  closeOverlay() {
    this.overlay.destroy();
    this.overlay = this.nav = null;
  }

  /** Appelé par GameScene (déjà en pause) pour chaque niveau gagné. */
  showLevelUp() {
    const g = this.g, choices = rollChoices(g), o = this.openOverlay();
    audio.sfx('levelup');
    o.add(label(this, CX, 50, `Niveau ${g.player.level - g.pendingLevels + 1} !`, C.yellow, 2).setOrigin(0.5));
    o.add(label(this, CX, 72, 'Choisis une amélioration').setOrigin(0.5));
    const cards = choices.map((c, i) => this.card(CX + (i - (choices.length - 1) / 2) * 190, 180, c, i));
    o.add(cards);
    this.nav = new Nav(cards, { horizontal: true });
    this.lock = 0.35;
  }

  card(x, y, choice, i) {
    const W = 176, H = 156, isNew = choice.level === 1;
    const tag = !choice.level ? 'Bonus' : isNew ? 'Nouveau !' : `Niveau ${choice.level}`;
    const bg = this.add.rectangle(0, 0, W, H, C.navy).setStrokeStyle(1, C.teal);
    const card = this.add.container(x, y, [
      bg,
      this.add.rectangle(0, -46, 36, 36, C.ink).setStrokeStyle(1, C.teal),
      this.add.image(0, -46, 'atlas', choice.icon).setScale(3),
      label(this, 0, -14, choice.name, C.yellow).setOrigin(0.5),
      label(this, 0, -2, tag, isNew ? C.lime : C.cyan).setOrigin(0.5),
      label(this, 0, 10, choice.text).setOrigin(0.5, 0).setMaxWidth(W - 16).setCenterAlign(),
      label(this, 0, H / 2 - 11, `Touche ${i + 1}`, C.moss).setOrigin(0.5),
    ]).setSize(W, H).setInteractive({ useHandCursor: true });
    card.setFocus = on => {
      bg.setFillStyle(on ? C.slate : C.navy).setStrokeStyle(on ? 2 : 1, on ? C.yellow : C.teal);
      card.y = y - (on ? 5 : 0);
    };
    card.activate = () => this.pick(choice);
    return card;
  }

  pick(choice) {
    if (this.lock > 0) return;
    const g = this.g;
    applyChoice(g, choice);
    this.closeOverlay();
    this.refreshBuild();
    if (--g.pendingLevels > 0) this.showLevelUp();
    else this.scene.resume('Game');
  }

  togglePause() {
    if (this.paused) {
      this.paused = false;
      this.closeOverlay();
      this.scene.resume('Game');
      return;
    }
    this.paused = true;
    this.scene.pause('Game');
    const o = this.openOverlay();
    o.add(label(this, CX, 120, 'Pause', C.yellow, 3).setOrigin(0.5));
    const items = [
      button(this, CX, 176, 130, 'Reprendre', () => this.togglePause()),
      button(this, CX, 198, 130, 'Abandonner', () => this.g.quit()),
    ];
    o.add(items);
    this.nav = new Nav(items, { onBack: () => this.togglePause() });
  }
}
