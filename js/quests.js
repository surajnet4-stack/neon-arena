/* NEON ARENA — randomised challenges, boss relic drops, and the endgame trial. */
"use strict";

/* ------------------------------------------------------------------ rarity */
const RARITY = {
  rare:    { name: "RARE",    col: "#6fb4ff" },
  epic:    { name: "EPIC",    col: "#c07bff" },
  mythic:  { name: "MYTHIC",  col: "#ffb347" },
  limited: { name: "LIMITED", col: "#ff5a2a" },
};

/* ---------------------------------------------------------------- cosmetics */
const COSMETICS = {
  sealflame:   { name: "SEALFLAME AURA",  kind: "aura",  col: "#ffb03c", rarity: "limited" },
  ownerhat:    { name: "OWNER'S HAT",     kind: "hat",   col: "#ffcf5a", rarity: "limited" },
  ownerfist:   { name: "OWNER'S FISTS",   kind: "fists", col: "#ff3d6d", rarity: "limited" },
  releasefist: { name: "RELEASE FISTS",   kind: "fists", col: "#3ce7ff", rarity: "limited" },
};

/* one redeem per save, matched case- and space-insensitively */
const CODES = [
  { code: "OWNERISSURAJ", coins: 5000, shards: 150, cosmetics: ["ownerhat", "ownerfist"], title: "THE OWNER", label: "OWNER'S GIFT" },
  { code: "RELEASE",      coins: 2500, shards: 75,  cosmetics: ["releasefist"], label: "RELEASE GIFT" },
];

/* ------------------------------------------------------- relic weapons (drops) */
const RELIC_WEAPONS = [
  { id: "ironoath", name: "IRON OATH", kind: "knuckle", dmg: 1.38, reach: 1.08, speed: 0.92, note: "Forged in the first court.", rarity: "rare", from: "raze" },
  { id: "stormcaller", name: "STORMCALLER", kind: "claw", dmg: 1.24, reach: 1.1, speed: 1.2, note: "Thunder still answers it.", rarity: "rare", from: "zephyr" },
  { id: "paleedge", name: "PALE EDGE", kind: "blade", dmg: 1.3, reach: 1.2, speed: 0.98, note: "Cold enough to cut a promise.", rarity: "rare", from: "frost" },
  { id: "mirrorfang", name: "MIRROR FANG", kind: "claw", dmg: 1.32, reach: 1.1, speed: 1.16, note: "It copies your best strike.", rarity: "epic", from: "volt" },
  { id: "cinderfang", name: "CINDERFANG", kind: "blade", dmg: 1.44, reach: 1.18, speed: 0.96, note: "Still hot from the forge.", rarity: "epic", from: "ember" },
  { id: "voidreaver", name: "VOID REAVER", kind: "staff", dmg: 1.52, reach: 1.34, speed: 0.9, note: "The seal's own tooth.", rarity: "mythic", from: "nox" },
  { id: "sealbreaker", name: "SEALBREAKER", kind: "blade", dmg: 1.65, reach: 1.28, speed: 1.0, note: "Only the trial grants this.", rarity: "limited", from: "trial" },
];

/* ------------------------------------------------------- relic techniques (drops) */
const RELIC_TECHS = [
  { id: "thunderclap", name: "THUNDERCLAP", glyph: "⚡", desc: "Three storm hits in one breath.", cd: 20, rarity: "rare", from: "zephyr" },
  { id: "solarjudge", name: "SOLAR JUDGEMENT", glyph: "☀", desc: "A pillar of fire for 26 damage.", cd: 24, rarity: "epic", from: "ember" },
  { id: "glaciertomb", name: "GLACIER TOMB", glyph: "❄", desc: "Freeze for 2s, shatter for 14.", cd: 22, rarity: "epic", from: "frost" },
  { id: "voidrend", name: "VOID REND", glyph: "✶", desc: "Tear the seal: 34 damage, long stun.", cd: 30, rarity: "mythic", from: "nox" },
];

/* ------------------------------------------------------------- champion drops */
const DROP_TABLE = {
  raze:   [{ id: "ironoath", kind: "weapon", rarity: "rare", base: 0.34 }],
  zephyr: [{ id: "stormcaller", kind: "weapon", rarity: "rare", base: 0.34 },
           { id: "thunderclap", kind: "tech", rarity: "rare", base: 0.3 }],
  frost:  [{ id: "paleedge", kind: "weapon", rarity: "rare", base: 0.34 },
           { id: "glaciertomb", kind: "tech", rarity: "epic", base: 0.13 }],
  volt:   [{ id: "mirrorfang", kind: "weapon", rarity: "epic", base: 0.16 }],
  ember:  [{ id: "cinderfang", kind: "weapon", rarity: "epic", base: 0.16 },
           { id: "solarjudge", kind: "tech", rarity: "epic", base: 0.13 }],
  nox:    [{ id: "voidreaver", kind: "weapon", rarity: "mythic", base: 0.07 },
           { id: "voidrend", kind: "tech", rarity: "mythic", base: 0.06 }],
};

/* relic items live in the normal weapon / ability tables once the game boots */
RELIC_WEAPONS.forEach((w) => {
  if (!WEAPONS.some((x) => x.id === w.id)) WEAPONS.push(Object.assign({}, w, { drop: w.rarity, price: 0 }));
});
RELIC_TECHS.forEach((t) => {
  if (!ABILITIES.some((x) => x.id === t.id)) ABILITIES.push({ id: t.id, name: t.name, desc: t.desc, cd: t.cd, coins: 0, shards: 0, glyph: t.glyph, drop: t.rarity });
});

/* ------------------------------------------------------------------ the trial */
const TRIAL = {
  id: "trial",
  name: "THE SEALBREAKER",
  sub: "ENDGAME · NIGHTMARE+ · ONE LOSS ENDS IT",
  stage: "caldera",
  foe: "nox",
  hp: 280,
  dmg: 1.9,
  ai: 2,
  armor: true,
  noheal: true,
  roundTime: 30 * 72,
  weapon: "voidreaver",
  reward: { coins: 1500, shards: 40 },
  requires: 120,
  cosmetic: { id: "sealflame", name: "SEALFLAME AURA", col: "#ffb03c", rarity: "limited" },
  weaponReward: "sealbreaker",
  title: "SEALBREAKER",
};

/* -------------------------------------------------------- random challenges */
const QUEST_TEMPLATES = [
  { type: "wins",     label: (n) => "WIN " + n + " MATCHES",                n: [2, 4], coins: [70, 120], shards: [0, 1] },
  { type: "courts",   label: (n) => "CLEAR " + n + " COURTS",               n: [1, 3], coins: [90, 150], shards: [1, 2] },
  { type: "supers",   label: (n) => "LAND " + n + " SUPER MOVES",           n: [2, 5], coins: [60, 100], shards: [0, 1] },
  { type: "damage",   label: (n) => "DEAL " + n + " DAMAGE",                n: [250, 600], coins: [70, 130], shards: [0, 1], step: 50 },
  { type: "abilities",label: (n) => "FIRE " + n + " ABILITIES",             n: [4, 8], coins: [60, 100], shards: [0, 1] },
  { type: "kos",      label: (n) => "KNOCK OUT " + n + " OPPONENTS",        n: [2, 4], coins: [70, 110], shards: [0, 1] },
  { type: "flawless", label: () => "CLEAR A COURT WITHOUT TAKING DAMAGE",   n: [1, 1], coins: [180, 240], shards: [2, 3] },
  { type: "champions",label: (n) => "DEFEAT " + n + " CHAMPION" + (n > 1 ? "S" : ""), n: [1, 2], coins: [160, 240], shards: [2, 4] },
];

const WEEKLY = { type: "weekly", label: "DEFEAT 3 CHAMPIONS THIS WEEK", goal: 3, coins: 600, shards: 12 };

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pick(rnd, arr) { return arr[Math.floor(rnd() * arr.length) % arr.length]; }
function range(rnd, r) { return Math.round(r[0] + rnd() * (r[1] - r[0])); }
function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

const QUEST = {
  /* ---- setup ---- */
  init() {
    this.ensure();
    const grab = (id, ev, fn) => { const el = document.getElementById(id); if (el) el.addEventListener(ev, fn); };
    grab("trials-close", "click", () => closeSheet("trials"));
    grab("trial-start", "click", () => {
      const btn = document.getElementById("trial-start");
      if (btn && btn.disabled) { AUDIO.play("deny"); return; }
      closeSheet("trials");
      GAME.startTrial();
    });
    const cosWrap = document.getElementById("cosmetics-list");
    if (cosWrap) cosWrap.addEventListener("click", (e) => {
      const b = e.target.closest("[data-cosmetic]");
      if (!b) return;
      AUDIO.resume();
      this.equipCosmetic(b.getAttribute("data-cosmetic"));
      renderCosmetics();
      AUDIO.play("ui");
    });
    const codeBtn = document.getElementById("code-redeem");
    const codeInput = document.getElementById("code-input");
    const submitCode = () => {
      const res = this.redeem(codeInput ? codeInput.value : "");
      const msg = document.getElementById("code-msg");
      if (msg) {
        msg.textContent = res.ok ? res.msg : res.msg;
        msg.style.color = res.ok ? "#9fe8c8" : "#ff8f6a";
      }
      if (res.ok) {
        AUDIO.play("buy");
        toast(res.def.label + " · " + res.msg);
        if (codeInput) codeInput.value = "";
        renderCosmetics();
      } else {
        AUDIO.play("deny");
      }
    };
    if (codeBtn) codeBtn.addEventListener("click", submitCode);
    if (codeInput) codeInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); submitCode(); } });
    const restore = document.getElementById("opt-restore");
    if (restore) restore.addEventListener("click", () => {
      if (!window.confirm("Restore the backup save from the last write?")) return;
      if (SAVE.restoreBackup()) location.reload();
      else toast("NO BACKUP FOUND");
    });
    const list = document.getElementById("daily-list");
    if (list) {
      list.addEventListener("click", (e) => {
        const r = e.target.closest("[data-reroll]");
        if (r) { this.reroll(parseInt(r.getAttribute("data-reroll"), 10)); return; }
        const t = e.target.closest("[data-trial]");
        if (t) { openSheet("trials"); if (typeof renderTrialSheet === "function") renderTrialSheet(); }
      });
    }
    this.render();
    this.updateBadge();
  },

  ensure() {
    const s = SAVE.data;
    const day = todayKey();
    if (!s.challenges) s.challenges = { day: "", seed: 1, rerolls: 0, list: [], weekly: { prog: 0, claimed: false, week: "" } };
    const week = (() => {
      const d = new Date();
      const oneJan = new Date(d.getFullYear(), 0, 1);
      return d.getFullYear() + "-W" + Math.ceil(((d - oneJan) / 86400000 + oneJan.getDay() + 1) / 7);
    })();
    if (!s.challenges.weekly || s.challenges.weekly.week !== week) {
      s.challenges.weekly = { week, prog: 0, claimed: false };
    }
    if (s.challenges.day !== day || !Array.isArray(s.challenges.list) || s.challenges.list.length !== 4) {
      s.challenges.day = day;
      s.challenges.seed = (Date.now() ^ (Math.random() * 1e9)) | 0;
      s.challenges.rerolls = 0;
      s.challenges.list = this.generate(s.challenges.seed, 4);
      SAVE.write();
    }
  },

  generate(seed, count, exclude) {
    const rnd = mulberry32(seed);
    const pool = QUEST_TEMPLATES.slice();
    const out = [];
    for (let i = 0; i < count && pool.length; i++) {
      const ti = Math.floor(rnd() * pool.length) % pool.length;
      const t = pool.splice(ti, 1)[0];
      if (exclude && exclude.indexOf(t.type) >= 0) { i--; continue; }
      const goal = range(rnd, t.n);
      const coins = Math.round(range(rnd, t.coins) / 5) * 5;
      const shards = range(rnd, t.shards);
      out.push({
        id: t.type + "-" + Math.floor(rnd() * 1e6),
        type: t.type,
        label: t.label(goal),
        goal,
        prog: 0,
        coins,
        shards,
        claimed: false,
      });
    }
    return out;
  },

  /* ---- tracking: called from the fight ---- */
  event(type, data) {
    const s = SAVE.data;
    if (!s.challenges) return;
    let touched = false;
    s.challenges.list.forEach((q) => {
      if (q.claimed || q.prog >= q.goal) return;
      let add = 0;
      if (type === "win" && q.type === "wins") add = 1;
      else if (type === "clear" && q.type === "courts") add = 1;
      else if (type === "super" && q.type === "supers") add = 1;
      else if (type === "damage" && q.type === "damage") add = data.amount || 0;
      else if (type === "ability" && q.type === "abilities") add = 1;
      else if (type === "ko" && q.type === "kos") add = 1;
      else if (type === "clear" && q.type === "champions" && data.boss) add = 1;
      else if (type === "clear" && q.type === "flawless" && data.hpFrac >= 0.999) add = 1;
      if (add > 0) {
        q.prog = Math.min(q.goal, q.prog + add);
        touched = true;
      }
    });
    const w = s.challenges.weekly;
    if (!w.claimed && type === "clear" && data.boss) {
      w.prog = Math.min(WEEKLY.goal, (w.prog || 0) + 1);
      touched = true;
    }
    if (touched) {
      SAVE.write();
      this.render();
      this.updateBadge();
    }
  },

  claimable() {
    const s = SAVE.data;
    if (!s.challenges) return 0;
    return s.challenges.list.filter((q) => !q.claimed && q.prog >= q.goal).length +
      (s.challenges.weekly && !s.challenges.weekly.claimed && s.challenges.weekly.prog >= WEEKLY.goal ? 1 : 0);
  },

  updateBadge() {
    const b = document.getElementById("btn-daily");
    if (b) b.classList.toggle("hasreward", this.claimable() > 0);
  },

  /* ---- claim / reroll ---- */
  claim(i) {
    const s = SAVE.data;
    const q = s.challenges.list[i];
    if (!q || q.claimed || q.prog < q.goal) { AUDIO.play("deny"); return false; }
    q.claimed = true;
    SAVE.data.coins += q.coins;
    SAVE.data.shards = (SAVE.data.shards || 0) + (q.shards || 0);
    SAVE.write();
    AUDIO.play("buy");
    toast("+" + q.coins + " ◈" + (q.shards ? " · +" + q.shards + " ✦" : ""));
    this.render();
    this.updateBadge();
    refreshMenus();
    return true;
  },

  claimWeekly() {
    const w = SAVE.data.challenges.weekly;
    if (!w || w.claimed || w.prog < WEEKLY.goal) { AUDIO.play("deny"); return false; }
    w.claimed = true;
    SAVE.data.coins += WEEKLY.coins;
    SAVE.data.shards = (SAVE.data.shards || 0) + WEEKLY.shards;
    SAVE.write();
    AUDIO.play("buy");
    toast("+" + WEEKLY.coins + " ◈ · +" + WEEKLY.shards + " ✦");
    this.render();
    this.updateBadge();
    refreshMenus();
    return true;
  },

  claimAll() {
    const n = this.claimable();
    SAVE.data.challenges.list.forEach((q, i) => { if (!q.claimed && q.prog >= q.goal) this.claim(i); });
    if (SAVE.data.challenges.weekly.prog >= WEEKLY.goal && !SAVE.data.challenges.weekly.claimed) this.claimWeekly();
    if (!n) AUDIO.play("deny");
    this.render();
  },

  reroll(i) {
    const s = SAVE.data;
    if ((s.coins || 0) < 80) { AUDIO.play("deny"); toast("REROLL COSTS ◈ 80"); return; }
    s.coins -= 80;
    s.challenges.rerolls = (s.challenges.rerolls || 0) + 1;
    const exclude = s.challenges.list.map((q) => q.type);
    exclude.splice(i, 1);
    const fresh = this.generate((s.challenges.seed ^ (s.challenges.rerolls * 7919)) | 0, 1, exclude);
    if (fresh.length) s.challenges.list[i] = fresh[0];
    SAVE.write();
    AUDIO.play("ui");
    toast("CHALLENGE REROLLED");
    this.render();
    refreshMenus();
  },

  /* ---- boss drops ---- */
  owned(kind, id) {
    if (kind === "weapon") return SAVE.data.weapons.indexOf(id) >= 0;
    return SAVE.data.abilities.indexOf(id) >= 0;
  },

  rollBossDrop(foeId) {
    const table = DROP_TABLE[foeId];
    if (!table) return null;
    const s = SAVE.data;
    if (!s.pity) s.pity = {};
    const open = table.filter((d) => !this.owned(d.kind, d.id));
    if (!open.length) return null;
    let won = null;
    open.forEach((d) => {
      if (won) return;
      const pity = s.pity[d.id] || 0;
      const chance = d.base + pity;
      if (Math.random() < chance) won = d;
    });
    if (won) {
      s.pity[won.id] = 0;
      if (won.kind === "weapon") s.weapons.push(won.id);
      else s.abilities.push(won.id);
    } else {
      open.forEach((d) => { s.pity[d.id] = Math.min(0.5, (s.pity[d.id] || 0) + 0.04); });
    }
    SAVE.write();
    if (!won) return null;
    const item = won.kind === "weapon"
      ? RELIC_WEAPONS.find((w) => w.id === won.id) || WEAPONS.find((w) => w.id === won.id)
      : abilityById(won.id);
    return { kind: won.kind, rarity: won.rarity, name: item ? item.name : won.id, id: won.id };
  },

  /* ---- cosmetics + codes ---- */
  normalizeCode(v) {
    return String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  },

  redeem(raw) {
    const key = this.normalizeCode(raw);
    const def = CODES.find((c) => c.code === key);
    if (!def) return { ok: false, msg: "INVALID CODE" };
    const s = SAVE.data;
    if (!s.codes) s.codes = {};
    if (s.codes[key]) return { ok: false, msg: "CODE ALREADY REDEEMED" };
    s.codes[key] = Date.now();
    s.coins += def.coins;
    s.shards = (s.shards || 0) + def.shards;
    if (!Array.isArray(s.cosmetics)) s.cosmetics = [];
    def.cosmetics.forEach((id) => { if (s.cosmetics.indexOf(id) < 0) s.cosmetics.push(id); });
    def.cosmetics.forEach((id) => {
      const cos = COSMETICS[id];
      if (cos && !s.wear[cos.kind]) s.wear[cos.kind] = id;
    });
    if (def.title && !s.title) s.title = def.title;
    s.aura = s.wear.aura || s.aura;
    SAVE.write();
    if (GAME.applyCosmetics) GAME.applyCosmetics();
    refreshMenus();
    return { ok: true, def, msg: "+" + def.coins + " ◈ · +" + def.shards + " ✦" };
  },

  equipCosmetic(id) {
    const cos = COSMETICS[id];
    if (!cos || (SAVE.data.cosmetics || []).indexOf(id) < 0) return false;
    if (!SAVE.data.wear) SAVE.data.wear = { aura: null, hat: null, fists: null };
    SAVE.data.wear[cos.kind] = SAVE.data.wear[cos.kind] === id ? null : id;
    SAVE.data.aura = SAVE.data.wear.aura || SAVE.data.aura;
    SAVE.write();
    if (GAME.applyCosmetics) GAME.applyCosmetics();
    refreshMenus();
    return true;
  },

  /* ---- trial ---- */
  trialUnlocked() {
    if (this.trialCleared()) return true;
    return Object.keys(SAVE.data.story.cleared || {}).length >= TRIAL.requires;
  },
  trialCleared() {
    return !!(SAVE.data.trial && SAVE.data.trial.cleared);
  },
  grantTrial() {
    const s = SAVE.data;
    s.trial = Object.assign({ clears: 0, attempts: 0, cleared: false }, s.trial || {});
    s.trial.clears = (s.trial.clears || 0) + 1;
    const unlocked = [];
    if (s.trial.clears === 1) {
      if (s.weapons.indexOf(TRIAL.weaponReward) < 0) { s.weapons.push(TRIAL.weaponReward); unlocked.push("SEALBREAKER"); }
      if (!s.cosmetics) s.cosmetics = [];
      if (s.cosmetics.indexOf(TRIAL.cosmetic.id) < 0) { s.cosmetics.push(TRIAL.cosmetic.id); unlocked.push(TRIAL.cosmetic.name); }
      s.aura = TRIAL.cosmetic.id;
      if (!s.wear) s.wear = { aura: null, hat: null, fists: null };
      s.wear.aura = TRIAL.cosmetic.id;
      s.title = TRIAL.title;
    }
    s.trial.cleared = true;
    s.coins += TRIAL.reward.coins;
    s.shards = (s.shards || 0) + TRIAL.reward.shards;
    SAVE.write();
    return unlocked;
  },

  /* ---- panel ---- */
  render() {
    const list = document.getElementById("daily-list");
    if (!list) return;
    if (!SAVE.data.challenges || !Array.isArray(SAVE.data.challenges.list) || !SAVE.data.challenges.list.length) return;
    const s = SAVE.data;
    const day = s.challenges.day;
    const weekly = s.challenges.weekly;
    const trial = TRIAL;
    const unlocked = this.trialUnlocked();
    const cleared = this.trialCleared();
    const beta = s.story.cleared ? Object.keys(s.story.cleared).length : 0;

    list.innerHTML =
      `<div class="qhead"><b>TODAY · ${day}</b><span>RANDOMISED · TRACKED AUTOMATICALLY</span><button class="qall" id="quest-claim-all"${this.claimable() ? "" : " disabled"}>CLAIM ALL</button></div>` +
      `<div class="qitem trial${cleared ? " done" : ""}">` +
        `<div class="qtop"><b>${trial.name}</b><span class="qreward">LIMITED</span></div>` +
        `<div class="qdesc">Nightmare+ · 280 HP boss with super armour · one loss ends it. First clear grants the SEALFLAME aura, the SEALBREAKER blade and the SEALBREAKER title.</div>` +
        `<div class="qfoot"><span>${cleared ? "CLEARED · LIMITED REWARD CLAIMED" : unlocked ? "READY" : beta + " / " + trial.requires + " COURTS CLEARED"}</span>` +
          `<button class="qclaim" data-trial="1"${cleared ? " disabled" : ""}>${cleared ? "CLEARED" : unlocked ? "VIEW" : "LOCKED"}</button></div>` +
      `</div>` +
      `<div class="qitem weekly">` +
        `<div class="qtop"><b>${WEEKLY.label}</b><span class="qreward">+${WEEKLY.coins} ◈ · +${WEEKLY.shards} ✦</span></div>` +
        `<div class="qbar"><i style="width:${Math.min(100, ((weekly.prog || 0) / WEEKLY.goal) * 100)}%"></i></div>` +
        `<div class="qfoot"><span>${Math.min(WEEKLY.goal, weekly.prog || 0)} / ${WEEKLY.goal}</span>` +
          `<button class="qclaim" data-quest-weekly="1"${weekly.claimed ? " disabled" : weekly.prog >= WEEKLY.goal ? "" : " disabled"}>${weekly.claimed ? "CLAIMED" : "CLAIM"}</button></div>` +
      `</div>` +
      s.challenges.list.map((q, i) => this.card(q, i)).join("");

    const all = document.getElementById("quest-claim-all");
    if (all) all.addEventListener("click", () => this.claimAll());
    list.querySelectorAll("[data-quest]").forEach((b) => {
      b.addEventListener("click", () => this.claim(parseInt(b.getAttribute("data-quest"), 10)));
    });
    list.querySelectorAll("[data-quest-weekly]").forEach((b) => {
      b.addEventListener("click", () => this.claimWeekly());
    });
    const title = document.querySelector("#daily h1");
    if (title) title.textContent = "CHALLENGES";
    const sub = document.querySelector("#daily .sub");
    if (sub) sub.textContent = "Randomised daily bounties · progress is tracked for you";
  },

  card(q, i) {
    const pct = Math.min(100, (q.prog / q.goal) * 100);
    const done = q.prog >= q.goal;
    return `<div class="qitem${q.claimed ? " claimed" : ""}${done && !q.claimed ? " ready" : ""}">` +
      `<div class="qtop"><b>${q.label}</b><span class="qreward">+${q.coins} ◈${q.shards ? " · +" + q.shards + " ✦" : ""}</span></div>` +
      `<div class="qbar"><i style="width:${pct}%"></i></div>` +
      `<div class="qfoot"><span>${Math.min(q.goal, q.prog)} / ${q.goal}</span>` +
        `<button class="qreroll" data-reroll="${i}" title="Reroll for 80 coins">⟳</button>` +
        `<button class="qclaim" data-quest="${i}"${q.claimed || !done ? " disabled" : ""}>${q.claimed ? "CLAIMED" : done ? "CLAIM" : "IN PROGRESS"}</button></div>` +
    `</div>`;
  },
};

/* --------------------------------------------------------- cosmetic equipping */
function renderCosmetics() {
  const wrap = document.getElementById("cosmetics-list");
  if (!wrap) return;
  const owned = SAVE.data.cosmetics || [];
  if (!owned.length) {
    wrap.innerHTML = '<span class="cosempty">None yet - clear the trial or redeem a code.</span>';
    return;
  }
  wrap.innerHTML = owned.map((id) => {
    const c = COSMETICS[id];
    if (!c) return "";
    const on = SAVE.data.wear && SAVE.data.wear[c.kind] === id;
    return `<button class="coschip${on ? " on" : ""}" data-cosmetic="${id}" style="--ac:${c.col}">${c.name}</button>`;
  }).join("");
}

GAME.applyCosmetics = function () {
  const w = SAVE.data.wear || {};
  const hat = w.hat && COSMETICS[w.hat] ? hexRGB(COSMETICS[w.hat].col) : null;
  const fists = w.fists && COSMETICS[w.fists] ? hexRGB(COSMETICS[w.fists].col) : null;
  const only = (f, i) => {
    if (!f || !f.v) return;
    f.v.hat = i === 0 && hat ? hat : null;
    f.v.fistfx = i === 0 ? fists : null;
  };
  only(this.p1, 0);
  only(this.p2, 1);
};

/* renders the challenges sheet through the existing menu hook */
renderDailies = function () { QUEST.render(); };
GAME.claimDaily = function (i) { return QUEST.claim(i); };

window.addEventListener("load", () => {
  setTimeout(() => {
    if (typeof GAME === "undefined" || !GAME.p1) return;
    try { QUEST.init(); } catch (e) { console.error("quests", e); }
  }, 0);
});
