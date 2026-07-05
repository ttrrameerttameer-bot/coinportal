/* =========================================================================
   COIN PORTAL — script.js
   A complete browser clicker game (vanilla JS, no frameworks).
   Organized into clearly commented modules. Search for "==== " headers
   to jump between sections.
   ========================================================================= */

/* ============================== UTILITIES ============================== */
const Util = {
  rand(min, max) { return Math.random() * (max - min) + min; },
  randInt(min, max) { return Math.floor(this.rand(min, max + 1)); },
  choice(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
  weightedChoice(entries) {
    // entries: [{value, weight}]
    const total = entries.reduce((s, e) => s + e.weight, 0);
    let r = Math.random() * total;
    for (const e of entries) {
      if (r < e.weight) return e.value;
      r -= e.weight;
    }
    return entries[entries.length - 1].value;
  },
  uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); },
  clamp(v, min, max) { return Math.max(min, Math.min(max, v)); },
  formatNumber(n) {
    n = Math.floor(n);
    if (n < 1000) return String(n);
    const units = ['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];
    let unitIndex = -1;
    let val = n;
    while (val >= 1000 && unitIndex < units.length - 1) {
      val /= 1000;
      unitIndex++;
    }
    return val.toFixed(val < 10 ? 2 : val < 100 ? 1 : 0) + units[unitIndex];
  },
  simpleHash(str) {
    // Not cryptographic - just enough to avoid storing raw passwords in plaintext.
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) + hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return String(hash);
  },
  todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  },
  weekKey() {
    const d = new Date();
    const onejan = new Date(d.getFullYear(), 0, 1);
    const week = Math.ceil((((d - onejan) / 86400000) + onejan.getDay() + 1) / 7);
    return `${d.getFullYear()}-W${week}`;
  }
};

/* ============================== GAME DATA ============================== */
const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'secret'];
const RARITY_COLOR = {
  common: '#9aa1b0', uncommon: '#4ade80', rare: '#38bdf8',
  epic: '#a78bfa', legendary: '#ffb020', mythic: '#ff4d6d', secret: '#ff5fae'
};
const RARITY_UNLOCK_PRESTIGE = { common: 0, uncommon: 0, rare: 0, epic: 0, legendary: 0, mythic: 3, secret: 6 };

const SHOP_NAME_POOL = {
  common: ['Rusty Coin Charm', 'Old Sneakers', 'Tin Whistle', 'Chalk Piece', 'Paperclip Ring'],
  uncommon: ['Lucky Marble', 'Copper Amulet', 'Springy Boots', 'Glow Sticker', 'Tiny Compass'],
  rare: ['Sapphire Pendant', 'Turbo Gloves', 'Silver Whistle', 'Storm Bandana', 'Focus Lens'],
  epic: ['Phoenix Feather', 'Void Gauntlet', 'Crystal Core', 'Starlight Cloak', 'Quantum Dice'],
  legendary: ['Dragon Fang Ring', 'Golden Portal Key', 'Titan Gauntlets', 'Sun Shard', 'Infinity Coin'],
  mythic: ['Reality Fracture', 'Chrono Core', 'Abyssal Crown', 'Nova Heart', 'Eclipse Blade'],
  secret: ['??? Fragment', 'Forbidden Sigil', 'Origin Spark']
};

const BONUS_TYPES = [
  { type: 'clickFlat', label: 'Coin/Click', icon: '⚡' },
  { type: 'autoClick', label: 'Auto Click', icon: '🤖' },
  { type: 'autoSpeed', label: 'Faster Auto', icon: '⏱️' },
  { type: 'luck', label: 'Luck Boost', icon: '🍀' },
  { type: 'xp', label: 'XP Boost', icon: '✨' }
];

const RARITY_BONUS_RANGE = {
  // [min,max] value ranges per bonus type, scaled by rarity
  common: { clickFlat: [1, 1], autoClick: [1, 1], autoSpeed: [10, 30], luck: [1, 2], xp: [1, 2] },
  uncommon: { clickFlat: [2, 5], autoClick: [2, 3], autoSpeed: [20, 50], luck: [2, 4], xp: [2, 4] },
  rare: { clickFlat: [5, 10], autoClick: [3, 6], autoSpeed: [40, 80], luck: [4, 7], xp: [4, 7] },
  epic: { clickFlat: [10, 25], autoClick: [6, 12], autoSpeed: [60, 100], luck: [6, 10], xp: [6, 10] },
  legendary: { clickFlat: [25, 50], autoClick: [12, 20], autoSpeed: [80, 140], luck: [10, 15], xp: [10, 15] },
  mythic: { clickFlat: [50, 100], autoClick: [20, 35], autoSpeed: [100, 180], luck: [15, 25], xp: [15, 25] },
  secret: { clickFlat: [100, 250], autoClick: [35, 60], autoSpeed: [150, 220], luck: [25, 40], xp: [25, 40] }
};

const RARITY_BASE_PRICE = {
  common: 15, uncommon: 60, rare: 220, epic: 900, legendary: 4000, mythic: 20000, secret: 100000
};

const PET_POOL = [
  { id: 'p_mouse', name: 'Pocket Mouse', emoji: '🐭', rarity: 'common', bonusType: 'clickFlat', bonusValue: 1 },
  { id: 'p_frog', name: 'Lily Frog', emoji: '🐸', rarity: 'common', bonusType: 'autoClick', bonusValue: 1 },
  { id: 'p_cat', name: 'Alley Cat', emoji: '🐱', rarity: 'uncommon', bonusType: 'clickFlat', bonusValue: 3 },
  { id: 'p_owl', name: 'Night Owl', emoji: '🦉', rarity: 'uncommon', bonusType: 'luck', bonusValue: 3 },
  { id: 'p_fox', name: 'Ember Fox', emoji: '🦊', rarity: 'rare', bonusType: 'clickFlat', bonusValue: 8 },
  { id: 'p_wolf', name: 'Frost Wolf', emoji: '🐺', rarity: 'rare', bonusType: 'autoClick', bonusValue: 5 },
  { id: 'p_dragonb', name: 'Baby Dragon', emoji: '🐲', rarity: 'epic', bonusType: 'clickFlat', bonusValue: 18 },
  { id: 'p_unicorn', name: 'Star Unicorn', emoji: '🦄', rarity: 'epic', bonusType: 'xp', bonusValue: 10 },
  { id: 'p_phoenix', name: 'Phoenix', emoji: '🔥', rarity: 'legendary', bonusType: 'clickFlat', bonusValue: 40 },
  { id: 'p_griffin', name: 'Sky Griffin', emoji: '🦅', rarity: 'legendary', bonusType: 'autoClick', bonusValue: 18 },
  { id: 'p_kraken', name: 'Mini Kraken', emoji: '🐙', rarity: 'mythic', bonusType: 'clickFlat', bonusValue: 90 },
  { id: 'p_voidcat', name: 'Void Cat', emoji: '🐈‍⬛', rarity: 'mythic', bonusType: 'luck', bonusValue: 20 },
  { id: 'p_glitch', name: 'Glitch Sprite', emoji: '👾', rarity: 'secret', bonusType: 'clickFlat', bonusValue: 200 }
];

const DAILY_QUEST_POOL = [
  { id: 'dq_click100', label: 'Click 100 times', stat: 'sessionClicks', target: 100, rewardCoins: 500 },
  { id: 'dq_click500', label: 'Click 500 times', stat: 'sessionClicks', target: 500, rewardCoins: 2000 },
  { id: 'dq_earn5000', label: 'Earn 5,000 Coins', stat: 'sessionCoinsEarned', target: 5000, rewardCoins: 1000 },
  { id: 'dq_earn10000', label: 'Earn 10,000 Coins', stat: 'sessionCoinsEarned', target: 10000, rewardCoins: 2500, rewardTokens: 1 },
  { id: 'dq_buy3', label: 'Buy 3 shop items', stat: 'sessionPurchases', target: 3, rewardCoins: 800 }
];
const WEEKLY_QUEST_POOL = [
  { id: 'wq_pets5', label: 'Buy or obtain 5 Pets', stat: 'sessionPetsObtained', target: 5, rewardCoins: 5000, rewardTokens: 2 },
  { id: 'wq_level10', label: 'Gain 10 Levels', stat: 'sessionLevelsGained', target: 10, rewardCoins: 8000, rewardTokens: 2 },
  { id: 'wq_earn100k', label: 'Earn 100,000 Coins', stat: 'sessionCoinsEarned', target: 100000, rewardCoins: 15000, rewardTokens: 3 }
];
const PERMANENT_QUEST_POOL = [
  { id: 'pq_level20', label: 'Reach Level 20', check: p => p.level >= 20, rewardCoins: 3000, rewardTokens: 1 },
  { id: 'pq_prestige1', label: 'Prestige once', check: p => p.prestige >= 1, rewardCoins: 5000, rewardTokens: 2 },
  { id: 'pq_pets10', label: 'Own 10 Pets', check: p => p.pets.owned.length >= 10, rewardCoins: 6000, rewardTokens: 2 },
  { id: 'pq_purchases25', label: 'Buy 25 Shop Items', check: p => p.stats.totalShopPurchases >= 25, rewardCoins: 4000, rewardTokens: 1 }
];

const ACHIEVEMENTS = [
  { id: 'a_firstclick', label: 'First Click', icon: '👆', check: p => p.stats.totalClicks >= 1, rewardCoins: 50 },
  { id: 'a_coins100', label: '100 Coins', icon: '🪙', check: p => p.stats.totalCoinsEarned >= 100, rewardCoins: 50 },
  { id: 'a_coins1000', label: '1,000 Coins', icon: '💰', check: p => p.stats.totalCoinsEarned >= 1000, rewardCoins: 200 },
  { id: 'a_coins10000', label: '10,000 Coins', icon: '💎', check: p => p.stats.totalCoinsEarned >= 10000, rewardCoins: 1000 },
  { id: 'a_firstpet', label: 'First Pet', icon: '🐾', check: p => p.pets.owned.length >= 1, rewardCoins: 300 },
  { id: 'a_legpet', label: 'Legendary Pet', icon: '🌟', check: p => p.pets.owned.some(pt => pt.rarity === 'legendary' || pt.rarity === 'mythic' || pt.rarity === 'secret'), rewardCoins: 1500 },
  { id: 'a_prestige1', label: 'Prestige', icon: '💠', check: p => p.prestige >= 1, rewardCoins: 2000 },
  { id: 'a_level10', label: 'Level 10', icon: '🔟', check: p => p.level >= 10, rewardCoins: 500 },
  { id: 'a_level50', label: 'Level 50', icon: '🏅', check: p => p.level >= 50, rewardCoins: 5000 },
  { id: 'a_level100', label: 'Level 100', icon: '👑', check: p => p.level >= 100, rewardCoins: 20000 }
];

const PRESTIGE_SHOP_ITEMS = [
  { id: 'ps_coinmult', label: 'Coin Multiplier', desc: '+5% all income per level', icon: '💹', maxLevel: 50, baseCost: 3 },
  { id: 'ps_luck', label: 'Permanent Luck', desc: '+2% rare item odds per level', icon: '🍀', maxLevel: 30, baseCost: 2 },
  { id: 'ps_xp', label: 'Permanent XP', desc: '+5% XP gain per level', icon: '✨', maxLevel: 30, baseCost: 2 },
  { id: 'ps_autoclick', label: 'Permanent Auto Click', desc: '+2 coins/sec per level', icon: '🤖', maxLevel: 40, baseCost: 3 },
  { id: 'ps_discount', label: 'Cheaper Shop', desc: '-2% shop prices per level', icon: '🏷️', maxLevel: 15, baseCost: 4 },
  { id: 'ps_refresh', label: 'Better Shop Refresh', desc: 'Shop refreshes faster', icon: '🔄', maxLevel: 10, baseCost: 5 },
  { id: 'ps_petluck', label: 'Pet Luck', desc: '+3% chance for rare pet drops', icon: '🎯', maxLevel: 20, baseCost: 3 }
];

const SPIN_REWARDS = [
  { label: '+200 Coins', weight: 30, apply: p => giveCoins(p, 200) },
  { label: '+1,000 Coins', weight: 20, apply: p => giveCoins(p, 1000) },
  { label: '+1 Prestige Token', weight: 10, apply: p => { p.prestigeTokens += 1; } },
  { label: '+5 Coins/Click Boost', weight: 15, apply: p => { p.flatClickBonus += 5; } },
  { label: 'Random Pet', weight: 15, apply: p => obtainRandomPet(p, 'common') },
  { label: 'Rare Item Bundle', weight: 8, apply: p => { p.flatClickBonus += 15; giveCoins(p, 500); } },
  { label: 'Jackpot! +10,000 Coins', weight: 2, apply: p => giveCoins(p, 10000) }
];

/* ============================== PERSISTENCE ============================= */
const Store = {
  ACCOUNTS_KEY: 'cp_accounts_v1',
  SESSION_KEY: 'cp_session_v1',
  CHAT_KEY: 'cp_chat_v1',
  BOTS_KEY: 'cp_bots_v1',

  getAccounts() {
    try { return JSON.parse(localStorage.getItem(this.ACCOUNTS_KEY)) || {}; }
    catch (e) { return {}; }
  },
  saveAccounts(accounts) {
    localStorage.setItem(this.ACCOUNTS_KEY, JSON.stringify(accounts));
  },
  getSession() {
    return localStorage.getItem(this.SESSION_KEY);
  },
  setSession(username) {
    if (username) localStorage.setItem(this.SESSION_KEY, username);
    else localStorage.removeItem(this.SESSION_KEY);
  }
};

/* ============================== PLAYER FACTORY =========================== */
function newPlayer(username) {
  return {
    username,
    createdAt: Date.now(),
    coins: 0,
    xp: 0,
    level: 1,
    prestige: 0,
    prestigeTokens: 0,
    flatClickBonus: 0,
    autoClickPower: 0,
    autoClickIntervalMs: 1000,
    luckBoost: 0,
    xpBoostPercent: 0,
    permUpgrades: { ps_coinmult: 0, ps_luck: 0, ps_xp: 0, ps_autoclick: 0, ps_discount: 0, ps_refresh: 0, ps_petluck: 0 },
    ownedItemIds: [],
    shopOffers: [],
    shopLastRefresh: 0,
    pets: { owned: [], equipped: [] },
    quests: { daily: [], weekly: [], permanent: [], dailyKey: '', weeklyKey: '' },
    achievements: {},
    dailyReward: { streak: 0, lastClaim: 0 },
    luckySpin: { lastSpin: 0 },
    stats: {
      totalClicks: 0, totalCoinsEarned: 0, totalPetsObtained: 0, totalShopPurchases: 0,
      prestiges: 0, playTimeSec: 0, highestLevel: 1,
      sessionClicks: 0, sessionCoinsEarned: 0, sessionPurchases: 0, sessionPetsObtained: 0, sessionLevelsGained: 0
    },
    settings: { music: true, sfx: true, darkMode: true }
  };
}

/* ============================== APP / SESSION STATE ======================= */
const App = {
  player: null,
  saveTimer: null,
  autoClickTimer: null,
  playTimeTimer: null,
  shopRefreshTimer: null,
  activePanel: 'shop',
  audioCtx: null
};

/* ============================== AUTH MODULE =============================== */
const Auth = {
  init() {
    document.querySelectorAll('.auth-tab').forEach(tab => {
      tab.addEventListener('click', () => this.switchTab(tab.dataset.tab));
    });
    document.getElementById('login-form').addEventListener('submit', e => {
      e.preventDefault();
      this.login();
    });
    document.getElementById('register-form').addEventListener('submit', e => {
      e.preventDefault();
      this.register();
    });

    // Auto-login if a session already exists
    const session = Store.getSession();
    const accounts = Store.getAccounts();
    if (session && accounts[session]) {
      App.player = accounts[session].player;
      Game.startSession();
    }
  },
  switchTab(tab) {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
    document.getElementById('login-form').classList.toggle('active', tab === 'login');
    document.getElementById('register-form').classList.toggle('active', tab === 'register');
  },
  register() {
    const username = document.getElementById('register-username').value.trim();
    const pass = document.getElementById('register-password').value;
    const pass2 = document.getElementById('register-password2').value;
    const errorEl = document.getElementById('register-error');

    if (username.length < 3) { errorEl.textContent = 'Username must be at least 3 characters.'; return; }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) { errorEl.textContent = 'Only letters, numbers and _ allowed.'; return; }
    if (pass.length < 4) { errorEl.textContent = 'Password must be at least 4 characters.'; return; }
    if (pass !== pass2) { errorEl.textContent = 'Passwords do not match.'; return; }

    const accounts = Store.getAccounts();
    if (accounts[username]) { errorEl.textContent = 'That username is already taken.'; return; }

    accounts[username] = { passHash: Util.simpleHash(pass), player: newPlayer(username) };
    Store.saveAccounts(accounts);
    errorEl.textContent = '';

    App.player = accounts[username].player;
    Store.setSession(username);
    Game.startSession();
  },
  login() {
    const username = document.getElementById('login-username').value.trim();
    const pass = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');
    const accounts = Store.getAccounts();

    if (!accounts[username]) { errorEl.textContent = 'No account with that username.'; return; }
    if (accounts[username].passHash !== Util.simpleHash(pass)) { errorEl.textContent = 'Incorrect password.'; return; }

    errorEl.textContent = '';
    App.player = accounts[username].player;
    // Backfill any fields added in later versions of the game
    App.player = Object.assign(newPlayer(username), App.player);
    Store.setSession(username);
    Game.startSession();
  },
  logout() {
    Game.saveNow();
    Game.stopTimers();
    Store.setSession(null);
    App.player = null;
    document.getElementById('game-screen').classList.add('hidden');
    document.getElementById('auth-screen').classList.remove('hidden');
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
  }
};

/* ============================== SAVE SYSTEM ================================ */
function saveAccountData() {
  if (!App.player) return;
  const accounts = Store.getAccounts();
  if (!accounts[App.player.username]) return;
  accounts[App.player.username].player = App.player;
  Store.saveAccounts(accounts);
}

/* ============================== CORE CALCULATIONS =========================== */
function coinMultiplier(p) {
  return 1 + p.prestige * 0.1 + p.permUpgrades.ps_coinmult * 0.05;
}
function xpMultiplier(p) {
  return 1 + p.xpBoostPercent / 100 + p.permUpgrades.ps_xp * 0.05;
}
function luckPercent(p) {
  return p.luckBoost + p.permUpgrades.ps_luck * 2;
}
function petClickBonus(p) {
  return p.pets.equipped.reduce((sum, uid) => {
    const pet = p.pets.owned.find(pt => pt.uid === uid);
    return sum + (pet && pet.bonusType === 'clickFlat' ? pet.bonusValue : 0);
  }, 0);
}
function petAutoBonus(p) {
  return p.pets.equipped.reduce((sum, uid) => {
    const pet = p.pets.owned.find(pt => pt.uid === uid);
    return sum + (pet && pet.bonusType === 'autoClick' ? pet.bonusValue : 0);
  }, 0);
}
function coinsPerClick(p) {
  const base = 1 + p.flatClickBonus + petClickBonus(p);
  return Math.max(1, Math.round(base * coinMultiplier(p)));
}
function autoClickPerTick(p) {
  const base = p.autoClickPower + petAutoBonus(p) + p.permUpgrades.ps_autoclick * 2;
  return Math.round(base * coinMultiplier(p));
}
function xpForLevel(level) {
  return Math.round(50 * Math.pow(level, 1.35));
}
function prestigeRequirement(prestige) {
  return Math.round(50000 * Math.pow(prestige + 1, 1.6));
}
function shopPriceMultiplier(p) {
  return Math.max(0.4, 1 - p.permUpgrades.ps_discount * 0.02);
}

function giveCoins(p, amount) {
  p.coins += amount;
  p.stats.totalCoinsEarned += amount;
  p.stats.sessionCoinsEarned += amount;
}

/* ============================== GAME MODULE ================================ */
const Game = {
  startSession() {
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('game-screen').classList.remove('hidden');
    document.getElementById('player-name').textContent = App.player.username;

    this.ensureShopOffers();
    this.ensureQuests();
    this.refreshAllUI();
    this.bindEvents();
    this.startTimers();
    Notify.toast('Welcome back!', `Good to see you, ${App.player.username}.`);
    Chat.init();
    Leaderboard.ensureBots();
    this.checkDailyRewardPopupEligibility();
  },

  bindEvents() {
    document.getElementById('btn-logout').onclick = () => Auth.logout();

    const boyBtn = document.getElementById('boy-btn');
    boyBtn.onclick = (e) => this.handleClick(e);

    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.onclick = () => Panels.open(btn.dataset.panel);
    });
    document.getElementById('panel-close').onclick = () => Panels.close();
    document.getElementById('panel-overlay').onclick = () => Panels.close();
  },

  startTimers() {
    this.stopTimers();
    App.saveTimer = setInterval(() => this.saveNow(), 5000);
    App.playTimeTimer = setInterval(() => {
      App.player.stats.playTimeSec += 1;
    }, 1000);
    this.resetAutoClickTimer();
    App.shopRefreshTimer = setInterval(() => this.maybeRefreshShop(), 1000);
  },
  stopTimers() {
    clearInterval(App.saveTimer);
    clearInterval(App.autoClickTimer);
    clearInterval(App.playTimeTimer);
    clearInterval(App.shopRefreshTimer);
  },
  resetAutoClickTimer() {
    clearInterval(App.autoClickTimer);
    const interval = Util.clamp(App.player.autoClickIntervalMs, 200, 5000);
    App.autoClickTimer = setInterval(() => {
      const amount = autoClickPerTick(App.player);
      if (amount > 0) {
        giveCoins(App.player, amount);
        document.getElementById('auto-indicator').classList.remove('hidden');
        UI.updateStats();
      } else {
        document.getElementById('auto-indicator').classList.add('hidden');
      }
    }, interval);
  },

  saveNow() { saveAccountData(); },

  handleClick(e) {
    const p = App.player;
    const gain = coinsPerClick(p);
    giveCoins(p, gain);
    p.stats.totalClicks += 1;
    p.stats.sessionClicks += 1;
    this.addXP(gain);
    FX.spawnFloatText(e, `+${Util.formatNumber(gain)}`);
    FX.pulseRing();
    Audio.click();
    UI.updateStats();
    Quests.updateProgress();
    Achievements.checkAll();
    if (p.stats.totalClicks % 15 === 0) this.saveNow();
  },

  addXP(coinGain) {
    const p = App.player;
    const gained = Math.max(1, Math.round((coinGain * 0.5) * xpMultiplier(p)));
    p.xp += gained;
    let leveled = false;
    while (p.xp >= xpForLevel(p.level)) {
      p.xp -= xpForLevel(p.level);
      p.level += 1;
      p.stats.sessionLevelsGained += 1;
      p.stats.highestLevel = Math.max(p.stats.highestLevel, p.level);
      leveled = true;
    }
    if (leveled) {
      Notify.toast('Level Up!', `You reached Level ${p.level}!`, 'level');
      Chat.systemMessage(`👑 ${p.username} reached Level ${p.level}!`, 'legendary');
      UI.updateShopLocks();
    }
  },

  ensureShopOffers() {
    const p = App.player;
    if (!p.shopOffers || p.shopOffers.length === 0 || Date.now() - p.shopLastRefresh > 60000) {
      Shop.refresh();
    }
  },
  maybeRefreshShop() {
    const p = App.player;
    const refreshMs = 60000 - p.permUpgrades.ps_refresh * 2000;
    const remaining = refreshMs - (Date.now() - p.shopLastRefresh);
    if (remaining <= 0) Shop.refresh();
    if (App.activePanel === 'shop') UI.updateShopTimer(Math.max(0, remaining));
  },

  ensureQuests() { Quests.ensureFresh(); },

  checkDailyRewardPopupEligibility() {
    const p = App.player;
    const hoursSince = (Date.now() - p.dailyReward.lastClaim) / 3600000;
    if (hoursSince >= 20) {
      setTimeout(() => Modals.showDailyReward(), 600);
    }
  },

  refreshAllUI() {
    UI.updateStats();
    UI.renderPetsRow();
    Panels.render(App.activePanel);
  }
};

/* ============================== PRESTIGE ==================================== */
const Prestige = {
  canPrestige() { return App.player.coins >= prestigeRequirement(App.player.prestige); },
  doPrestige() {
    const p = App.player;
    if (!this.canPrestige()) return;
    const tokens = Math.max(1, Math.floor(Math.sqrt(p.coins / 1000)));

    p.coins = 0;
    p.xp = 0;
    p.level = 1;
    p.flatClickBonus = 0;
    p.autoClickPower = 0;
    p.autoClickIntervalMs = 1000;
    p.ownedItemIds = [];
    p.shopOffers = [];
    p.shopLastRefresh = 0;
    p.prestige += 1;
    p.prestigeTokens += tokens;
    p.stats.prestiges += 1;

    Shop.refresh();
    Game.resetAutoClickTimer();
    Notify.toast('Prestige!', `Prestige ${p.prestige} reached. +${tokens} tokens!`, 'prestige');
    Chat.systemMessage(`⭐ ${p.username} reached Prestige ${p.prestige}!`, 'epic');
    FX.prestigeBurst();
    UI.updateStats();
    Panels.render('prestige');
    Achievements.checkAll();
    Game.saveNow();
  }
};

/* ============================== SHOP MODULE ================================= */
const Shop = {
  generateItem(rarity) {
    const bonusDef = Util.weightedChoice(BONUS_TYPES.map(b => ({ value: b, weight: b.type === 'autoSpeed' ? 8 : 20 })));
    const range = RARITY_BONUS_RANGE[rarity][bonusDef.type];
    const value = Util.randInt(range[0], range[1]);
    const name = Util.choice(SHOP_NAME_POOL[rarity]);
    const isUnique = ['legendary', 'mythic', 'secret'].includes(rarity) && Math.random() < 0.6;
    const id = `${rarity}_${name.replace(/\s+/g, '')}`;
    const price = Math.round(RARITY_BASE_PRICE[rarity] * (1 + App.player.level * 0.12) * shopPriceMultiplier(App.player) * Util.rand(0.85, 1.2));

    let bonusLabel;
    if (bonusDef.type === 'clickFlat') bonusLabel = `+${value} Coins per Click`;
    else if (bonusDef.type === 'autoClick') bonusLabel = `+${value} Auto Click Power`;
    else if (bonusDef.type === 'autoSpeed') bonusLabel = `Auto Click ${value}ms Faster`;
    else if (bonusDef.type === 'luck') bonusLabel = `+${value}% Luck`;
    else if (bonusDef.type === 'xp') bonusLabel = `+${value}% XP Gain`;

    return {
      uid: Util.uid(), id, name, rarity, price,
      description: `A ${rarity} treasure humming with power.`,
      bonusType: bonusDef.type, bonusValue: value, bonusLabel,
      icon: bonusDef.icon, isUnique
    };
  },

  rollRarity(extraLuck) {
    const p = App.player;
    const luck = luckPercent(p) + (extraLuck || 0);
    const weights = [
      { value: 'common', weight: 42 },
      { value: 'uncommon', weight: 27 },
      { value: 'rare', weight: 16 + luck * 0.15 },
      { value: 'epic', weight: 8 + luck * 0.15 },
      { value: 'legendary', weight: 4 + luck * 0.1 },
    ];
    if (p.prestige >= RARITY_UNLOCK_PRESTIGE.mythic) weights.push({ value: 'mythic', weight: 1.5 + luck * 0.08 });
    if (p.prestige >= RARITY_UNLOCK_PRESTIGE.secret) weights.push({ value: 'secret', weight: 0.4 + luck * 0.04 });
    return Util.weightedChoice(weights);
  },

  refresh() {
    const p = App.player;
    const offers = [];
    // Occasionally include a purchasable pet in the shop rotation
    const includePet = Math.random() < 0.35;
    const slots = includePet ? 4 : 5;
    for (let i = 0; i < slots; i++) {
      const rarity = this.rollRarity();
      let item = this.generateItem(rarity);
      // Skip duplicate unique items already owned
      let guard = 0;
      while (item.isUnique && p.ownedItemIds.includes(item.id) && guard < 5) {
        item = this.generateItem(rarity);
        guard++;
      }
      offers.push(item);
    }
    if (includePet) {
      // Pet Luck prestige upgrade improves the rarity of pets found in the shop
      const rarity = this.rollRarity(App.player.permUpgrades.ps_petluck * 3);
      const petsOfRarity = PET_POOL.filter(pt => pt.rarity === rarity && !p.pets.owned.some(o => o.id === pt.id));
      const pool = petsOfRarity.length ? petsOfRarity : PET_POOL.filter(pt => !p.pets.owned.some(o => o.id === pt.id));
      if (pool.length) {
        const pet = Util.choice(pool);
        offers.push({
          uid: Util.uid(), id: pet.id, name: pet.name, rarity: pet.rarity, isPet: true,
          price: Math.round(RARITY_BASE_PRICE[pet.rarity] * 1.5 * shopPriceMultiplier(p)),
          description: `A collectible companion.`, icon: pet.emoji,
          bonusLabel: `+${pet.bonusValue} ${pet.bonusType === 'clickFlat' ? 'Coins/Click' : pet.bonusType === 'autoClick' ? 'Auto Power' : pet.bonusType}`,
          petData: pet
        });
      }
    }
    p.shopOffers = offers;
    p.shopLastRefresh = Date.now();
    if (App.activePanel === 'shop') Panels.render('shop');
  },

  buy(uid) {
    const p = App.player;
    const item = p.shopOffers.find(o => o.uid === uid);
    if (!item) return;
    if (p.coins < item.price) { Notify.toast('Not enough coins', `You need ${Util.formatNumber(item.price)} coins.`, 'warn'); return; }
    if (item.isUnique && p.ownedItemIds.includes(item.id)) { Notify.toast('Already owned', 'This unique item was already purchased.', 'warn'); return; }

    p.coins -= item.price;

    if (item.isPet) {
      Pets.obtain(item.petData);
    } else {
      applyItemBonus(p, item);
      if (item.isUnique) p.ownedItemIds.push(item.id);
    }

    p.stats.totalShopPurchases += 1;
    p.stats.sessionPurchases += 1;
    p.shopOffers = p.shopOffers.filter(o => o.uid !== uid);

    Notify.toast('Purchased!', `${item.name} added to your power.`, 'buy');
    if (['epic', 'legendary', 'mythic', 'secret'].includes(item.rarity)) {
      Chat.systemMessage(`🔥 ${p.username} bought ${item.rarity} ${item.name}!`, item.rarity);
    }
    UI.updateStats();
    Panels.render('shop');
    Quests.updateProgress();
    Achievements.checkAll();
    Game.saveNow();
  }
};

function applyItemBonus(p, item) {
  switch (item.bonusType) {
    case 'clickFlat': p.flatClickBonus += item.bonusValue; break;
    case 'autoClick': p.autoClickPower += item.bonusValue; Game.resetAutoClickTimer(); break;
    case 'autoSpeed': p.autoClickIntervalMs = Util.clamp(p.autoClickIntervalMs - item.bonusValue, 200, 5000); Game.resetAutoClickTimer(); break;
    case 'luck': p.luckBoost += item.bonusValue; break;
    case 'xp': p.xpBoostPercent += item.bonusValue; break;
  }
}

/* ============================== PETS MODULE ================================= */
const Pets = {
  obtain(petTemplate) {
    const p = App.player;
    const already = p.pets.owned.find(pt => pt.id === petTemplate.id);
    if (already) { giveCoins(p, 200); Notify.toast('Duplicate Pet', `Converted to 200 bonus coins.`, 'info'); return; }
    const pet = { ...petTemplate, uid: Util.uid() };
    p.pets.owned.push(pet);
    p.stats.totalPetsObtained += 1;
    p.stats.sessionPetsObtained += 1;
    if (p.pets.equipped.length < this.maxEquipped()) p.pets.equipped.push(pet.uid);
    Notify.toast('New Pet!', `${pet.name} joined your team!`, 'pet');
    if (['epic', 'legendary', 'mythic', 'secret'].includes(pet.rarity)) {
      Chat.systemMessage(`💎 ${p.username} obtained ${pet.rarity} pet ${pet.name}!`, pet.rarity);
    }
    UI.renderPetsRow();
    Achievements.checkAll();
  },
  maxEquipped() { return 3 + Math.floor(App.player.prestige / 2); },
  toggleEquip(uid) {
    const p = App.player;
    const idx = p.pets.equipped.indexOf(uid);
    if (idx >= 0) {
      p.pets.equipped.splice(idx, 1);
    } else {
      if (p.pets.equipped.length >= this.maxEquipped()) {
        Notify.toast('Equip limit reached', `You can equip ${this.maxEquipped()} pets at your prestige.`, 'warn');
        return;
      }
      p.pets.equipped.push(uid);
    }
    UI.renderPetsRow();
    Panels.render('pets');
    Game.saveNow();
  }
};

function obtainRandomPet(p, minRarity) {
  const order = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'secret'];
  const startIdx = order.indexOf(minRarity);
  const unlockedMax = order.filter(r => App.player.prestige >= RARITY_UNLOCK_PRESTIGE[r]);
  const candidates = PET_POOL.filter(pt => order.indexOf(pt.rarity) >= startIdx && unlockedMax.includes(pt.rarity));
  const pool = candidates.length ? candidates : PET_POOL.filter(pt => pt.rarity === 'common');
  Pets.obtain(Util.choice(pool));
}

/* ============================== QUESTS MODULE ================================ */
const Quests = {
  ensureFresh() {
    const p = App.player;
    const today = Util.todayKey();
    const week = Util.weekKey();
    if (p.quests.dailyKey !== today) {
      p.quests.dailyKey = today;
      p.quests.daily = this.pick(DAILY_QUEST_POOL, 3).map(q => ({ ...q, progressStart: this.statValue(q.stat), claimed: false }));
      p.player_sessionResetDaily = true;
    }
    if (p.quests.weeklyKey !== week) {
      p.quests.weeklyKey = week;
      p.quests.weekly = this.pick(WEEKLY_QUEST_POOL, 2).map(q => ({ ...q, progressStart: this.statValue(q.stat), claimed: false }));
    }
    if (!p.quests.permanent || p.quests.permanent.length === 0) {
      p.quests.permanent = PERMANENT_QUEST_POOL.map(q => ({ id: q.id, claimed: false }));
    }
  },
  pick(pool, n) {
    const copy = [...pool];
    const result = [];
    while (result.length < n && copy.length) {
      result.push(copy.splice(Util.randInt(0, copy.length - 1), 1)[0]);
    }
    return result;
  },
  statValue(stat) { return App.player.stats[stat] || 0; },
  progressOf(q) { return Math.max(0, this.statValue(q.stat) - q.progressStart); },
  updateProgress() {
    if (App.activePanel === 'quests') Panels.render('quests');
  },
  claim(category, id) {
    const p = App.player;
    const list = p.quests[category];
    const q = list.find(x => x.id === id);
    if (!q || q.claimed) return;

    if (category === 'permanent') {
      const def = PERMANENT_QUEST_POOL.find(d => d.id === id);
      if (!def.check(p)) return;
      giveCoins(p, def.rewardCoins || 0);
      p.prestigeTokens += def.rewardTokens || 0;
    } else {
      const progress = this.progressOf(q);
      if (progress < q.target) return;
      giveCoins(p, q.rewardCoins || 0);
      p.prestigeTokens += q.rewardTokens || 0;
    }
    q.claimed = true;
    Notify.toast('Quest Complete!', `Reward claimed.`, 'quest');
    UI.updateStats();
    Panels.render('quests');
    Game.saveNow();
  }
};

/* ============================== ACHIEVEMENTS MODULE =========================== */
const Achievements = {
  checkAll() {
    const p = App.player;
    let any = false;
    ACHIEVEMENTS.forEach(a => {
      if (!p.achievements[a.id] && a.check(p)) {
        p.achievements[a.id] = true;
        giveCoins(p, a.rewardCoins);
        Notify.toast('Achievement Unlocked!', `${a.icon} ${a.label} (+${Util.formatNumber(a.rewardCoins)} coins)`, 'achievement');
        any = true;
      }
    });
    if (any) {
      UI.updateStats();
      if (App.activePanel === 'achievements') Panels.render('achievements');
      Game.saveNow();
    }
  }
};

/* ============================== LUCKY SPIN MODULE ============================= */
const LuckySpin = {
  canSpin() { return Date.now() - App.player.luckySpin.lastSpin >= 12 * 3600 * 1000; },
  hoursLeft() {
    const ms = 12 * 3600 * 1000 - (Date.now() - App.player.luckySpin.lastSpin);
    return Math.max(0, ms / 3600000);
  },
  spin() {
    if (!this.canSpin()) return;
    const p = App.player;
    p.luckySpin.lastSpin = Date.now();
    const reward = Util.weightedChoice(SPIN_REWARDS.map(r => ({ value: r, weight: r.weight })));
    reward.apply(p);
    UI.updateStats();
    UI.renderPetsRow();
    Game.saveNow();
    return reward;
  }
};

/* ============================== DAILY REWARDS MODULE =========================== */
const DailyRewards = {
  BASE_REWARDS: [100, 200, 350, 500, 750, 1000, 2000],
  canClaim() {
    const hours = (Date.now() - App.player.dailyReward.lastClaim) / 3600000;
    return hours >= 20;
  },
  claim() {
    const p = App.player;
    if (!this.canClaim()) return null;
    const hoursSinceLast = (Date.now() - p.dailyReward.lastClaim) / 3600000;
    if (hoursSinceLast > 48 && p.dailyReward.lastClaim !== 0) {
      p.dailyReward.streak = 0; // missed a day, reset streak
    }
    p.dailyReward.streak = Util.clamp(p.dailyReward.streak + 1, 1, 7);
    const reward = this.BASE_REWARDS[p.dailyReward.streak - 1] || this.BASE_REWARDS[this.BASE_REWARDS.length - 1];
    giveCoins(p, reward);
    p.dailyReward.lastClaim = Date.now();
    Notify.toast('Daily Reward!', `Day ${p.dailyReward.streak}: +${Util.formatNumber(reward)} coins`, 'daily');
    UI.updateStats();
    Game.saveNow();
    return { streak: p.dailyReward.streak, reward };
  }
};

/* ============================== LEADERBOARD MODULE (local simulation) ========= */
const Leaderboard = {
  BOT_NAMES: ['Amir', 'Zoe', 'Kai', 'Luna', 'Milo', 'Nadia', 'Theo', 'Ivy', 'Sam', 'Rae', 'Jonah', 'Mira'],
  ensureBots() {
    let bots = JSON.parse(localStorage.getItem(Store.BOTS_KEY) || 'null');
    if (!bots) {
      bots = this.BOT_NAMES.map(name => ({
        name,
        coins: Util.randInt(500, 80000),
        level: Util.randInt(2, 60),
        prestige: Util.randInt(0, 4),
        clicks: Util.randInt(200, 20000)
      }));
      localStorage.setItem(Store.BOTS_KEY, JSON.stringify(bots));
    }
    // Slowly grow bots each session load to simulate a living world
    bots = bots.map(b => ({
      ...b,
      coins: b.coins + Util.randInt(0, 2000),
      clicks: b.clicks + Util.randInt(0, 300)
    }));
    localStorage.setItem(Store.BOTS_KEY, JSON.stringify(bots));
    return bots;
  },
  getBoard(metric) {
    const bots = JSON.parse(localStorage.getItem(Store.BOTS_KEY) || '[]');
    const p = App.player;
    const meVal = metric === 'coins' ? p.stats.totalCoinsEarned
      : metric === 'level' ? p.level
        : metric === 'prestige' ? p.prestige
          : p.stats.totalClicks;
    const rows = bots.map(b => ({
      name: b.name,
      value: metric === 'coins' ? b.coins : metric === 'level' ? b.level : metric === 'prestige' ? b.prestige : b.clicks,
      me: false
    }));
    rows.push({ name: p.username, value: meVal, me: true });
    rows.sort((a, b) => b.value - a.value);
    return rows.slice(0, 15);
  }
};

/* ============================== CHAT MODULE (extensible adapter) ============== */
/*
  ChatAdapter abstracts message transport so this can later be swapped for
  Firebase Realtime Database or a Socket.IO connection without touching the
  rest of the game code. Simply replace the body of send()/poll() and keep
  the same function signatures.
*/
const ChatAdapter = {
  send(entry) {
    const log = JSON.parse(localStorage.getItem(Store.CHAT_KEY) || '[]');
    log.push(entry);
    if (log.length > 100) log.shift();
    localStorage.setItem(Store.CHAT_KEY, JSON.stringify(log));
  },
  poll() {
    return JSON.parse(localStorage.getItem(Store.CHAT_KEY) || '[]');
  }
  // --- Future real-time version sketch ---
  // send(entry) { firebase.database().ref('chat').push(entry); }
  // onMessage(cb) { firebase.database().ref('chat').on('child_added', snap => cb(snap.val())); }
};

const Chat = {
  lastRenderedCount: 0,
  botTimer: null,
  init() {
    if (this.botTimer) clearInterval(this.botTimer);
    this.botTimer = setInterval(() => this.maybeBotMessage(), 25000);
  },
  systemMessage(text, rarity) {
    ChatAdapter.send({ type: 'system', text, rarity: rarity || 'common', time: Date.now() });
    if (App.activePanel === 'chat') Panels.render('chat');
  },
  userMessage(text) {
    if (!text.trim()) return;
    ChatAdapter.send({ type: 'user', who: App.player.username, text: text.trim(), time: Date.now() });
    Panels.render('chat');
  },
  maybeBotMessage() {
    const templates = [
      () => `${Util.choice(Leaderboard.BOT_NAMES)} bought Rare Pet! 🟢`,
      () => `${Util.choice(Leaderboard.BOT_NAMES)} reached Prestige ${Util.randInt(1, 6)}! ⭐`,
      () => `${Util.choice(Leaderboard.BOT_NAMES)} hit Level ${Util.randInt(10, 90)}! 👑`,
      () => `${Util.choice(Leaderboard.BOT_NAMES)} is grinding hard today 💪`
    ];
    ChatAdapter.send({ type: 'system', text: Util.choice(templates)(), rarity: 'rare', time: Date.now() });
    if (App.activePanel === 'chat') Panels.render('chat');
  }
};

/* ============================== SETTINGS MODULE ================================ */
const SettingsModule = {
  toggle(key) {
    App.player.settings[key] = !App.player.settings[key];
    if (key === 'darkMode') document.body.classList.toggle('light-theme', !App.player.settings.darkMode);
    Game.saveNow();
  },
  resetProgress() {
    const username = App.player.username;
    const settings = App.player.settings;
    App.player = newPlayer(username);
    App.player.settings = settings;
    Shop.refresh();
    Quests.ensureFresh();
    Game.saveNow();
    Game.refreshAllUI();
    Notify.toast('Progress Reset', 'Your journey starts anew.', 'info');
  }
};

/* ============================== AUDIO (lightweight WebAudio SFX) ================ */
const Audio = {
  ctx() {
    if (!App.audioCtx) {
      try { App.audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    }
    return App.audioCtx;
  },
  click() {
    if (!App.player.settings.sfx) return;
    const ctx = this.ctx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 700 + Math.random() * 120;
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.12);
  }
};

/* ============================== VISUAL FX ======================================= */
const FX = {
  spawnFloatText(e, text) {
    const holder = document.getElementById('floaters');
    const rect = document.getElementById('click-zone').getBoundingClientRect();
    const clientX = (e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX) || (rect.left + rect.width / 2);
    const clientY = (e.touches && e.touches[0] ? e.touches[0].clientY : e.clientY) || (rect.top + rect.height / 2);
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const el = document.createElement('div');
    el.className = 'float-text';
    el.textContent = text;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.setProperty('--dx', (Util.rand(-30, 30)) + 'px');
    holder.appendChild(el);
    setTimeout(() => el.remove(), 950);
  },
  pulseRing() {
    const ring = document.querySelector('.click-ring');
    ring.style.transition = 'none';
    ring.style.transform = 'scale(0.9)';
    requestAnimationFrame(() => {
      ring.style.transition = 'transform .3s ease';
      ring.style.transform = 'scale(1)';
    });
  },
  prestigeBurst() {
    const holder = document.getElementById('floaters');
    for (let i = 0; i < 24; i++) {
      const el = document.createElement('div');
      el.className = 'float-text';
      el.textContent = '✨';
      el.style.left = '50%';
      el.style.top = '50%';
      el.style.setProperty('--dx', Util.rand(-160, 160) + 'px');
      el.style.fontSize = '20px';
      holder.appendChild(el);
      setTimeout(() => el.remove(), 1000);
    }
  }
};

/* ============================== BACKGROUND PARTICLES ============================ */
(function initParticles() {
  const canvas = document.getElementById('bg-particles');
  const ctx = canvas.getContext('2d');
  let particles = [];
  function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  window.addEventListener('resize', resize);
  resize();
  const colors = ['#3ee6c4', '#ff5fae', '#ffcd4b'];
  for (let i = 0; i < 60; i++) {
    particles.push({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      r: Util.rand(0.6, 2.2), vy: Util.rand(0.05, 0.25), vx: Util.rand(-0.1, 0.1),
      color: Util.choice(colors), alpha: Util.rand(0.15, 0.5)
    });
  }
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      p.y -= p.vy; p.x += p.vx;
      if (p.y < -10) p.y = canvas.height + 10;
      if (p.x < -10) p.x = canvas.width + 10;
      if (p.x > canvas.width + 10) p.x = -10;
      ctx.beginPath();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(tick);
  }
  tick();
})();

/* ============================== NOTIFICATIONS (toasts) =========================== */
const Notify = {
  toast(title, message) {
    const stack = document.getElementById('toast-stack');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<b>${title}</b>${message}`;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }
};

/* ============================== MODALS ============================================ */
const Modals = {
  open(html) {
    document.getElementById('modal-box').innerHTML = html;
    document.getElementById('modal-overlay').classList.remove('hidden');
  },
  close() { document.getElementById('modal-overlay').classList.add('hidden'); },

  showDailyReward() {
    const p = App.player;
    if (!DailyRewards.canClaim()) return;
    const nextStreak = Util.clamp(p.dailyReward.streak + 1, 1, 7);
    const preview = DailyRewards.BASE_REWARDS[nextStreak - 1];
    this.open(`
      <h2>📅 Daily Reward</h2>
      <p class="muted">Come back every day for bigger rewards!</p>
      <div class="big-number">+${Util.formatNumber(preview)} coins</div>
      <p class="muted">Streak day ${nextStreak} / 7</p>
      <button class="btn btn-primary btn-block" id="claim-daily-btn">Claim Reward</button>
      <button class="btn btn-ghost btn-block" style="margin-top:8px" id="close-modal-btn">Maybe later</button>
    `);
    document.getElementById('claim-daily-btn').onclick = () => {
      const result = DailyRewards.claim();
      this.close();
    };
    document.getElementById('close-modal-btn').onclick = () => this.close();
  },

  showSpin() {
    const canSpin = LuckySpin.canSpin();
    this.open(`
      <h2>🎡 Lucky Spin</h2>
      <p class="muted">${canSpin ? 'A free spin is ready!' : `Next free spin in ${LuckySpin.hoursLeft().toFixed(1)}h`}</p>
      <div class="wheel-wrap">
        <div style="font-size:70px;">🎡</div>
      </div>
      <button class="btn btn-primary btn-block" id="spin-btn" ${canSpin ? '' : 'disabled style="opacity:.4"'}>Spin the Wheel</button>
      <button class="btn btn-ghost btn-block" style="margin-top:8px" id="close-modal-btn">Close</button>
    `);
    document.getElementById('close-modal-btn').onclick = () => this.close();
    if (canSpin) {
      document.getElementById('spin-btn').onclick = () => {
        const reward = LuckySpin.spin();
        this.open(`
          <h2>🎉 You Won!</h2>
          <div class="big-number">${reward.label}</div>
          <button class="btn btn-primary btn-block" style="margin-top:16px" id="close-modal-btn">Nice!</button>
        `);
        document.getElementById('close-modal-btn').onclick = () => { this.close(); Panels.render('spin'); };
      };
    }
  }
};
document.addEventListener('click', (e) => {
  if (e.target.id === 'modal-overlay') Modals.close();
});

/* ============================== UI RENDER HELPERS ================================ */
const UI = {
  updateStats() {
    const p = App.player;
    document.getElementById('stat-coins').textContent = Util.formatNumber(p.coins);
    document.getElementById('stat-cpc').textContent = Util.formatNumber(coinsPerClick(p));
    document.getElementById('stat-prestige').textContent = p.prestige;
    document.getElementById('stat-tokens').textContent = Util.formatNumber(p.prestigeTokens);
    document.getElementById('stat-level').textContent = p.level;
    const need = xpForLevel(p.level);
    document.getElementById('xp-bar-fill').style.width = Util.clamp((p.xp / need) * 100, 0, 100) + '%';
    document.getElementById('xp-bar-text').textContent = `${Util.formatNumber(p.xp)} / ${Util.formatNumber(need)} XP`;
  },
  updateShopLocks() { /* placeholder hook for future level-gated items */ },
  updateShopTimer(ms) {
    const el = document.getElementById('shop-timer');
    if (el) el.textContent = `Refreshes in ${Math.ceil(ms / 1000)}s`;
  },
  renderPetsRow() {
    const p = App.player;
    const row = document.getElementById('pets-row');
    row.innerHTML = '';
    p.pets.equipped.forEach(uid => {
      const pet = p.pets.owned.find(pt => pt.uid === uid);
      if (!pet) return;
      const el = document.createElement('div');
      el.className = 'pet-mini';
      el.style.setProperty('--r-color', RARITY_COLOR[pet.rarity]);
      el.title = pet.name;
      el.textContent = pet.emoji;
      row.appendChild(el);
    });
  }
};

/* ============================== PANELS (drawer content per tab) =================== */
const Panels = {
  open(name) {
    App.activePanel = name;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.panel === name));
    document.getElementById('panel').classList.add('open');
    document.getElementById('panel-overlay').classList.remove('hidden');
    this.render(name);
  },
  close() {
    document.getElementById('panel').classList.remove('open');
    document.getElementById('panel-overlay').classList.add('hidden');
  },
  render(name) {
    const titles = {
      shop: 'Shop', pets: 'Pets', prestige: 'Prestige', quests: 'Quests', achievements: 'Achievements',
      spin: 'Lucky Spin', leaderboard: 'Leaderboard', chat: 'Global Chat', stats: 'Statistics', settings: 'Settings'
    };
    document.getElementById('panel-title').textContent = titles[name] || '';
    const body = document.getElementById('panel-body');
    const renderers = {
      shop: this.renderShop, pets: this.renderPets, prestige: this.renderPrestige,
      quests: this.renderQuests, achievements: this.renderAchievements, spin: this.renderSpin,
      leaderboard: this.renderLeaderboard, chat: this.renderChat, stats: this.renderStats, settings: this.renderSettings
    };
    if (renderers[name]) body.innerHTML = renderers[name].call(this);
    this.bindPanelEvents(name);
  },

  renderShop() {
    const p = App.player;
    const remaining = Math.max(0, (60000 - p.permUpgrades.ps_refresh * 2000) - (Date.now() - p.shopLastRefresh));
    const cards = p.shopOffers.map(item => `
      <div class="item-card glow-card" style="--r-color:${RARITY_COLOR[item.rarity]}">
        <span class="rarity-tag">${item.rarity}</span>
        <div class="item-icon">${item.icon}</div>
        <div class="item-name">${item.name}</div>
        <div class="item-desc">${item.description}</div>
        <div class="item-bonus">${item.bonusLabel}</div>
        <div class="item-price">🪙 ${Util.formatNumber(item.price)}</div>
        <button class="btn btn-primary btn-small item-buy-btn" data-buy="${item.uid}">Buy</button>
      </div>
    `).join('');
    return `
      <p class="muted" id="shop-timer">Refreshes in ${Math.ceil(remaining / 1000)}s</p>
      <div class="card-grid">${cards || '<p class="muted">No offers right now — check back soon.</p>'}</div>
    `;
  },

  renderPets() {
    const p = App.player;
    const cards = p.pets.owned.map(pet => `
      <div class="pet-card glow-card ${p.pets.equipped.includes(pet.uid) ? 'equipped' : ''}" style="--r-color:${RARITY_COLOR[pet.rarity]}">
        <span class="rarity-tag">${pet.rarity}</span>
        <div class="pet-emoji">${pet.emoji}</div>
        <div class="item-name">${pet.name}</div>
        <div class="item-bonus">+${pet.bonusValue} ${pet.bonusType === 'clickFlat' ? 'Coins/Click' : pet.bonusType}</div>
        <button class="btn btn-ghost btn-small" data-equip="${pet.uid}">${p.pets.equipped.includes(pet.uid) ? 'Unequip' : 'Equip'}</button>
      </div>
    `).join('');
    return `
      <p class="muted">Equipped ${p.pets.equipped.length} / ${Pets.maxEquipped()}</p>
      <div class="card-grid">${cards || '<p class="muted">No pets yet — find them in the Shop or Lucky Spin!</p>'}</div>
    `;
  },

  renderPrestige() {
    const p = App.player;
    const req = prestigeRequirement(p.prestige);
    const pct = Util.clamp((p.coins / req) * 100, 0, 100);
    const shopCards = PRESTIGE_SHOP_ITEMS.map(item => {
      const level = p.permUpgrades[item.id];
      const cost = Math.round(item.baseCost * Math.pow(1.5, level));
      const maxed = level >= item.maxLevel;
      return `
        <div class="item-card">
          <div class="item-icon">${item.icon}</div>
          <div class="item-name">${item.label} (Lv ${level}/${item.maxLevel})</div>
          <div class="item-desc">${item.desc}</div>
          <div class="item-price">🎫 ${maxed ? 'MAXED' : Util.formatNumber(cost)}</div>
          <button class="btn btn-primary btn-small" data-pupgrade="${item.id}" ${maxed ? 'disabled style="opacity:.4"' : ''}>${maxed ? 'Maxed' : 'Upgrade'}</button>
        </div>`;
    }).join('');

    return `
      <div class="prestige-box">
        <h3>Prestige ${p.prestige}</h3>
        <p class="muted">Reach ${Util.formatNumber(req)} coins to prestige</p>
        <div class="xp-bar-track" style="margin:10px 0;"><div class="xp-bar-fill" style="width:${pct}%"></div></div>
        <p class="muted">${Util.formatNumber(p.coins)} / ${Util.formatNumber(req)}</p>
        <button class="btn btn-primary btn-block" id="prestige-btn" ${Prestige.canPrestige() ? '' : 'disabled style="opacity:.4"'}>Prestige Now</button>
        <p class="muted" style="margin-top:8px">Resets Coins, Level & Shop upgrades. Keeps Prestige Tokens, Pets & Permanent Upgrades. +10% income per Prestige.</p>
      </div>
      <div class="section-title">Prestige Shop — 🎫 ${Util.formatNumber(p.prestigeTokens)} tokens</div>
      <div class="card-grid">${shopCards}</div>
    `;
  },

  renderQuests() {
    const p = App.player;
    const renderQuest = (q, category) => {
      const progress = Quests.progressOf(q);
      const pct = Util.clamp((progress / q.target) * 100, 0, 100);
      const done = progress >= q.target;
      return `
        <div class="quest-item ${q.claimed ? 'done' : ''}">
          <div class="quest-icon">📜</div>
          <div class="quest-info">
            <div class="quest-title">${q.label}</div>
            <div class="quest-progress-track"><div class="quest-progress-fill" style="width:${pct}%"></div></div>
            <div class="quest-reward">${Util.formatNumber(progress)}/${Util.formatNumber(q.target)} · +${Util.formatNumber(q.rewardCoins || 0)} coins${q.rewardTokens ? ` +${q.rewardTokens} tokens` : ''}</div>
          </div>
          ${q.claimed ? '<span class="muted">✓</span>' : `<button class="btn btn-primary btn-small" data-claim="${category}:${q.id}" ${done ? '' : 'disabled style="opacity:.3"'}>Claim</button>`}
        </div>`;
    };
    const renderPermanent = (q) => {
      const def = PERMANENT_QUEST_POOL.find(d => d.id === q.id);
      const done = def.check(p);
      return `
        <div class="quest-item ${q.claimed ? 'done' : ''}">
          <div class="quest-icon">🏁</div>
          <div class="quest-info">
            <div class="quest-title">${def.label}</div>
            <div class="quest-reward">+${Util.formatNumber(def.rewardCoins || 0)} coins${def.rewardTokens ? ` +${def.rewardTokens} tokens` : ''}</div>
          </div>
          ${q.claimed ? '<span class="muted">✓</span>' : `<button class="btn btn-primary btn-small" data-claim="permanent:${q.id}" ${done ? '' : 'disabled style="opacity:.3"'}>Claim</button>`}
        </div>`;
    };
    return `
      <div class="section-title">Daily Quests</div>
      ${p.quests.daily.map(q => renderQuest(q, 'daily')).join('')}
      <div class="section-title">Weekly Quests</div>
      ${p.quests.weekly.map(q => renderQuest(q, 'weekly')).join('')}
      <div class="section-title">Permanent Quests</div>
      ${p.quests.permanent.map(renderPermanent).join('')}
    `;
  },

  renderAchievements() {
    const p = App.player;
    return ACHIEVEMENTS.map(a => {
      const unlocked = !!p.achievements[a.id];
      return `
        <div class="ach-item ${unlocked ? 'done' : ''}">
          <div class="ach-icon">${a.icon}</div>
          <div class="quest-info">
            <div class="quest-title">${a.label}</div>
            <div class="quest-reward">+${Util.formatNumber(a.rewardCoins)} coins</div>
          </div>
          <span class="muted">${unlocked ? '✓ Unlocked' : '🔒'}</span>
        </div>`;
    }).join('');
  },

  renderSpin() {
    const can = LuckySpin.canSpin();
    return `
      <p class="muted">Free spin every 12 hours.</p>
      <div style="text-align:center; font-size:64px; margin:16px 0;">🎡</div>
      <p class="muted" style="text-align:center">${can ? 'Ready to spin!' : `Next spin in ${LuckySpin.hoursLeft().toFixed(1)}h`}</p>
      <button class="btn btn-primary btn-block" id="open-spin-modal">Open Wheel</button>
      <div class="section-title">Possible Rewards</div>
      ${SPIN_REWARDS.map(r => `<div class="quest-item"><div class="quest-icon">🎁</div><div class="quest-info"><div class="quest-title">${r.label}</div></div></div>`).join('')}
    `;
  },

  renderLeaderboard() {
    const metric = this._lbMetric || 'coins';
    const rows = Leaderboard.getBoard(metric);
    const tabs = [['coins', 'Coins'], ['level', 'Level'], ['prestige', 'Prestige'], ['clicks', 'Clicks']];
    return `
      <div class="lb-tabs">${tabs.map(([k, l]) => `<button class="lb-tab ${metric === k ? 'active' : ''}" data-lb="${k}">${l}</button>`).join('')}</div>
      ${rows.map((r, i) => `
        <div class="lb-row ${r.me ? 'me' : ''}">
          <div class="lb-rank">#${i + 1}</div>
          <div class="lb-name">${r.name}${r.me ? ' (you)' : ''}</div>
          <div class="lb-value">${Util.formatNumber(r.value)}</div>
        </div>`).join('')}
    `;
  },

  renderChat() {
    const log = ChatAdapter.poll().slice(-40);
    const colorFor = (rarity) => RARITY_COLOR[rarity] || 'var(--accent-cyan)';
    return `
      <div class="chat-window">
        <div class="chat-messages" id="chat-messages">
          ${log.map(m => m.type === 'user'
        ? `<div class="chat-msg"><span class="who" style="color:var(--accent-cyan)">${m.who}:</span>${escapeHtml(m.text)}</div>`
        : `<div class="chat-msg" style="border-left:3px solid ${colorFor(m.rarity)}">${escapeHtml(m.text)}</div>`
      ).join('') || '<p class="muted">No messages yet. Say hi!</p>'}
        </div>
        <div class="chat-input-row">
          <input type="text" id="chat-input" placeholder="Say something..." maxlength="120">
          <button class="btn btn-primary btn-small" id="chat-send">Send</button>
        </div>
      </div>
    `;
  },

  renderStats() {
    const s = App.player.stats;
    const boxes = [
      ['Total Clicks', s.totalClicks], ['Total Coins Earned', Util.formatNumber(s.totalCoinsEarned)],
      ['Coins / Click', coinsPerClick(App.player)], ['Total Pets', s.totalPetsObtained],
      ['Shop Purchases', s.totalShopPurchases], ['Prestiges', s.prestiges],
      ['Play Time', `${Math.floor(s.playTimeSec / 60)}m`], ['Highest Level', s.highestLevel]
    ];
    return `<div class="stats-grid">${boxes.map(([l, v]) => `<div class="stat-box"><div class="val">${v}</div><div class="lbl">${l}</div></div>`).join('')}</div>`;
  },

  renderSettings() {
    const s = App.player.settings;
    return `
      <div class="settings-row">
        <span>🎵 Music</span>
        <label class="toggle"><input type="checkbox" data-setting="music" ${s.music ? 'checked' : ''}><span class="toggle-slider"></span></label>
      </div>
      <div class="settings-row">
        <span>🔊 Sound Effects</span>
        <label class="toggle"><input type="checkbox" data-setting="sfx" ${s.sfx ? 'checked' : ''}><span class="toggle-slider"></span></label>
      </div>
      <div class="settings-row">
        <span>🌙 Dark Mode</span>
        <label class="toggle"><input type="checkbox" data-setting="darkMode" ${s.darkMode ? 'checked' : ''}><span class="toggle-slider"></span></label>
      </div>
      <div class="settings-row" style="border:none; padding-top:20px; flex-direction:column; align-items:stretch; gap:10px;">
        <button class="danger-btn" id="reset-progress-btn">Reset Progress</button>
        <button class="btn btn-ghost" id="settings-logout-btn">Logout</button>
      </div>
    `;
  },

  bindPanelEvents(name) {
    const body = document.getElementById('panel-body');
    body.querySelectorAll('[data-buy]').forEach(btn => btn.onclick = () => Shop.buy(btn.dataset.buy));
    body.querySelectorAll('[data-equip]').forEach(btn => btn.onclick = () => Pets.toggleEquip(btn.dataset.equip));
    body.querySelectorAll('[data-pupgrade]').forEach(btn => btn.onclick = () => this.buyPrestigeUpgrade(btn.dataset.pupgrade));
    body.querySelectorAll('[data-claim]').forEach(btn => btn.onclick = () => {
      const [category, id] = btn.dataset.claim.split(':');
      Quests.claim(category, id);
    });
    body.querySelectorAll('[data-lb]').forEach(btn => btn.onclick = () => { this._lbMetric = btn.dataset.lb; this.render('leaderboard'); });
    body.querySelectorAll('[data-setting]').forEach(input => input.onchange = () => SettingsModule.toggle(input.dataset.setting));

    const prestigeBtn = document.getElementById('prestige-btn');
    if (prestigeBtn) prestigeBtn.onclick = () => Prestige.doPrestige();

    const spinModalBtn = document.getElementById('open-spin-modal');
    if (spinModalBtn) spinModalBtn.onclick = () => Modals.showSpin();

    const chatSend = document.getElementById('chat-send');
    if (chatSend) {
      const input = document.getElementById('chat-input');
      const send = () => { Chat.userMessage(input.value); input.value = ''; };
      chatSend.onclick = send;
      input.onkeydown = (e) => { if (e.key === 'Enter') send(); };
      const msgBox = document.getElementById('chat-messages');
      if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;
    }

    const resetBtn = document.getElementById('reset-progress-btn');
    if (resetBtn) resetBtn.onclick = () => {
      if (confirm('This will permanently erase all progress on this account. Continue?')) SettingsModule.resetProgress();
    };
    const settingsLogout = document.getElementById('settings-logout-btn');
    if (settingsLogout) settingsLogout.onclick = () => Auth.logout();
  },

  buyPrestigeUpgrade(id) {
    const p = App.player;
    const def = PRESTIGE_SHOP_ITEMS.find(d => d.id === id);
    const level = p.permUpgrades[id];
    if (level >= def.maxLevel) return;
    const cost = Math.round(def.baseCost * Math.pow(1.5, level));
    if (p.prestigeTokens < cost) { Notify.toast('Not enough tokens', `You need ${cost} prestige tokens.`, 'warn'); return; }
    p.prestigeTokens -= cost;
    p.permUpgrades[id] += 1;
    if (id === 'ps_autoclick') Game.resetAutoClickTimer();
    Notify.toast('Upgraded!', `${def.label} is now level ${p.permUpgrades[id]}.`, 'info');
    UI.updateStats();
    this.render('prestige');
    Game.saveNow();
  }
};

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/* ============================== BOOTSTRAP ========================================= */
document.addEventListener('DOMContentLoaded', () => {
  Auth.init();
});
