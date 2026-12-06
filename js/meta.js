/* NEON ARENA — story mode, cutscenes, skills and training. Loaded after main.js. */
"use strict";

/* ------------------------------------------------------------- story helpers */
function storyCleared(idx) { return !!SAVE.data.story.cleared[String(idx)]; }
function storyStars(idx) { return SAVE.data.story.stars[String(idx)] || 0; }
function storyUnlocked(idx) {
  if (idx <= 0) return true;
  return storyCleared(idx - 1);
}
function currentMode() {
  return STORY_MODES.find((m) => m.id === SAVE.data.story.mode) || STORY_MODES[0];
}
function chapterSceneKey(key) {
  const n = parseInt(String(key).replace(/\D/g, ""), 10) || 1;
  return CHAPTERS[Math.max(0, Math.min(CHAPTERS.length - 1, n - 1))];
}

/* --------------------------------------------------------------- game verbs */
Object.assign(GAME, {
  /* ---- start a story level ---- */
  startStory(idx) {
    if (!storyUnlocked(idx)) { toast("CLEAR THE PREVIOUS COURT FIRST"); AUDIO.play("deny"); return; }
    const lv = levelAt(idx);
    const mode = currentMode();
    this.training = false;
    this.endless = false;
    this.storyIdx = idx;
    this.storyLevel = lv;
    this.storyModeData = mode;
    this.noHeal = false;
    this.roundTime = 4320;
    this.p1 = FIGHT.create(charById(SAVE.data.char), 0, false, weaponById(SAVE.data.weapon));
    this.p2 = FIGHT.create(charById(lv.foe), 1, true, weaponById(lv.weapon));
    const hpMul = (1 + lv.tier * 0.12 + (lv.boss ? 0.35 : lv.elite ? 0.15 : 0)) * mode.hp;
    this.p2.maxHp = Math.round(100 * hpMul);
    this.p2.hp = this.p2.maxHp;
    this.p2.dmgMul = (1 + lv.tier * 0.08 + (lv.boss ? 0.2 : 0)) * mode.dmg;
    this.p2.superArmor = lv.mod.id === "armor";
    // AI rank climbs with chapter tier, elite/champion status and story mode
    const skill = clamp(lv.tier * 0.75 + (mode.ai || 0) * 1.2 + (lv.elite ? 0.45 : 0) + (lv.boss ? 0.85 : 0), 0, 3);
    this.p2.ai.skill = skill;
    this.p2.name2 = lv.name;
    this.difficulty = Math.min(3, Math.round(skill));
    FIGHT.shots.length = 0;
    this.rounds = [0, 0];
    this.award = 0;
    this.streak = 0;
    this.runCoins = 0;
    this.loadStage(stageById(lv.stage));
    this.applyLevelMods(lv);
    SAVE.data.story.level = Math.max(SAVE.data.story.level || 0, idx);
    SAVE.write();
    this.enterArena();
    banner(lv.boss ? "CHAMPION" : lv.elite ? "ELITE" : "COURT " + (lv.li + 1), "round", 1200);
  },

  applyLevelMods(lv) {
    this.roundTime = 4320;
    const m = lv.mod.id;
    if (m === "timer") this.roundTime = 40 * 72;
    else if (m === "rage") this.p2.dmgMul *= 1.35;
    else if (m === "glass") { this.p1.dmgMul = 1.5; this.p2.dmgMul *= 1.5; }
    else if (m === "fast") this.p2.speedMul = 1.3;
    else if (m === "charge") this.p1.meter = 60;
    else if (m === "sudden") { this.p1.hp = 55; this.p2.hp = Math.min(this.p2.hp, 55); }
    else if (m === "noheal") this.noHeal = true;
  },

  /* ---- story result panel ---- */
  storyMatchEnd(pWin) {
    const lv = this.storyLevel;
    const mode = this.storyModeData || currentMode();
    this.mode = "matchEnd";
    document.getElementById("touch").classList.remove("on");
    document.getElementById("hud").classList.remove("on");
    const lose = pWin ? this.p2 : this.p1;
    lose.state = "lose";
    lose.anim = "lose";
    lose.animFrame = 0;
    AUDIO.play(pWin ? "win" : "ko");

    let stars = 0, coins = 0, shards = 0, first = false, drop = null;
    const key = String(lv.idx);
    if (pWin) {
      first = !SAVE.data.story.cleared[key];
      const frac = this.p1.hp / this.p1.maxHp;
      stars = frac >= 0.8 ? 3 : frac >= 0.5 ? 2 : 1;
      if (this.rounds[1] === 0 && stars < 2) stars = 2;
      coins = Math.round(lv.coins * mode.reward * (first ? 1 : 0.4) * (this.p1.coinMul || 1));
      shards = first ? lv.shards : Math.max(1, Math.round(lv.shards * 0.3));
      SAVE.data.story.cleared[key] = true;
      SAVE.data.story.stars[key] = Math.max(storyStars(lv.idx), stars);
      SAVE.data.story.level = Math.max(SAVE.data.story.level || 0, lv.idx + 1);
      SAVE.data.shards = (SAVE.data.shards || 0) + shards;
      this.addCoins(coins);
      this.storyLastStars = stars;
      // champions carry a relic drop table; every kill pushes the pity counter
      if (lv.boss && typeof QUEST !== "undefined") drop = QUEST.rollBossDrop(lv.foe);
      if (typeof QUEST !== "undefined") {
        QUEST.event("win", {});
        QUEST.event("clear", { boss: lv.boss, hpFrac: this.p1.hp / this.p1.maxHp });
      }
    } else {
      coins = 12;
      this.addCoins(coins);
    }
    SAVE.data.stats.matches++;
    if (pWin) { SAVE.data.stats.wins++; SAVE.data.dailies.wins++; }
    SAVE.write();

    // chapter outro waits until the player leaves the panel
    this._pendingScene = null;
    if (pWin && lv.boss) {
      const ch = chapterOf(lv.idx);
      if (!SAVE.data.story.seen[ch.outro]) this._pendingScene = ch.outro;
    }

    const title = document.getElementById("result-title");
    title.textContent = pWin ? (lv.boss ? "COURT CONQUERED" : "COURT CLEARED") : "DEFEAT";
    title.className = pWin ? "win" : "lose";
    document.getElementById("result-sub").textContent =
      lv.name + " · " + chapterOf(lv.idx).name + " · " + this.rounds[0] + "—" + this.rounds[1];
    const starsEl = document.getElementById("result-stars");
    if (starsEl) starsEl.innerHTML = [0, 1, 2].map((i) => `<i class="${i < stars ? "on" : ""}">★</i>`).join("");
    const rc = document.getElementById("result-coins");
    if (rc) rc.innerHTML = pWin
      ? "+" + coins + " ◈ COINS · +" + shards + " ✦ AETHER" + (first ? " · FIRST CLEAR" : " · REPEAT")
      : "+" + coins + " ◈ · NO AETHER";

    const dropEl = document.getElementById("result-drop");
    if (dropEl) {
      const r = drop ? (RARITY[drop.rarity] || RARITY.rare) : null;
      dropEl.innerHTML = drop
        ? `<span class="droplabel">${r.name} DROP</span><b style="color:${r.col}">${drop.name}</b><span class="dropsub">${drop.kind === "weapon" ? "RELIC WEAPON" : "RELIC TECHNIQUE"} · UNLOCKED</span>`
        : "";
      dropEl.classList.toggle("on", !!drop);
    }
    const next = document.getElementById("result-next");
    const storyBtn = document.getElementById("result-story");
    const rematch = document.getElementById("result-rematch");
    const change = document.getElementById("result-change");
    if (next) next.style.display = pWin && lv.idx < LEVELS.length - 1 ? "" : "none";
    if (storyBtn) { storyBtn.style.display = ""; storyBtn.textContent = "Story map"; }
    if (rematch) rematch.style.display = "";
    if (change) change.style.display = "none";
    document.getElementById("result").classList.add("on");
    this._resultAt = performance.now();
  },

  consumeOutro(done) {
    const key = this._pendingScene;
    this._pendingScene = null;
    if (key && !SAVE.data.story.seen[key]) this.playScene(key, done);
    else done();
  },

  storyNext() {
    document.getElementById("result").classList.remove("on");
    const idx = Math.min(LEVELS.length - 1, (this.storyIdx || 0) + 1);
    this.consumeOutro(() => {
      const ch = chapterOf(idx);
      if (idx % 12 === 0 && !SAVE.data.story.seen[ch.intro]) this.playScene(ch.intro, () => this.startStory(idx));
      else this.startStory(idx);
    });
  },

  storyMap() {
    document.getElementById("result").classList.remove("on");
    document.getElementById("hud").classList.remove("on");
    document.getElementById("touch").classList.remove("on");
    this.storyIdx = null;
    this.mode = "attract";
    this.consumeOutro(() => {
      const at = Math.max(0, Math.min(LEVELS.length - 1, SAVE.data.story.level || 0));
      STORY_CH = Math.floor(at / 12);
      STORY_SEL = at;
      showScreen("s-story");
      renderStory();
      AUDIO.play("ui");
    });
  },

  /* ---- training ---- */
  startTraining(dummyIdx) {
    this.training = true;
    this.storyIdx = null;
    this.storyLevel = null;
    this.endless = false;
    this.roundTime = 4320;
    this.noHeal = false;
    this.p1 = FIGHT.create(charById(SAVE.data.char), 0, false, weaponById(SAVE.data.weapon));
    this.p2 = FIGHT.create(CHAR_DEFS[dummyIdx] || CHAR_DEFS[2], 1, true, weaponById(SAVE.data.weapon));
    this.p2.maxHp = 1000;
    this.p2.hp = 1000;
    this.difficulty = SAVE.data.trainingAggro ? 2 : 0;
    this.p2.ai.skill = SAVE.data.trainingAggro ? 1.6 : 0.25;
    this.rounds = [0, 0];
    this.loadStage(stageById(SAVE.data.stage));
    this.enterArena();
    document.getElementById("hud").classList.add("training");
    banner("TRAINING", "round", 1500);
  },

  /* ---- cutscenes ---- */
  playScene(key, done) {
    const sc = SCENES[key];
    if (!sc) { if (done) done(); return; }
    SAVE.data.story.seen[key] = true;
    SAVE.write();
    const ch = chapterSceneKey(key);
    this.scene = { key, sc, shot: 0, line: 0, shown: 0, t: 0, done: done || null };
    this.mode = "scene";
    this.storyIdx = null;
    INPUT.clear();
    showScreen(null);
    document.querySelectorAll(".sheet.on").forEach((s) => s.classList.remove("on"));
    document.getElementById("hud").classList.remove("on");
    document.getElementById("touch").classList.remove("on");
    const el = document.getElementById("scene");
    el.classList.add("on");
    document.getElementById("scene-chapter").textContent = sc.chapter;
    document.getElementById("scene-title").textContent = sc.title;
    document.getElementById("scene-count").textContent = "1 / " + sc.lines.length;
    // set the court for the backdrop
    this.loadStage(stageById(ch.stage));
    this.p1 = FIGHT.create(charById(SAVE.data.char), 0, false, weaponById(SAVE.data.weapon));
    this.p2 = FIGHT.create(charById(ch.boss), 1, true, WEAPONS[0]);
    FIGHT.reset(this.p1, -1.35, 1);
    FIGHT.reset(this.p2, 1.35, -1);
    this.p1.invuln = 99999;
    this.p2.invuln = 99999;
    this.cam = { x: sc.shots[0].cam[0], y: sc.shots[0].cam[1], z: sc.shots[0].cam[2], tx: sc.shots[0].look[0], ty: sc.shots[0].look[1] };
    this.setSceneLine(0);
  },

  setSceneLine(i) {
    const s = this.scene;
    if (!s) return;
    s.line = i;
    s.shown = 0;
    s.shot = Math.min(i, s.sc.shots.length - 1);
    const ln = s.sc.lines[i];
    document.getElementById("scene-who").textContent = ln.who;
    document.getElementById("scene-line").textContent = "";
    document.getElementById("scene-count").textContent = (i + 1) + " / " + s.sc.lines.length;
  },

  sceneTick(dt) {
    const s = this.scene;
    if (!s) return;
    s.t += dt;
    const ln = s.sc.lines[s.line];
    if (ln && s.shown < ln.text.length) {
      s.shown = Math.min(ln.text.length, s.shown + dt * 52);
      document.getElementById("scene-line").textContent = ln.text.slice(0, Math.floor(s.shown));
    }
    // fighters breathe normally throughout
    FIGHT.animate(this.p1, dt);
    FIGHT.animate(this.p2, dt);
  },

  advanceScene() {
    const s = this.scene;
    if (!s) return;
    const ln = s.sc.lines[s.line];
    if (ln && s.shown < ln.text.length) {
      s.shown = ln.text.length;
      document.getElementById("scene-line").textContent = ln.text;
      return;
    }
    if (s.line < s.sc.lines.length - 1) this.setSceneLine(s.line + 1);
    else this.endScene();
  },

  endScene() {
    const s = this.scene;
    this.scene = null;
    document.getElementById("scene").classList.remove("on");
    this.mode = "attract";
    this.p1.invuln = 0;
    this.p2.invuln = 0;
    if (s && s.done) s.done();
  },
});

/* ------------------------------------------------------------- endgame trial */
Object.assign(GAME, {
  startTrial() {
    if (typeof QUEST === "undefined" || !QUEST.trialUnlocked()) {
      toast("CLEAR ALL " + (typeof TRIAL !== "undefined" ? TRIAL.requires : 120) + " COURTS FIRST");
      AUDIO.play("deny");
      return;
    }
    this.trialMode = true;
    this.storyIdx = null;
    this.storyLevel = null;
    this.training = false;
    this.endless = false;
    this.noHeal = !!TRIAL.noheal;
    this.roundTime = TRIAL.roundTime;
    this.p1 = FIGHT.create(charById(SAVE.data.char), 0, false, weaponById(SAVE.data.weapon));
    this.p2 = FIGHT.create(charById(TRIAL.foe), 1, true, weaponById(TRIAL.weapon));
    this.p2.maxHp = TRIAL.hp;
    this.p2.hp = TRIAL.hp;
    this.p2.dmgMul = TRIAL.dmg;
    this.p2.superArmor = !!TRIAL.armor;
    this.p2.ai.skill = 3;
    this.difficulty = TRIAL.ai;
    FIGHT.shots.length = 0;
    this.rounds = [0, 0];
    this.award = 0;
    this.loadStage(stageById(TRIAL.stage));
    SAVE.data.trial = Object.assign({ attempts: 0, clears: 0, cleared: false }, SAVE.data.trial || {});
    SAVE.data.trial.attempts = (SAVE.data.trial.attempts || 0) + 1;
    SAVE.write();
    this.enterArena();
    document.getElementById("hud").classList.add("trial");
    banner("THE TRIAL", "ko", 1600);
  },

  trialEnd(pWin) {
    this.mode = "matchEnd";
    document.getElementById("hud").classList.remove("on");
    document.getElementById("touch").classList.remove("on");
    const lose = pWin ? this.p2 : this.p1;
    lose.state = "lose";
    lose.anim = "lose";
    lose.animFrame = 0;
    AUDIO.play(pWin ? "win" : "ko");
    let granted = [];
    if (pWin) {
      granted = QUEST.grantTrial();
      QUEST.event("clear", { boss: true, hpFrac: this.p1.hp / this.p1.maxHp });
    }
    SAVE.data.stats.matches++;
    if (pWin) SAVE.data.stats.wins++;
    SAVE.write();
    const title = document.getElementById("result-title");
    title.textContent = pWin ? "SEALBREAKER" : "TRIAL FAILED";
    title.className = pWin ? "win" : "lose";
    document.getElementById("result-sub").textContent = "THE SEALBREAKER · ONE LOSS ENDS IT · ATTEMPT " + ((SAVE.data.trial.attempts || 1));
    const starsEl = document.getElementById("result-stars");
    if (starsEl) starsEl.innerHTML = pWin ? '<i class="on">★</i><i class="on">★</i><i class="on">★</i>' : "";
    const rc = document.getElementById("result-coins");
    if (rc) rc.innerHTML = pWin ? "+" + TRIAL.reward.coins + " ◈ · +" + TRIAL.reward.shards + " ✦" : "NO REWARD · THE TRIAL KEEPS ITS SEAL";
    const dropEl = document.getElementById("result-drop");
    if (dropEl) {
      dropEl.classList.add("on");
      dropEl.innerHTML = pWin
        ? `<span class="droplabel">LIMITED</span><b style="color:#ff5a2a">${granted.length ? granted.join(" · ") : "ALREADY GRANTED"}</b><span class="dropsub">SEALBREAKER BLADE · SEALFLAME AURA · SEALBREAKER TITLE</span>`
        : `<span class="droplabel">LIMITED</span><b style="color:#ff5a2a">THE SEALFLAME AWAITS</b><span class="dropsub">ONE CLEAR GRANTS THE AURA, THE BLADE AND THE TITLE</span>`;
    }
    const next = document.getElementById("result-next");
    if (next) next.style.display = "none";
    const storyBtn = document.getElementById("result-story");
    if (storyBtn) { storyBtn.style.display = ""; storyBtn.textContent = "Trials"; }
    const change = document.getElementById("result-change");
    if (change) change.style.display = "none";
    document.getElementById("result").classList.add("on");
  },
});

function renderTrialSheet() {
  const el = document.getElementById("trial-status");
  const btn = document.getElementById("trial-start");
  if (!el || typeof QUEST === "undefined") return;
  const courts = Object.keys(SAVE.data.story.cleared || {}).length;
  const unlocked = QUEST.trialUnlocked();
  const cleared = QUEST.trialCleared();
  const t = SAVE.data.trial || {};
  el.innerHTML =
    `<div class="sdrow"><span>REQUIREMENT</span><b>${courts} / ${TRIAL.requires} COURTS</b></div>` +
    `<div class="sdrow"><span>DIFFICULTY</span><b>NIGHTMARE+ · NO HEALING · SUPER ARMOUR</b></div>` +
    `<div class="sdrow"><span>BOSS</span><b>NOX · ${TRIAL.hp} HP · ${Math.round(TRIAL.dmg * 100)}% DAMAGE</b></div>` +
    `<div class="sdrow"><span>ATTEMPTS</span><b>${t.attempts || 0}</b></div>
` +
    `<div class="trialreward"><b>LIMITED REWARDS</b><span>${TRIAL.cosmetic.name} · SEALBREAKER BLADE · “${TRIAL.title}” TITLE</span><i>${cleared ? "GRANTED" : unlocked ? "AVAILABLE" : "SEALED"}</i></div>`;
  if (btn) {
    btn.disabled = !unlocked;
    btn.textContent = cleared ? "REPLAY TRIAL" : unlocked ? "ENTER TRIAL" : "LOCKED";
  }
}

/* ------------------------------------------------------------------ story UI */
let STORY_CH = 0;
let STORY_SEL = 0;

function renderStory() {
  const bar = document.getElementById("chapter-bar");
  if (!bar) return;
  bar.innerHTML = CHAPTERS.map((c, i) => {
    const open = storyUnlocked(i * 12);
    const done = storyCleared(i * 12 + 11);
    return `<button class="chbtn${i === STORY_CH ? " on" : ""}${open ? "" : " locked"}" data-ch="${i}">` +
      `<b>${c.roman}</b><span>${c.name}</span><i>${done ? "CLEARED" : open ? "OPEN" : "SEALED"}</i></button>`;
  }).join("");
  const ch = CHAPTERS[STORY_CH];
  document.getElementById("story-chapter").textContent = ch.roman + " · " + ch.name;
  document.getElementById("story-sub").textContent = ch.sub;
  const grid = document.getElementById("level-grid");
  grid.innerHTML = LEVELS.slice(STORY_CH * 12, STORY_CH * 12 + 12).map((lv) => {
    const open = storyUnlocked(lv.idx);
    const st = storyStars(lv.idx);
    return `<button class="lnode${open ? "" : " locked"}${st ? " cleared" : ""}${lv.idx === STORY_SEL ? " sel" : ""}${lv.boss ? " boss" : ""}" data-level="${lv.idx}">` +
      `<b>${lv.li + 1}</b><span>${lv.name}</span><i>${"★".repeat(st)}${"☆".repeat(3 - st)}</i></button>`;
  }).join("");
  const lv = levelAt(STORY_SEL);
  const mode = currentMode();
  const foe = charById(lv.foe);
  const open = storyUnlocked(lv.idx);
  document.getElementById("story-detail").innerHTML =
    `<div class="sdhead"><b>${lv.name}</b><span>${chapterOf(lv.idx).roman} · COURT ${lv.li + 1} / 12</span></div>` +
    `<div class="sdrow"><span>OPPONENT</span><b>${foe.name} <i>${foe.title}</i></b></div>` +
    `<div class="sdrow"><span>ARENA</span><b>${stageById(lv.stage).name}</b></div>` +
    `<div class="sdrow"><span>REWARD</span><b>◈ ${lv.coins} · ✦ ${lv.shards}</b></div>` +
    (lv.mod.label ? `<div class="sdmod">⚠ ${lv.mod.label}</div>` : "") +
    `<div class="sdrow"><span>HARD MODE</span><b>${mode.name} ×${mode.reward.toFixed(1)}</b></div>`;
  const begin = document.getElementById("story-begin");
  begin.disabled = !open;
  begin.textContent = !open ? "SEALED" : storyCleared(lv.idx) ? "REPLAY COURT" : "BEGIN COURT";
  const done = LEVELS.filter((l) => storyCleared(l.idx)).length;
  document.getElementById("story-progress").textContent = done + " / " + LEVELS.length + " COURTS CLEARED";
}

function storyBegin() {
  const lv = levelAt(STORY_SEL);
  if (!storyUnlocked(lv.idx)) { toast("CLEAR THE PREVIOUS COURT FIRST"); AUDIO.play("deny"); return; }
  AUDIO.resume();
  const ch = chapterOf(lv.idx);
  if (!SAVE.data.story.seen[ch.intro] && lv.li === 0) {
    GAME.playScene(ch.intro, () => GAME.startStory(lv.idx));
  } else {
    GAME.startStory(lv.idx);
  }
}

/* ----------------------------------------------------------------- skills UI */
function renderSkills() {
  const grid = document.getElementById("ability-grid");
  if (!grid) return;
  grid.innerHTML = ABILITIES.map((a) => {
    const owned = SAVE.data.abilities.indexOf(a.id) >= 0;
    const eq = SAVE.data.ability === a.id;
    return `<button class="abilitem${owned ? " owned" : ""}${eq ? " equipped" : ""}" data-ability="${a.id}">` +
      `<span class="aglyph">${a.glyph}</span>` +
      `<span class="aname">${a.name}</span>` +
      `<span class="adesc">${a.desc}</span>` +
      `<span class="acd">${a.cd}s COOLDOWN</span>` +
      `<span class="aprice">${owned ? (eq ? "EQUIPPED" : "EQUIP") : a.drop ? (RARITY[a.drop] || {}).name + " · BOSS DROP" : "◈ " + a.coins + " · ✦ " + a.shards}</span>` +
      `</button>`;
  }).join("");
  const cur = abilityById(SAVE.data.ability);
  const el = document.getElementById("skills-current");
  if (el) el.textContent = cur.name + " · " + cur.desc;
}

/* --------------------------------------------------------------- training UI */
function renderTraining() {
  const wrap = document.getElementById("train-fighters");
  if (!wrap) return;
  wrap.innerHTML = CHAR_DEFS.map((c) => {
    const owned = SAVE.data.chars.indexOf(c.id) >= 0;
    return `<button class="tchip${SAVE.data.char === c.id ? " on" : ""}${owned ? "" : " locked"}" data-train-char="${c.id}" style="--ac:${c.accent}">${c.name}</button>`;
  }).join("");
  document.querySelectorAll("[data-dummy]").forEach((b) => {
    b.classList.toggle("on", (b.getAttribute("data-dummy") === "aggressive") === !!SAVE.data.trainingAggro);
  });
}

/* --------------------------------------------------------------------- wiring */
function wireCampaign() {
  GAME.toast = toast;

  document.querySelectorAll("[data-storymode]").forEach((b) => {
    b.addEventListener("click", () => {
      SAVE.data.story.mode = b.getAttribute("data-storymode");
      SAVE.write();
      document.querySelectorAll("[data-storymode]").forEach((x) => x.classList.toggle("on", x === b));
      renderStory();
      AUDIO.play("ui");
    });
  });
  document.querySelectorAll("[data-storymode]").forEach((b) => {
    b.classList.toggle("on", b.getAttribute("data-storymode") === SAVE.data.story.mode);
  });

  const bar = document.getElementById("chapter-bar");
  if (bar) {
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("[data-ch]");
      if (!b) return;
      const i = parseInt(b.getAttribute("data-ch"), 10);
      if (!storyUnlocked(i * 12)) { toast("CLEAR THE PREVIOUS CHAPTER"); AUDIO.play("deny"); return; }
      STORY_CH = i;
      STORY_SEL = i * 12;
      renderStory();
      AUDIO.play("ui");
    });
  }

  const grid = document.getElementById("level-grid");
  if (grid) {
    grid.addEventListener("click", (e) => {
      const b = e.target.closest("[data-level]");
      if (!b) return;
      STORY_SEL = parseInt(b.getAttribute("data-level"), 10);
      renderStory();
      AUDIO.play("ui");
    });
  }

  const begin = document.getElementById("story-begin");
  if (begin) begin.addEventListener("click", storyBegin);

  const skillsBtn = document.getElementById("btn-skills");
  if (skillsBtn) skillsBtn.addEventListener("click", () => {
    renderSkills();
    showScreen("s-skills");
    AUDIO.play("ui");
  });

  const abGrid = document.getElementById("ability-grid");
  if (abGrid) {
    abGrid.addEventListener("click", (e) => {
      const b = e.target.closest("[data-ability]");
      if (!b) return;
      const id = b.getAttribute("data-ability");
      const ab = abilityById(id);
      const owned = SAVE.data.abilities.indexOf(id) >= 0;
      AUDIO.resume();
      if (!owned && ab.drop) {
        AUDIO.play("deny");
        toast("BOSS DROP ONLY · DEFEAT ITS CHAMPION");
        return;
      }
      if (owned) {
        SAVE.data.ability = id;
        SAVE.write();
        AUDIO.play("ui");
        toast("EQUIPPED " + ab.name);
      } else if ((SAVE.data.coins || 0) >= ab.coins && (SAVE.data.shards || 0) >= ab.shards) {
        SAVE.data.coins -= ab.coins;
        SAVE.data.shards -= ab.shards;
        SAVE.data.abilities.push(id);
        SAVE.data.ability = id;
        SAVE.write();
        AUDIO.play("buy");
        toast("UNLOCKED " + ab.name);
      } else {
        AUDIO.play("deny");
        toast("NEED ◈ " + ab.coins + " AND ✦ " + ab.shards);
      }
      renderSkills();
      refreshMenus();
    });
  }

  const tFighters = document.getElementById("train-fighters");
  if (tFighters) {
    tFighters.addEventListener("click", (e) => {
      const b = e.target.closest("[data-train-char]");
      if (!b) return;
      const id = b.getAttribute("data-train-char");
      if (SAVE.data.chars.indexOf(id) < 0) { toast("UNLOCK THIS FIGHTER IN THE ARMORY"); AUDIO.play("deny"); return; }
      SAVE.data.char = id;
      SAVE.write();
      renderTraining();
      refreshMenus();
      AUDIO.play("ui");
    });
  }
  document.querySelectorAll("[data-dummy]").forEach((b) => {
    b.addEventListener("click", () => {
      SAVE.data.trainingAggro = b.getAttribute("data-dummy") === "aggressive";
      SAVE.write();
      renderTraining();
      AUDIO.play("ui");
    });
  });
  const startT = document.getElementById("train-start");
  if (startT) startT.addEventListener("click", () => {
    AUDIO.resume();
    const idx = CHAR_DEFS.findIndex((c) => c.id === SAVE.data.char);
    GAME.startTraining(idx < 0 ? 2 : (idx + 3) % CHAR_DEFS.length);
  });

  const trainBack = document.getElementById("train-back");
  if (trainBack) trainBack.addEventListener("click", () => { showScreen("s-title"); GAME.toast = toast; GAME.quit(); });

  // result panel buttons for story mode
  const nxt = document.getElementById("result-next");
  if (nxt) nxt.addEventListener("click", () => GAME.storyNext());
  const sm = document.getElementById("result-story");
  if (sm) sm.addEventListener("click", () => {
    if (GAME.trialMode) {
      document.getElementById("result").classList.remove("on");
      GAME.mode = "attract";
      showScreen("s-story");
      renderStory();
      openSheet("trials");
      renderTrialSheet();
      GAME.trialMode = false;
      return;
    }
    GAME.storyMap();
  });
  const trialsBtn = document.getElementById("btn-trials");
  if (trialsBtn) trialsBtn.addEventListener("click", () => {
    AUDIO.resume();
    AUDIO.play("ui");
    openSheet("trials");
    renderTrialSheet();
  });
  const trialClose = document.getElementById("trials-close");
  if (trialClose) trialClose.addEventListener("click", () => closeSheet("trials"));

  // cutscene advance / skip
  const scene = document.getElementById("scene");
  if (scene) scene.addEventListener("click", (e) => {
    if (e.target.closest("#scene-skip")) return;
    GAME.advanceScene();
  });
  const skip = document.getElementById("scene-skip");
  if (skip) skip.addEventListener("click", (e) => { e.stopPropagation(); GAME.endScene(); });

  // title entries for the new modes
  const storyBtn = document.getElementById("btn-story");
  if (storyBtn) storyBtn.addEventListener("click", () => {
    AUDIO.resume();
    AUDIO.play("ui");
    GAME.mode = "attract";
    const at = Math.max(0, Math.min(LEVELS.length - 1, SAVE.data.story.level || 0));
    STORY_CH = Math.floor(at / 12);
    STORY_SEL = at;
    renderStory();
    showScreen("s-story");
  });
  const trainBtn = document.getElementById("btn-training");
  if (trainBtn) trainBtn.addEventListener("click", () => {
    AUDIO.resume();
    AUDIO.play("ui");
    renderTraining();
    showScreen("s-training");
  });

  // keep the menu labels in sync
  refreshMenus();
  renderStory();
}

window.addEventListener("load", () => {
  setTimeout(() => {
    if (typeof GAME === "undefined" || !GAME.p1) return;
    wireCampaign();
    renderSkills();
    renderTraining();
  }, 0);
});
