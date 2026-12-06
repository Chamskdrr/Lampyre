// SaveSystem.js — méta-progression et options, gardées dans localStorage.
const KEY = 'lampyre.save.v1';

export const save = {
  data: {
    gold: 0,
    shop: {},                                       // clé d'amélioration → rang acheté
    best: { score: 0, time: 0, kills: 0, wins: 0 },
    options: { music: 6, sfx: 8 },                  // volumes de 0 à 10
  },

  load() {
    try {
      const stored = JSON.parse(localStorage.getItem(KEY)) ?? {};
      if (Number.isFinite(stored.gold)) this.data.gold = stored.gold;
      for (const part of ['shop', 'best', 'options']) Object.assign(this.data[part], stored[part]);
    } catch { /* sauvegarde absente ou illisible : on garde les valeurs par défaut */ }
  },

  write() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* stockage indisponible (navigation privée) */ }
  },

  rank(key) { return this.data.shop[key] ?? 0; },
};
