/* NEON ARENA — game loop, camera, input, audio and match flow. */
"use strict";

let GL = null;
let CANVAS = null;

/* ------------------------------------------------------------------ audio */
const AUDIO = {
  ctx: null,
  master: null,
  noise: null,
  enabled: true,
  volume: 0.62,
  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.enabled ? this.volume : 0;
    this.master.connect(this.ctx.destination);
    const len = Math.floor(this.ctx.sampleRate * 1.2);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
  },
  resume() {
    this.init();
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  },
  tone(f0, f1, dur, type, gain, delay) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + (delay || 0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(Math.max(f0, 1), t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t + Math.min(0.014, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.03);
  },
  spray(dur, gain, f0, f1, q, delay, type) {
    if (!this.ctx || !this.noise) return;
    const t = this.ctx.currentTime + (delay || 0);
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    s.playbackRate.value = 0.85 + Math.random() * 0.4;
    const f = this.ctx.createBiquadFilter();
    f.type = type || "bandpass";
    f.Q.value = q || 1;
    f.frequency.setValueAtTime(Math.max(f0, 40), t);
    f.frequency.exponentialRampToValueAtTime(Math.max(f1, 40), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t + Math.min(0.007, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start(t);
    s.stop(t + dur + 0.03);
  },
  play(name) {
    if (!this.enabled) return;
    if (!this.ctx) return;
    switch (name) {
      /* --- strike impacts: every move gets its own voice --- */
      case "jab":
        this.spray(0.07, 0.5, 3400, 900, 1.1);
        this.tone(430, 190, 0.06, "triangle", 0.16);
        this.tone(1500, 950, 0.028, "sine", 0.05);
        break;
      case "heavy":
        this.tone(152, 44, 0.26, "sine", 0.55);
        this.tone(96, 34, 0.36, "triangle", 0.28, 0.006);
        this.spray(0.13, 0.42, 1900, 260, 0.7);
        this.spray(0.24, 0.2, 340, 90, 0.6, 0.01, "lowpass");
        this.tone(250, 72, 0.07, "square", 0.09);
        break;
      case "kick":
        this.spray(0.09, 0.46, 1250, 330, 0.9);
        this.tone(270, 78, 0.17, "triangle", 0.4);
        this.tone(720, 250, 0.045, "square", 0.075);
        this.spray(0.045, 0.2, 4400, 2300, 2.2);
        break;
      case "uppercut":
        this.spray(0.12, 0.2, 460, 3600, 1.2);
        this.tone(300, 110, 0.17, "sawtooth", 0.19, 0.02);
        this.spray(0.085, 0.48, 2700, 720, 1.1, 0.06);
        this.tone(185, 58, 0.2, "sine", 0.45, 0.06);
        break;
      case "sweep":
        this.spray(0.14, 0.4, 950, 190, 0.6, 0, "lowpass");
        this.tone(125, 46, 0.13, "sine", 0.3);
        this.tone(260, 90, 0.05, "triangle", 0.1, 0.01);
        break;
      case "block":
        this.spray(0.05, 0.32, 5400, 2700, 3.4);
        this.tone(1230, 940, 0.13, "square", 0.06);
        this.tone(780, 620, 0.17, "triangle", 0.1, 0.01);
        this.tone(2100, 1600, 0.08, "sine", 0.03);
        break;
      /* --- swings --- */
      case "whoosh_punch":
        this.spray(0.095, 0.16, 1100, 3100, 1.8);
        break;
      case "whoosh_kick":
        this.spray(0.16, 0.2, 520, 1900, 1.2);
        this.tone(220, 520, 0.1, "sine", 0.03);
        break;
      case "whoosh_heavy":
        this.spray(0.26, 0.26, 300, 1500, 0.9);
        this.tone(120, 260, 0.16, "triangle", 0.05);
        break;
      /* --- superpower --- */
      case "supercharge":
        this.tone(58, 720, 0.62, "sawtooth", 0.16);
        this.tone(120, 1500, 0.64, "sine", 0.07);
        this.spray(0.66, 0.2, 300, 4300, 0.9);
        this.tone(1650, 420, 0.22, "triangle", 0.09, 0.46);
        break;
      case "super":
        this.tone(190, 26, 0.92, "sawtooth", 0.42);
        this.tone(72, 20, 1.05, "sine", 0.6);
        this.spray(0.5, 0.55, 2500, 90, 0.5);
        this.tone(540, 62, 0.4, "square", 0.12, 0.02);
        this.spray(0.9, 0.16, 420, 60, 0.4, 0.1, "lowpass");
        break;
      /* --- misc --- */
      case "ko":
        this.tone(320, 42, 0.95, "sine", 0.5);
        this.tone(160, 24, 1.3, "triangle", 0.3, 0.03);
        this.spray(0.5, 0.32, 950, 120, 0.6);
        this.spray(0.9, 0.14, 300, 60, 0.5, 0.12, "lowpass");
        break;
      case "jump":
        this.spray(0.11, 0.09, 900, 1900, 2);
        this.tone(240, 420, 0.07, "sine", 0.04);
        break;
      case "land":
        this.spray(0.08, 0.14, 650, 170, 0.8, 0, "lowpass");
        this.tone(120, 52, 0.09, "sine", 0.14);
        break;
      case "landH":
        this.spray(0.14, 0.3, 700, 130, 0.7, 0, "lowpass");
        this.tone(96, 38, 0.2, "sine", 0.36);
        this.spray(0.1, 0.14, 2600, 900, 1.4, 0.01);
        break;
      case "ui":
        this.tone(1260, 1640, 0.05, "sine", 0.06);
        this.tone(2500, 2500, 0.018, "square", 0.02);
        break;
      case "ui_back":
        this.tone(900, 560, 0.07, "sine", 0.06);
        break;
      case "bell":
        this.tone(660, 660, 0.55, "sine", 0.2);
        this.tone(990, 990, 0.48, "sine", 0.11, 0.01);
        this.tone(1320, 1320, 0.36, "triangle", 0.05, 0.02);
        break;
      case "win":
        this.tone(523, 523, 0.16, "triangle", 0.14);
        this.tone(659, 659, 0.16, "triangle", 0.14, 0.13);
        this.tone(784, 784, 0.2, "triangle", 0.15, 0.26);
        this.tone(1046, 1046, 0.42, "triangle", 0.13, 0.39);
        break;
      case "dash":
        this.spray(0.13, 0.16, 700, 1900, 1.7);
        this.tone(180, 320, 0.1, "triangle", 0.05);
        break;
      case "specialCharge":
        this.tone(140, 880, 0.3, "sawtooth", 0.13);
        this.spray(0.3, 0.16, 500, 3200, 1.1);
        break;
      case "special":
        this.spray(0.2, 0.3, 1800, 500, 0.9);
        this.tone(420, 120, 0.22, "triangle", 0.16);
        break;
      case "specialHit":
        this.spray(0.24, 0.45, 2600, 300, 0.6);
        this.tone(150, 48, 0.3, "sine", 0.42);
        this.tone(640, 180, 0.14, "square", 0.08);
        break;
      case "buy":
        this.tone(780, 780, 0.12, "triangle", 0.12);
        this.tone(1180, 1180, 0.2, "triangle", 0.1, 0.1);
        break;
      case "deny":
        this.tone(220, 160, 0.14, "square", 0.08);
        break;
      default:
        break;
    }
  },
  setEnabled(v) {
    this.enabled = v;
    if (this.master) this.master.gain.value = v ? this.volume : 0;
  },
  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this.enabled ? this.volume : 0;
  },
};

/* ------------------------------------------------------------------ input */
const INPUT = {
  held: { left: false, right: false, up: false, down: false, block: false },
  buf: { punch: 0, kick: 0, heavy: 0, super: 0, special: 0, dash: 0, ability: 0 },
  tapDir: { dir: 0, at: 0 },
  stick: { x: 0, y: 0, id: null },
  touch: false,

  press(a) {
    if (a in this.buf) this.buf[a] = 7;
  },
  tick() {
    const h = this.held;
    const inp = {
      left: h.left, right: h.right, up: h.up, down: h.down, block: h.block,
      punch: this.buf.punch > 0,
      kick: this.buf.kick > 0,
      heavy: this.buf.heavy > 0,
      super: this.buf.super > 0,
      special: this.buf.special > 0,
      dash: this.buf.dash > 0,
      ability: this.buf.ability > 0,
    };
    for (const k in this.buf) if (this.buf[k] > 0) this.buf[k]--;
    return inp;
  },
  clear() {
    for (const k in this.held) this.held[k] = false;
    for (const k in this.buf) this.buf[k] = 0;
    this.stick.x = 0;
    this.stick.y = 0;
  },
};

function setupInput() {
  INPUT.touch = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 860;
  document.body.classList.toggle("touch", INPUT.touch);

  /* --- virtual stick --- */
  const stick = document.getElementById("stick");
  const knob = document.getElementById("knob");
  const apply = (dx, dy) => {
    const r = stick.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let x = (dx - cx) / (r.width * 0.42);
    let y = (dy - cy) / (r.width * 0.42);
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    INPUT.stick.x = x;
    INPUT.stick.y = y;
    knob.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
    const h = INPUT.held;
    const wasLeft = h.left, wasRight = h.right;
    h.left = x < -0.32;
    h.right = x > 0.32;
    h.up = y < -0.42;
    h.down = y > 0.42;
    // double-tap a direction to dash
    const now = performance.now();
    const dir = h.left ? -1 : h.right ? 1 : 0;
    if (dir !== 0 && dir !== (wasLeft ? -1 : wasRight ? 1 : 0)) {
      if (INPUT.tapDir.dir === dir && now - INPUT.tapDir.at < 280) {
        INPUT.press("dash");
        INPUT.tapDir.dir = 0;
      } else {
        INPUT.tapDir.dir = dir;
        INPUT.tapDir.at = now;
      }
    }
  };
  const release = () => {
    INPUT.stick.id = null;
    knob.style.transform = "translate(0px,0px)";
    const h = INPUT.held;
    h.left = h.right = h.up = h.down = false;
  };
  stick.addEventListener("pointerdown", (e) => {
    INPUT.stick.id = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    apply(e.clientX, e.clientY);
    AUDIO.resume();
  });
  stick.addEventListener("pointermove", (e) => {
    if (INPUT.stick.id === e.pointerId) apply(e.clientX, e.clientY);
  });
  stick.addEventListener("pointerup", release);
  stick.addEventListener("pointercancel", release);

  /* --- action buttons --- */
  document.querySelectorAll("[data-act]").forEach((btn) => {
    const act = btn.getAttribute("data-act");
    const down = (e) => {
      e.preventDefault();
      AUDIO.resume();
      btn.classList.add("down");
      if (act === "block") INPUT.held.block = true;
      else INPUT.press(act);
    };
    const up = () => {
      btn.classList.remove("down");
      if (act === "block") INPUT.held.block = false;
    };
    btn.addEventListener("pointerdown", down);
    btn.addEventListener("pointerup", up);
    btn.addEventListener("pointercancel", up);
    btn.addEventListener("pointerleave", up);
  });

  /* --- keyboard --- */
  const map = {
    KeyA: "left", ArrowLeft: "left",
    KeyD: "right", ArrowRight: "right",
    KeyW: "up", ArrowUp: "up",
    KeyS: "down", ArrowDown: "down",
    KeyJ: "punch", KeyK: "kick", KeyL: "heavy", KeyU: "super",
    KeyI: "special", KeyO: "special", KeyF: "dash", KeyE: "ability", KeyQ: "ability",
    ShiftLeft: "dash", ShiftRight: "dash",
    Space: "block",
  };
  window.addEventListener("keydown", (e) => {
    const act = map[e.code];
    if (!act) return;
    e.preventDefault();
    if (e.repeat) return;
    AUDIO.resume();
    if (act === "block") INPUT.held.block = true;
    else if (act in INPUT.buf) INPUT.press(act);
    else INPUT.held[act] = true;
  });
  window.addEventListener("keyup", (e) => {
    const act = map[e.code];
    if (!act) return;
    e.preventDefault();
    if (act === "block") INPUT.held.block = false;
    else if (act in INPUT.held) INPUT.held[act] = false;
  });

  // never let a stuck key survive a tab switch
  window.addEventListener("blur", () => INPUT.clear());
}

/* --------------------------------------------------------------- progress */
const SAVE_KEY = "neonArena_v1";
const SAVE_BACKUP_KEY = "neonArena_backup";
const SAVE_SCHEMA = 4;
const APP_VERSION = "2.3";
const DAILIES = [
  { field: "wins", label: "WIN 2 MATCHES", goal: 2, reward: 90 },
  { field: "supers", label: "LAND 3 SUPER MOVES", goal: 3, reward: 70 },
  { field: "damage", label: "DEAL 300 DAMAGE", goal: 300, reward: 80 },
];

function defaultSave() {
  return {
    coins: 150,
    chars: ["volt", "ember", "frost"],
    weapons: ["fist"],
    stages: ["dojo"],
    char: "volt",
    weapon: "fist",
    stage: "dojo",
    diff: 1,
    endless: false,
    bestEndless: 0,
    sound: true,
    settings: { volume: 0.62, shake: 1, quality: 1, vibrate: true },
    dailies: { day: "", wins: 0, supers: 0, damage: 0, claimed: [false, false, false] },
    stats: { matches: 0, wins: 0, kos: 0 },
    story: { cleared: {}, stars: {}, seen: {}, mode: "normal", level: 0 },
    shards: 0,
    abilities: ["surge"],
    ability: "surge",
    accs: [],
    acc: null,
    trainingAggro: false,
    challenges: { day: "", seed: 1, rerolls: 0, list: [], weekly: { week: "", prog: 0, claimed: false } },
    cosmetics: [],
    wear: { aura: null, hat: null, fists: null },
    codes: {},
    aura: null,
    title: "",
    pity: {},
    trial: { attempts: 0, clears: 0, cleared: false },
  };
}

const SAVE = {
  data: defaultSave(),
  load() {
    // the backup is read when the main record is missing or corrupt, so an
    // interrupted write or a botched update never costs the player progress
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(SAVE_KEY) || "null"); } catch (e) { raw = null; }
    if (!raw) {
      try { raw = JSON.parse(localStorage.getItem(SAVE_BACKUP_KEY) || "null"); } catch (e) { raw = null; }
    }
    this.data = Object.assign(defaultSave(), raw || {});
    // saves from every previous build get the new fields folded in
    const st = this.data;
    st.story = Object.assign({ cleared: {}, stars: {}, seen: {}, mode: "normal", level: 0 }, st.story || {});
    if (!Array.isArray(st.abilities) || !st.abilities.length) st.abilities = ["surge"];
    if (st.abilities.indexOf(st.ability) < 0) st.ability = st.abilities[0];
    if (typeof st.shards !== "number") st.shards = 0;
    if (!Array.isArray(st.cosmetics)) st.cosmetics = [];
    if (!st.pity || typeof st.pity !== "object") st.pity = {};
    st.trial = Object.assign({ attempts: 0, clears: 0, cleared: false }, st.trial || {});
    if (!st.challenges || typeof st.challenges !== "object") st.challenges = { day: "", seed: 1, rerolls: 0, list: [], weekly: { week: "", prog: 0, claimed: false } };
    if (!Array.isArray(st.accs)) st.accs = [];
    if (st.acc && st.accs.indexOf(st.acc) < 0) st.acc = null;
    if (!st.wear || typeof st.wear !== "object") st.wear = { aura: st.aura || null, hat: null, fists: null };
    if (!st.codes || typeof st.codes !== "object") st.codes = {};
    if (!st.cosmetics) st.cosmetics = [];
    st.schema = SAVE_SCHEMA;
    st.appVersion = APP_VERSION;
    st.updated = Date.now();
    const d = this.data.dailies;
    const today = new Date().toISOString().slice(0, 10);
    if (d.day !== today) {
      this.data.dailies = { day: today, wins: 0, supers: 0, damage: 0, claimed: [false, false, false] };
    }
    // keep the backup fresh on every launch so an update can always roll back
    this.write();
    return this.data;
  },
  write() {
    const payload = JSON.stringify(this.data);
    try {
      // backup first: if the main write is interrupted the old backup survives
      localStorage.setItem(SAVE_BACKUP_KEY, payload);
      localStorage.setItem(SAVE_KEY, payload);
    } catch (e) {
      /* private mode: progress just won't persist */
    }
  },

  restoreBackup() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_BACKUP_KEY) || "null");
      if (!raw) return false;
      localStorage.setItem(SAVE_KEY, JSON.stringify(raw));
      return true;
    } catch (e) {
      return false;
    }
  },
  reset() {
    this.data = defaultSave();
    this.write();
  },
};

const charById = (id) => CHAR_DEFS.find((c) => c.id === id) || CHAR_DEFS[0];
const weaponById = (id) => WEAPONS.find((w) => w.id === id) || WEAPONS[0];
const stageById = (id) => STAGES.find((s) => s.id === id) || STAGES[0];

/* ------------------------------------------------------------------- game */
const GAME = {
  mode: "attract",
  t: 0,
  p1: null,
  p2: null,
  rounds: [0, 0],
  round: 1,
  timer: 4320,
  roundOver: false,
  endT: 0,
  introT: 0,
  playerChar: 0,
  difficulty: 1,
  shakeAmp: 0,
  flash: 0,
  slowFrames: 0,
  cam: { x: 0, y: 2.6, z: 8.4, tx: 0, ty: 1.15 },
  fps: 60,
  frameAvg: 16,
  renderScale: 1,
  lowScale: 0.55,
  camOverride: 0,
  roundTime: 4320,
  storyIdx: null,
  training: false,
  noHeal: false,
  scene: null,
  trialMode: false,

  init() {
    CANVAS = document.getElementById("c");
    buildMeshes();
    buildRigMeshes();
    GL = createGL(CANVAS);
    if (!GL) {
      document.getElementById("nogl").classList.add("on");
      return;
    }
    SAVE.load();
    const mobile = matchMedia("(pointer: coarse)").matches;
    this.lowScale = mobile ? 0.58 : 0.72;
    this.renderScale = mobile ? 0.78 : 1;
    this.difficulty = SAVE.data.diff;
    STAGE_DYNAMIC.init();
    buildStage(stageById(SAVE.data.stage));
    FX.reset();

    this.p1 = FIGHT.create(charById(SAVE.data.char), 0, false, weaponById(SAVE.data.weapon));
    this.p2 = FIGHT.create(CHAR_DEFS[2], 1, true, WEAPONS[0]);
    this.p1.v.face = 1;
    this.p2.v.face = -1;
    this.applyCosmetics();
    setupInput();
    setTimeout(() => this.checkUpdate(true), 1800);
    wireUI();
    this.applySettings();
    this.refreshMenus();
    this.resize();
    window.addEventListener("resize", () => this.resize());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && (this.mode === "fight" || this.mode === "intro")) this.pause();
    });
    requestAnimationFrame((n) => this.loop(n));
  },

  resize() {
    if (!GL) return;
    GL.resize(window.innerWidth, window.innerHeight, this.renderScale);
  },

  /* ------------------------------- main loop ------------------------------ */
  loop(now) {
    requestAnimationFrame((n) => this.loop(n));
    if (!this._last) this._last = now;
    let dt = (now - this._last) / 1000;
    this._last = now;
    if (dt > 0.06) dt = 0.06;
    if (dt <= 0) return;
    this.frameAvg = this.frameAvg * 0.94 + dt * 1000 * 0.06;
    this.t += dt;
    this.adapt(dt);

    if (this.mode !== "paused") {
      const scale = this.slowFrames > 0 ? 0.34 : 1;
      if (this.slowFrames > 0) this.slowFrames--;
      this.acc = (this.acc || 0) + dt * scale;
      let guard = 0;
      // 72 Hz simulation: snappier walks, attacks and recoveries than 60
      const STEP = 1 / 72;
      while (this.acc >= STEP && guard++ < 5) {
        this.tick();
        this.acc -= STEP;
      }
      FX.update(dt * scale);
      if (this.mode === "scene") this.sceneTick(dt);
      if (this.shakeAmp > 0) this.shakeAmp *= Math.pow(0.86, dt * 60);
      if (this.flash > 0) this.flash *= Math.pow(0.82, dt * 60);
      FIGHT.animate(this.p1, dt);
      FIGHT.animate(this.p2, dt);
      if (this.mode === "attract" || this.mode === "matchEnd") {
        FIGHT.animate(this.p1, dt);
      }
      this.updateHUD();
    }
    this.render(dt);
  },

  adapt(dt) {
    // auto quality only; LOW/HIGH are explicit player choices
    if (SAVE.data.settings.quality !== 1) return;
    // drop the render resolution when the device struggles, never below the floor
    if (this.frameAvg > 19.5 && this.renderScale > this.lowScale) {
      this._slowFor = (this._slowFor || 0) + dt;
      if (this._slowFor > 1.2) {
        this._slowFor = 0;
        this.renderScale = Math.max(this.lowScale, this.renderScale - 0.12);
        this.resize();
      }
    } else if (this._slowFor) {
      this._slowFor = Math.max(0, this._slowFor - dt * 0.5);
    }
    void this.fps;
  },

  tick() {
    this.tickN = (this.tickN || 0) + 1;
    if (this.mode === "attract") {
      // idle breathing only; fighters still face each other
      if (this.tickN % 240 === 0) {
        const other = Math.random() < 0.5 ? 0 : 2;
        void other;
      }
      return;
    }
    if (this.mode === "fight") {
      const a = INPUT.tick();
      if (a.ability) FIGHT.useAbility(this.p1, this.p2);
      const b = FIGHT.aiInput(this.p2, this.p1, this.difficulty);
      FIGHT.step(this.p1, this.p2, a);
      FIGHT.step(this.p2, this.p1, b);
      FIGHT.updateShots(this.p1, this.p2);
      if (!this.roundOver && !this.training) {
        this.timer--;
        if (this.timer <= 0) this.timeUp();
      }
      if (this.training) {
        // training never kills: the player recovers, the dummy heals back up
        this.p1.hp = Math.max(1, Math.min(this.p1.maxHp, this.p1.hp + 0.06));
        this.p1.meter = 100;
        this.p2.hp = Math.min(this.p2.maxHp, this.p2.hp + 0.35);
      }
    } else if (this.mode === "roundEnd") {
      FIGHT.step(this.p1, this.p2, FIGHT.neutralInput());
      FIGHT.step(this.p2, this.p1, FIGHT.neutralInput());
      if (--this.endT <= 0) this.afterRound();
    } else if (this.mode === "intro") {
      FIGHT.step(this.p1, this.p2, FIGHT.neutralInput());
      FIGHT.step(this.p2, this.p1, FIGHT.neutralInput());
      if (--this.introT <= 0) {
        this.mode = "fight";
        this.timer = this.roundTime || 4320;
        banner("FIGHT!", "go", 700);
        AUDIO.play("bell");
      }
    }
  },

  /* ------------------------------ match flow ------------------------------ */
  startMatch(charIdx) {
    this.playerChar = charIdx;
    let oppIdx = charIdx;
    while (oppIdx === charIdx) oppIdx = Math.floor(Math.random() * CHAR_DEFS.length);
    const w = weaponById(SAVE.data.weapon);
    this.p1 = FIGHT.create(CHAR_DEFS[charIdx], 0, false, w);
    this.p2 = FIGHT.create(CHAR_DEFS[oppIdx], 1, true, WEAPONS[Math.floor(Math.random() * WEAPONS.length)]);
    FIGHT.shots.length = 0;
    this.loadStage(stageById(SAVE.data.stage));
    this.endless = !!SAVE.data.endless;
    this.difficulty = SAVE.data.diff;
    this.p2.ai.skill = Math.min(3, this.difficulty + (this.endless ? 0.6 : 0));
    this.streak = 0;
    this.runCoins = 0;
    this.rounds = [0, 0];
    this.award = 0;
    this.storyIdx = null;
    this.storyLevel = null;
    this.training = false;
    this.trialMode = false;
    this.noHeal = false;
    this.roundTime = 4320;
    this.p1.dmgMul = 1;
    this.enterArena();
  },

  enterArena() {
    this.round = 1;
    this.roundOver = false;
    showScreen(null);
    document.getElementById("hud").classList.add("on");
    document.getElementById("touch").classList.add("on");
    document.getElementById("hud-name1").textContent = this.p1.char.name;
    document.getElementById("hud-name2").textContent = this.storyLevel ? this.storyLevel.name : this.p2.char.name;
    const hud = document.getElementById("hud");
    hud.style.setProperty("--c1", this.p1.char.accent);
    hud.style.setProperty("--c2", this.p2.char.accent);
    hud.classList.toggle("endless", !!this.endless);
    hud.classList.toggle("training", !!this.training);
    hud.classList.toggle("story", this.storyIdx != null);
    hud.classList.toggle("trial", !!this.trialMode);
    const hw = document.getElementById("hud-weapon");
    if (hw) hw.textContent = (this.p1.weapon || weaponById(SAVE.data.weapon)).name;
    this.applyLoadout(this.p1);
    this.applyCosmetics();
    this.updateAbilityHud();
    this.beginRound();
  },

  updateAbilityHud() {
    const ab = abilityById(SAVE.data.ability);
    const g = document.getElementById("ability-glyph");
    if (g) g.textContent = ab.glyph;
    const nm = document.getElementById("ability-name");
    if (nm) nm.textContent = ab.name;
  },

  beginRound() {
    FIGHT.reset(this.p1, -1.65, 1);
    FIGHT.reset(this.p2, 1.65, -1);
    this.timer = this.roundTime || 4320;
    this.roundOver = false;
    this.mode = "intro";
    this.introT = 92;
    this.cam = { x: 0, y: 2.6, z: 8.4, tx: 0, ty: 1.15 };
    this.updatePips();
    banner("ROUND " + this.round, "round", 1500);
    AUDIO.play("bell");
  },

  onKO(victim) {
    if (this.training) {
      if (victim === this.p2) {
        FIGHT.reset(this.p2, 1.65, -1);
        this.p2.hp = this.p2.maxHp;
        banner("DUMMY RESET", "", 700);
      }
      return;
    }
    if (this.roundOver) return;
    const winner = victim === this.p1 ? this.p2 : this.p1;
    this.roundOver = true;
    this.mode = "roundEnd";
    this.endT = 150;
    this.winner = winner;
    winner.state = "win";
    winner.anim = "win";
    winner.animFrame = 0;
    winner.move = null;
    winner.hitstop = 0;
    // a knockout must score the round, otherwise the match never ends
    this.rounds[winner === this.p1 ? 0 : 1]++;
    this.updatePips();
    if (victim === this.p2 && typeof QUEST !== "undefined") QUEST.event("ko", {});
    this.slowmo(0.34, 40);
    banner("K.O.", "ko");
  },

  timeUp() {
    if (this.roundOver) return;
    const w = this.p1.hp === this.p2.hp ? -1 : this.p1.hp > this.p2.hp ? 0 : 1;
    this.roundOver = true;
    this.mode = "roundEnd";
    this.endT = 150;
    if (w >= 0) {
      const win = w === 0 ? this.p1 : this.p2;
      win.state = "win";
      win.anim = "win";
      win.animFrame = 0;
      win.move = null;
      this.rounds[w]++;
      this.updatePips();
    } else if (this.endless) {
      // running out the clock level is a loss in an endless run
      this.rounds[1]++;
      this.updatePips();
    }
    banner("TIME UP", "ko");
  },

  afterRound() {
    if (this.endless) {
      // one loss ends the run; every win rolls into the next, tougher round
      if (this.rounds[1] > 0) {
        this.matchEnd();
        return;
      }
      this.streak = this.round;
      const bonus = 20 + this.round * 6;
      this.runCoins += bonus;
      this.addCoins(bonus);
      this.round++;
      if (this.round === 4 || this.round === 7 || this.round === 10) {
        this.difficulty = Math.min(2, this.difficulty + 1);
      }
      this.beginRound();
      return;
    }
    // story courts are single-round so a 120-level run stays fast
    const need = this.storyIdx != null || this.trialMode ? 1 : 2;
    if (this.rounds[0] >= need || this.rounds[1] >= need) {
      this.matchEnd();
      return;
    }
    this.round++;
    this.beginRound();
  },

  matchEnd() {
    if (this.trialMode) {
      this.trialEnd(this.rounds[0] >= 1);
      return;
    }
    if (this.storyIdx != null && !this.training) {
      this.storyMatchEnd(this.rounds[0] >= 1);
      return;
    }
    this.mode = "matchEnd";
    document.getElementById("touch").classList.remove("on");
    document.getElementById("hud").classList.remove("endless");
    const survived = this.endless ? this.streak || 0 : 0;
    const pWin = this.endless ? survived >= 2 : this.rounds[0] >= 2;
    const win = pWin ? this.p1 : this.p2;
    const lose = pWin ? this.p2 : this.p1;
    lose.state = "lose";
    lose.anim = "lose";
    lose.animFrame = 0;
    AUDIO.play(pWin ? "win" : "ko");
    const panel = document.getElementById("result");
    document.getElementById("result-title").textContent = this.endless ? "RUN OVER" : pWin ? "VICTORY" : "DEFEAT";
    document.getElementById("result-title").className = pWin ? "win" : "lose";
    document.getElementById("result-sub").textContent = this.endless
      ? "SURVIVED " + survived + " ROUND" + (survived === 1 ? "" : "S") + " · " + lose.char.name + " ENDED IT"
      : (pWin ? win.char.name : lose.char.name) + " · " + this.rounds[0] + " — " + this.rounds[1];

    if (this.endless) SAVE.data.bestEndless = Math.max(SAVE.data.bestEndless || 0, survived);
    const gain = this.endless ? 15 : pWin ? 60 + this.rounds[0] * 10 : 15;
    SAVE.data.stats.matches++;
    if (pWin) {
      SAVE.data.stats.wins++;
      SAVE.data.dailies.wins++;
      if (typeof QUEST !== "undefined") QUEST.event("win", {});
    }
    SAVE.write();
    this.addCoins(gain);
    const rc = document.getElementById("result-coins");
    if (rc) rc.textContent = "+" + gain + " COINS" + (this.endless ? " · " + (this.runCoins || 0) + " FROM ROUNDS" : "");
    // the arcade panel does not carry story buttons or stars
    const rn = document.getElementById("result-next");
    if (rn) rn.style.display = "none";
    const rs = document.getElementById("result-story");
    if (rs) rs.style.display = "none";
    const rstars = document.getElementById("result-stars");
    if (rstars) rstars.innerHTML = "";
    const rdrop = document.getElementById("result-drop");
    if (rdrop) { rdrop.classList.remove("on"); rdrop.innerHTML = ""; }
    const rchange = document.getElementById("result-change");
    if (rchange) rchange.style.display = "";

    panel.classList.add("on");
    this._resultAt = performance.now();
  },

  pause() {
    if (this.mode !== "fight" && this.mode !== "intro") return;
    this._beforePause = this.mode;
    this.mode = "paused";
    INPUT.clear();
    document.getElementById("pause").classList.add("on");
  },
  resume() {
    this.mode = this._beforePause || "fight";
    document.getElementById("pause").classList.remove("on");
    this._last = performance.now();
  },
  quit() {
    this.mode = "attract";
    this.training = false;
    this.trialMode = false;
    this.storyIdx = null;
    this.storyLevel = null;
    this.scene = null;
    this.noHeal = false;
    this.roundTime = 4320;
    const sc = document.getElementById("scene");
    if (sc) sc.classList.remove("on");
    document.getElementById("pause").classList.remove("on");
    document.getElementById("hud").classList.remove("on");
    document.getElementById("touch").classList.remove("on");
    document.getElementById("result").classList.remove("on");
    document.getElementById("hud").classList.remove("endless");
    this.p1 = FIGHT.create(charById(SAVE.data.char), 0, false, weaponById(SAVE.data.weapon));
    this.p2 = FIGHT.create(CHAR_DEFS[2], 1, true, WEAPONS[0]);
    FIGHT.shots.length = 0;
    this.loadStage(stageById(SAVE.data.stage));
    FX.reset();
    showScreen("s-title");
  },

  toTitle() {
    this.quit();
  },
  toSelect() {
    document.getElementById("result").classList.remove("on");
    document.getElementById("hud").classList.remove("on");
    document.getElementById("touch").classList.remove("on");
    this.mode = "attract";
    showScreen("s-select");
    refreshMenus();
    AUDIO.play("ui");
  },
  rematch() {
    document.getElementById("result").classList.remove("on");
    if (this.trialMode) {
      this.startTrial();
      return;
    }
    if (this.storyIdx != null && this.storyLevel) {
      this.startStory(this.storyLevel.idx);
      return;
    }
    this.startMatch(this.playerChar);
  },

  /* ------------------------------ progression ----------------------------- */
  loadStage(def) {
    if (!def) return;
    if (STAGE.def && STAGE.def.id === def.id && GL.stage && GL.stage.n > 0) return;
    buildStage(def);
    STAGE_DYNAMIC.init();
    FX.reset();
  },
  applySettings() {
    const s = SAVE.data.settings;
    const mobile = matchMedia("(pointer: coarse)").matches;
    AUDIO.setVolume(s.volume);
    AUDIO.setEnabled(SAVE.data.sound !== false);
    this.shakeScale = s.shake;
    this.vibrate = s.vibrate;
    if (s.quality === 0) this.renderScale = mobile ? 0.62 : 0.8;
    else if (s.quality === 2) this.renderScale = 1;
    else this.renderScale = mobile ? 0.85 : 1;
    this.lowScale = Math.min(this.lowScale, this.renderScale - 0.12);
    this.resize();
  },
  addCoins(n) {
    SAVE.data.coins = Math.max(0, SAVE.data.coins + n);
    SAVE.write();
    this.refreshMenus();
  },
  track(field, n) {
    const d = SAVE.data.dailies;
    if (this.mode !== "fight" && this.mode !== "roundEnd" && this.mode !== "intro") return;
    if (d[field] === undefined) return;
    d[field] += n;
    SAVE.write();
  },
  onDamage(attacker, amount) {
    if (attacker !== this.p1) return;
    this.track("damage", Math.round(amount));
    if (typeof QUEST !== "undefined") QUEST.event("damage", { amount });
  },
  onSuper(f) {
    if (f !== this.p1) return;
    this.track("supers", 1);
    if (typeof QUEST !== "undefined") QUEST.event("super", {});
  },
  owns(kind, id) {
    return SAVE.data[kind].indexOf(id) >= 0;
  },
  buy(kind, id) {
    const list = kind === "chars" ? CHAR_DEFS : kind === "weapons" ? WEAPONS : kind === "accs" ? ACCESSORIES : STAGES;
    const item = list.find((x) => x.id === id);
    if (!item || this.owns(kind, id)) return false;
    if (item.drop || (item.rarity && !item.price)) {
      AUDIO.play("deny");
      toast("BOSS DROP ONLY · DEFEAT ITS CHAMPION");
      return false;
    }
    if (SAVE.data.coins < item.price) {
      AUDIO.play("deny");
      return false;
    }
    SAVE.data.coins -= item.price;
    SAVE.data[kind].push(id);
    SAVE.write();
    AUDIO.play("buy");
    this.equip(kind, id);
    return true;
  },
  /* charm slot: rewrites the player fighter's stats at the start of a fight */
  /* update check: version.json lives next to the game on GitHub Pages */
  async checkUpdate(silent) {
    const note = document.getElementById("update-note");
    if (note && !silent) note.textContent = "CHECKING…";
    try {
      const r = await fetch("./version.json?t=" + Date.now(), { cache: "no-store" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const v = await r.json();
      const newer = String(v.version || "").localeCompare(APP_VERSION, undefined, { numeric: true }) > 0;
      if (note) {
        note.innerHTML = newer
          ? "v" + v.version + " AVAILABLE · <a href=\"" + (v.apk || "NEON-ARENA.apk") + "\" target=\"_blank\" rel=\"noopener\" style=\"color:#9fe8c8;text-decoration:underline\">GET IT</a>"
          : "UP TO DATE · v" + APP_VERSION;
      }
      if (newer) toast("UPDATE v" + v.version + (v.notes ? " · " + v.notes : ""));
    } catch (e) {
      if (note && !silent) note.textContent = "NO CONNECTION · v" + APP_VERSION;
    }
  },

  applyLoadout(f) {
    if (!f) return;
    const a = typeof accById === "function" ? accById(SAVE.data.acc) : null;
    const b = a ? a.buff : {};
    f.maxHp = Math.round(100 + (b.hp || 0));
    if (!f.hp || f.hp > f.maxHp) f.hp = f.maxHp;
    f.dmgMul = (f.dmgMul || 1) * (1 + (b.dmg || 0));
    f.speedMul = 1 + (b.speed || 0);
    f.meterMul = 1 + (b.meter || 0);
    f.leech = b.leech || 0;
    f.armor = 1 - (b.armor || 0);
    f.cdMul = 1 - (b.cd || 0);
    f.coinMul = 1 + (b.luck || 0);
  },

  equip(kind, id) {
    if (!this.owns(kind, id)) return false;
    if (kind === "chars") SAVE.data.char = id;
    else if (kind === "weapons") SAVE.data.weapon = id;
    else if (kind === "accs") SAVE.data.acc = SAVE.data.acc === id ? null : id;
    else if (kind === "stages") {
      SAVE.data.stage = id;
      this.loadStage(stageById(id));
    }
    if (this.mode === "attract" && this.p1) {
      // show the new loadout immediately on the menu stage
      if (kind === "chars") {
        this.p1.char = charById(id);
        const fresh = makeFighterVisual(this.p1.char);
        fresh.face = 1;
        this.p1.v = fresh;
        this.applyCosmetics();
      } else if (kind === "weapons") {
        this.p1.v.weapon = weaponById(id).kind;
      }
    }
    SAVE.write();
    this.refreshMenus();
    return true;
  },
  claimDaily(i) {
    const d = SAVE.data.dailies;
    const ch = DAILIES[i];
    if (!ch || d.claimed[i] || d[ch.field] < ch.goal) return false;
    d.claimed[i] = true;
    SAVE.data.coins += ch.reward;
    SAVE.write();
    AUDIO.play("buy");
    this.refreshMenus();
    return true;
  },

  /* -------------------------------- camera -------------------------------- */
  shake(amount, power) {
    this.shakeAmp = Math.min(1.1, this.shakeAmp + amount * 0.12 * (this.shakeScale === undefined ? 1 : this.shakeScale));
    this.shakePower = power || 1;
  },
  camKick(dir, power) {
    this.kickX = (dir || 0) * (power || 1) * 0.14;
    this.punchZoom = Math.min(1, (this.punchZoom || 0) + (power || 1) * 0.3);
    if (this.vibrate && navigator.vibrate) navigator.vibrate(power > 1 ? 24 : 9);
  },
  hitFlash(v) {
    this.flash = Math.min(1, this.flash + v);
  },
  blockFx() {
    this.shakeAmp = Math.min(0.6, this.shakeAmp + 0.05);
    if (navigator.vibrate) navigator.vibrate(8);
  },
  slowmo(factor, frames) {
    this.slowFrames = frames;
    void factor;
  },

  updateCamera(dt) {
    if (this.mode === "scene" && this.scene) {
      const sh = this.scene.sc.shots[this.scene.shot] || this.scene.sc.shots[0];
      const k = 1 - Math.exp(-dt * 2.4);
      this.cam.x = lerp(this.cam.x, sh.cam[0] + Math.sin(this.t * 0.5) * 0.08, k);
      this.cam.y = lerp(this.cam.y, sh.cam[1], k);
      this.cam.z = lerp(this.cam.z, sh.cam[2], k);
      this.cam.tx = lerp(this.cam.tx, sh.look[0], k);
      this.cam.ty = lerp(this.cam.ty, sh.look[1], k);
      this.cam.fov = lerp(this.cam.fov || 46, sh.fov || 38, k);
      return { pos: [this.cam.x, this.cam.y, this.cam.z], target: [this.cam.tx, this.cam.ty, sh.look[2]], fov: this.cam.fov };
    }
    const p1 = this.p1, p2 = this.p2;
    const mid = (p1.x + p2.x) * 0.5;
    const sep = Math.abs(p1.x - p2.x);
    let tx = mid * 0.82;
    let ty = 1.24 + (p1.y + p2.y) * 0.22;
    let cx = mid * 0.6 + 1.4;
    let cy = 2.12 + Math.min(sep, 5) * 0.05;
    let cz = 5.6 + Math.min(sep, 7.5) * 0.5;
    let fov = 43;

    const sup = p1.superT > 0 && p1.state === "attack" ? p1 : p2.superT > 0 && p2.state === "attack" ? p2 : null;
    if (sup) {
      this.camOverride = Math.min(1, this.camOverride + dt * 4);
      cx = lerp(cx, sup.x * 0.6 + sup.face * 1.1, this.camOverride);
      cy = lerp(cy, 2.0, this.camOverride);
      cz = lerp(cz, 4.4, this.camOverride);
      tx = lerp(tx, sup.x * 0.9, this.camOverride);
      ty = lerp(ty, 1.25, this.camOverride);
      fov = lerp(fov, 38, this.camOverride);
    } else {
      this.camOverride = Math.max(0, this.camOverride - dt * 2.4);
    }

    if (this.mode === "attract") {
      const a = this.t * 0.22;
      cx = Math.sin(a) * 3.2 + 1.4;
      cz = 8.6 - Math.cos(a) * 0.9;
      cy = 2.9 + Math.sin(a * 0.7) * 0.25;
      tx = Math.sin(a) * 0.4;
      ty = 1.15;
      fov = 44;
    } else if (this.mode === "matchEnd") {
      cz += 1.2;
      cy += 0.3;
    }

    // pull back on tall / portrait viewports, without making the fighters tiny
    const aspect = GL.W / Math.max(1, GL.H);
    const fit = aspect < 1.55 ? Math.min(1.34, Math.pow(1.55 / aspect, 0.45)) : 1;
    cz *= fit;
    cy += (fit - 1) * 0.55;

    const k = 1 - Math.exp(-dt * (this.mode === "attract" ? 3 : 6.5));
    this.cam.x = lerp(this.cam.x, cx, k);
    this.cam.y = lerp(this.cam.y, cy, k);
    this.cam.z = lerp(this.cam.z, cz, k);
    this.cam.tx = lerp(this.cam.tx, tx, k * 1.2);
    this.cam.ty = lerp(this.cam.ty, ty, k * 1.2);
    this.cam.fov = lerp(this.cam.fov || 46, fov, k);

    // impact punch-in decays fast, adds a tiny directional kick
    this.punchZoom = Math.max(0, (this.punchZoom || 0) - dt * 3.4);
    this.kickX = (this.kickX || 0) * Math.pow(0.82, dt * 60);
    cz -= this.punchZoom * 0.35;
    fov -= this.punchZoom * 5.5;

    const sh = this.shakeAmp;
    const sx = (sh > 0.001 ? rand(-1, 1) * sh * 0.16 : 0) + this.kickX;
    const sy = sh > 0.001 ? rand(-1, 1) * sh * 0.16 : 0;
    return {
      pos: [this.cam.x + sx, this.cam.y + sy, this.cam.z],
      target: [this.cam.tx, this.cam.ty, 0],
      fov: this.cam.fov,
    };
  },

  /* -------------------------------- render -------------------------------- */
  render(dt) {
    if (!GL) return;
    const t = this.t;
    GL.time = t;
    GL.chars.reset();
    GL.glow.reset();
    GL.shadows.reset();

    STAGE_DYNAMIC.draw(t);

    const p1 = this.p1, p2 = this.p2;
    const s1 = clamp(1 - p1.y * 0.16, 0.6, 1);
    const s2 = clamp(1 - p2.y * 0.16, 0.6, 1);
    drawShadow(GL.shadows, p1.x, 0, 0.02, s1, 0.5 * s1);
    drawShadow(GL.shadows, p2.x, 0, 0.02, s2, 0.5 * s2);

    // SEALFLAME cosmetic: a slow burning ring under the player's feet
    if ((SAVE.data.wear && SAVE.data.wear.aura === "sealflame") || SAVE.data.aura === "sealflame") {
      const col = hexRGB(TRIAL.cosmetic.col);
      const am = M4.create();
      M4.trs(am, p1.x, 0.06, 0, 0, t * 0.9, 0);
      am[0] = 0.52; am[10] = 0.52;
      GL.glow.push(MESHES.annulus, am, col[0], col[1], col[2], col[0] * 1.1, col[1] * 0.95, col[2] * 0.6, 0.6);
      const am2 = M4.create();
      M4.trs(am2, p1.x, 0.04, 0, 0, -t * 0.6, 0);
      am2[0] = 0.8; am2[10] = 0.8;
      GL.glow.push(MESHES.annulus, am2, col[0] * 0.7, col[1] * 0.6, col[2] * 0.35, col[0] * 0.7, col[1] * 0.5, col[2] * 0.3, 0.34);
    }

    drawFighter(GL.chars, p1.v, t);
    drawFighter(GL.chars, p2.v, t);

    FX.draw(t);
    FX.drawFighterGlow(p1, t);
    FX.drawFighterGlow(p2, t);

    const view = this.updateCamera(dt);
    const warm = STAGE.def && STAGE.def.prop === "dojo";
    GL.frame(view, {
      bg: STAGE.sky,
      light: warm ? [-0.34, 0.8, 0.48] : [-0.42, 0.76, 0.5],
      lightCol: warm ? [1.0, 0.82, 0.62] : [0.92, 0.88, 0.86],
      amb: warm ? [0.32, 0.22, 0.19] : [0.2, 0.24, 0.34],
      rim: warm ? [1.0, 0.52, 0.28] : [0.34, 0.85, 1.0],
      fogCol: STAGE.fog,
      fog: [16, 62],
      bloom: 0.35,
      bloomThresh: 1.0,
      vignette: 0.9,
      flash: this.flash,
    });
    this.hudTick = (this.hudTick || 0) + 1;
  },

  updateHUD() {
    if (this.mode !== "fight" && this.mode !== "intro" && this.mode !== "roundEnd" && this.mode !== "matchEnd") return;
    if ((this.hudTick || 0) % 2 !== 0 && this.mode !== "roundEnd") return;
    const p1 = this.p1, p2 = this.p2;
    const w1 = (p1.hp / p1.maxHp) * 100;
    const w2 = (p2.hp / p2.maxHp) * 100;
    const h1 = document.getElementById("hp1");
    const h2 = document.getElementById("hp2");
    if (h1) h1.style.transform = "scaleX(" + (w1 / 100).toFixed(3) + ")";
    if (h2) h2.style.transform = "scaleX(" + (w2 / 100).toFixed(3) + ")";
    const m1 = document.getElementById("mt1");
    const m2 = document.getElementById("mt2");
    if (m1) m1.style.transform = "scaleX(" + (p1.meter / 100).toFixed(3) + ")";
    if (m2) m2.style.transform = "scaleX(" + (p2.meter / 100).toFixed(3) + ")";
    const tEl = document.getElementById("timer");
    if (tEl) tEl.textContent = String(Math.max(0, Math.ceil(this.timer / 72))).padStart(2, "0");
    const sup1 = document.getElementById("super-btn");
    if (sup1) sup1.classList.toggle("ready", p1.meter >= 100);
    const c1 = document.getElementById("combo1");
    if (c1) {
      const on = p1.combo >= 2;
      c1.classList.toggle("on", on);
      c1.classList.toggle("tier2", p1.combo >= 5);
      c1.classList.toggle("tier3", p1.combo >= 8);
      if (on) c1.textContent = String(p1.combo);
    }
    const c2 = document.getElementById("combo2");
    if (c2) {
      const on = p2.combo >= 2;
      c2.classList.toggle("on", on);
      c2.classList.toggle("tier2", p2.combo >= 5);
      c2.classList.toggle("tier3", p2.combo >= 8);
      if (on) c2.textContent = String(p2.combo);
    }
    const warm = document.getElementById("warn");
    if (warm) warm.classList.toggle("on", this.timer < 720 && this.mode === "fight");
    const abBtn = document.getElementById("ability-btn");
    if (abBtn && p1) {
      const ab = abilityById(SAVE.data.ability);
      const total = Math.max(1, ab.cd * 72);
      const pct = Math.max(0, Math.min(1, (p1.abilityCd || 0) / total));
      abBtn.style.setProperty("--cd", (1 - pct).toFixed(3));
      abBtn.classList.toggle("ready", (p1.abilityCd || 0) <= 0);
      const nm = document.getElementById("ability-name");
      if (nm) nm.textContent = ab.name;
    }
  },

  updatePips() {
    for (let i = 0; i < 2; i++) {
      const el = document.getElementById("pips" + (i + 1));
      if (!el) continue;
      const dots = el.querySelectorAll("i");
      dots.forEach((d, idx) => d.classList.toggle("on", idx < this.rounds[i]));
    }
    const rn = document.getElementById("round-num");
    if (rn) rn.textContent = String(this.round);
    const lbl = document.querySelector(".roundlbl");
    if (lbl) lbl.firstChild.nodeValue = this.training ? "TRAINING" : this.trialMode ? "TRIAL" : this.endless ? "ENDLESS · ROUND " : this.storyIdx != null ? "COURT · ROUND " : "ROUND ";
  },
};

/* --------------------------------------------------------------------- UI */



let _bannerTimer = 0;
function banner(text, cls, ms) {
  const el = document.getElementById("banner");
  if (!el) return;
  el.textContent = text;
  el.className = "";
  void el.offsetWidth;
  el.className = "on " + (cls || "");
  clearTimeout(_bannerTimer);
  _bannerTimer = setTimeout(() => {
    el.className = cls || "";
  }, ms || 1400);
}



/* --------------------------------------------------------------------- UI */
let STORE_TAB = "chars";

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("on"));
  if (id) document.getElementById(id).classList.add("on");
}

function toast(text) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = text;
  el.classList.add("on");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("on"), 1900);
}

function refreshMenus() {
  const d = SAVE.data;
  document.querySelectorAll(".coin-count").forEach((el) => { el.textContent = String(d.coins); });
  document.querySelectorAll(".shard-count").forEach((el) => { el.textContent = String(d.shards || 0); });
  const tchip = document.getElementById("title-chip");
  if (tchip) {
    tchip.textContent = d.title || "";
    tchip.style.display = d.title ? "" : "none";
  }

  const wrap = document.getElementById("cards");
  if (wrap) {
    wrap.innerHTML = CHAR_DEFS.map((c, i) => {
      const owned = d.chars.indexOf(c.id) >= 0;
      const eq = d.char === c.id;
      return (`<button class="card selcard${owned ? "" : " locked"}${eq ? " equipped" : ""}" data-char="${i}" style="--ac:${c.accent}">` +
        `<b class="idx">0${i + 1}</b>` +
        `<div class="cmark">${c.name.charAt(0)}</div>` +
        `<div class="cinfo">` +
          `<div class="cname">${c.name}</div>` +
          `<div class="ctitle">${c.title}</div>` +
          `<div class="csuper">SUPER · ${c.superName}</div>` +
          `<div class="stats">` +
            `<div class="stat"><span>POWER</span><i><b style="width:${Math.round(c.power * 80)}%"></b></i></div>` +
            `<div class="stat"><span>SPEED</span><i><b style="width:${Math.round(c.speed * 80)}%"></b></i></div>` +
            `<div class="stat"><span>REACH</span><i><b style="width:${Math.round(c.reach * 80)}%"></b></i></div>` +
          `</div>` +
          `<div class="go">${eq ? "EQUIPPED" : owned ? "SELECT ›" : "&#9670; " + c.price}</div>` +
        `</div></button>`);
    }).join("");
  }

  const modeHint = document.getElementById("mode-hint");
  if (modeHint) modeHint.textContent = d.endless ? "Endless rounds. One loss ends the run." : "First to 2 rounds wins.";
  document.querySelectorAll("[data-mode]").forEach((b) => {
    b.classList.toggle("on", (b.getAttribute("data-mode") === "endless") === !!d.endless);
  });

  const lw = document.getElementById("loadout-weapon");
  if (lw) lw.textContent = weaponById(d.weapon).name;
  const ls = document.getElementById("loadout-stage");
  if (ls) ls.textContent = stageById(d.stage).name;

  renderStore();
  renderDailies();
  renderOptions();
}

function renderStore(tab) {
  if (tab) STORE_TAB = tab;
  const grid = document.getElementById("store-grid");
  if (!grid) return;
  document.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("on", b.getAttribute("data-tab") === STORE_TAB));
  const d = SAVE.data;
  const kind = STORE_TAB;
  const list = kind === "chars" ? CHAR_DEFS : kind === "weapons" ? WEAPONS : kind === "accs" ? ACCESSORIES : STAGES;
  grid.innerHTML = list.map((it) => {
    const owned = d[kind].indexOf(it.id) >= 0;
    const eq = (kind === "chars" ? d.char : kind === "weapons" ? d.weapon : kind === "accs" ? d.acc : d.stage) === it.id;
    const sub = kind === "chars" ? it.title : kind === "accs" ? it.desc : it.note;
    const extra = kind === "weapons"
      ? `<span class="sstats">DMG ${Math.round(it.dmg * 100)} · RCH ${Math.round(it.reach * 100)} · SPD ${Math.round(it.speed * 100)}</span>`
      : "";
    const ac = kind === "chars" ? it.accent : "#c9a86a";
    const drop = it.drop ? (RARITY[it.drop] || { name: "DROP", col: "#e0b964" }) : null;
    const priceText = owned ? (eq ? "EQUIPPED" : "EQUIP") : drop ? drop.name + " · BOSS DROP" : "◈ " + it.price;
    return (`<button class="sitem${owned ? " owned" : ""}${eq ? " equipped" : ""}${drop ? " relic" : ""}" data-buy="${kind}:${it.id}" style="--ac:${drop ? drop.col : ac}">` +
      `<span class="sname">${it.name}${drop ? " <i class=\"reltag\" style=\"color:" + drop.col + "\">" + drop.name + "</i>" : ""}</span>` +
      `<span class="smeta">${sub || ""}</span>` +
      extra +
      `<span class="sprice"${drop ? ' style="color:' + drop.col + '"' : ""}>${priceText}</span>` +
    `</button>`);
  }).join("");
}

function renderDailies() {
  const list = document.getElementById("daily-list");
  if (!list) return;
  const d = SAVE.data.dailies;
  list.innerHTML = DAILIES.map((c, i) => {
    const val = Math.min(c.goal, d[c.field] || 0);
    const pct = Math.round((val / c.goal) * 100);
    const can = val >= c.goal && !d.claimed[i];
    return (`<div class="ditem">` +
      `<div class="dtop"><b>${c.label}</b><span class="drew">+${c.reward} ◈</span></div>` +
      `<div class="dbar"><i style="width:${pct}%"></i></div>` +
      `<div class="dfoot"><span>${val} / ${c.goal}</span>` +
      `<button class="dclaim" data-claim="${i}"${can ? "" : " disabled"}>${d.claimed[i] ? "CLAIMED" : can ? "CLAIM" : "IN PROGRESS"}</button></div>` +
    `</div>`);
  }).join("");
}

function renderOptions() {
  const s = SAVE.data.settings;
  const vol = document.getElementById("opt-vol");
  const shake = document.getElementById("opt-shake");
  if (vol) {
    vol.value = Math.round(s.volume * 100);
    const lab = document.getElementById("opt-vol-lab");
    if (lab) lab.textContent = vol.value + "%";
  }
  if (shake) {
    shake.value = Math.round(s.shake * 100);
    const lab = document.getElementById("opt-shake-lab");
    if (lab) lab.textContent = shake.value + "%";
  }
  document.querySelectorAll("[data-quality]").forEach((b) => b.classList.toggle("on", Number(b.getAttribute("data-quality")) === s.quality));
  const snd = document.getElementById("opt-sound");
  if (snd) snd.textContent = SAVE.data.sound === false ? "SOUND: OFF" : "SOUND: ON";
  const vib = document.getElementById("opt-vibrate");
  if (vib) vib.textContent = s.vibrate ? "RUMBLE: ON" : "RUMBLE: OFF";
  const note = document.getElementById("save-note");
  if (note) note.textContent = "v" + APP_VERSION + " · SAVE " + SAVE_SCHEMA + " · AUTO-BACKUP";
  const un = document.getElementById("update-note");
  if (un && !un.textContent) un.textContent = "v" + APP_VERSION + " · CHECK GITHUB";
  if (typeof renderCosmetics === "function") renderCosmetics();
}

function openSheet(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (id === "store") renderStore();
  if (id === "daily") renderDailies();
  if (id === "options") renderOptions();
  refreshMenus();
  el.classList.add("on");
  AUDIO.resume();
  AUDIO.play("ui");
}
function closeSheet(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove("on");
}

function wireUI() {
  const on = (id, ev, fn) => { const el = document.getElementById(id); if (el) el.addEventListener(ev, fn); };

  document.querySelectorAll("[data-screen]").forEach((b) => {
    b.addEventListener("click", () => {
      AUDIO.resume();
      AUDIO.play("ui");
      const to = b.getAttribute("data-screen");
      showScreen(to);
      if (to === "s-title") GAME.toTitle();
      if (to === "s-select") {
        GAME.mode = "attract";
        refreshMenus();
      }
    });
  });

  on("btn-play", "click", () => {
    AUDIO.resume();
    AUDIO.play("bell");
    refreshMenus();
    showScreen("s-select");
    GAME.mode = "attract";
  });
  on("btn-options", "click", () => openSheet("options"));
  on("btn-store", "click", () => openSheet("store"));
  on("btn-daily", "click", () => openSheet("daily"));
  on("btn-loadout-store", "click", () => openSheet("store"));
  on("btn-exit", "click", () => {
    if (window.AndroidBridge && window.AndroidBridge.exit) { window.AndroidBridge.exit(); return; }
    openSheet("exit");
  });

  ["store", "daily", "options", "exit", "guide", "pause", "result"].forEach((id) => {
    const close = document.querySelector(`[data-close="${id}"]`);
    if (close) close.addEventListener("click", () => { closeSheet(id); AUDIO.play("ui"); });
  });
  on("store-close", "click", () => closeSheet("store"));
  on("daily-close", "click", () => closeSheet("daily"));
  on("options-close", "click", () => closeSheet("options"));
  on("exit-close", "click", () => closeSheet("exit"));

  document.querySelectorAll("[data-tab]").forEach((b) => {
    b.addEventListener("click", () => {
      AUDIO.play("ui");
      renderStore(b.getAttribute("data-tab"));
    });
  });

  const grid = document.getElementById("store-grid");
  if (grid) {
    grid.addEventListener("click", (e) => {
      const b = e.target.closest("[data-buy]");
      if (!b) return;
      const parts = b.getAttribute("data-buy").split(":");
      const kind = parts[0], id = parts[1];
      AUDIO.resume();
      if (SAVE.data[kind].indexOf(id) >= 0) {
        GAME.equip(kind, id);
        AUDIO.play("ui");
        toast("EQUIPPED " + (kind === "chars" ? charById(id).name : kind === "weapons" ? weaponById(id).name : stageById(id).name));
      } else if (GAME.buy(kind, id)) {
        toast("UNLOCKED " + (kind === "chars" ? charById(id).name : kind === "weapons" ? weaponById(id).name : stageById(id).name));
      } else {
        toast("NOT ENOUGH COINS");
      }
      renderStore(kind);
    });
  }

  const cards = document.getElementById("cards");
  if (cards) {
    cards.addEventListener("click", (e) => {
      const c = e.target.closest("[data-char]");
      if (!c) return;
      const idx = parseInt(c.getAttribute("data-char"), 10);
      const def = CHAR_DEFS[idx];
      AUDIO.resume();
      if (SAVE.data.chars.indexOf(def.id) < 0) {
        AUDIO.play("deny");
        toast("LOCKED · " + def.price + " COINS IN THE STORE");
        openSheet("store");
        renderStore("chars");
        return;
      }
      GAME.equip("chars", def.id);
      AUDIO.play("ui");
      GAME.startMatch(idx);
    });
  }

  const dl = document.getElementById("daily-list");
  if (dl) {
    dl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-claim]");
      if (!b) return;
      if (GAME.claimDaily(parseInt(b.getAttribute("data-claim"), 10))) toast("REWARD CLAIMED");
      else AUDIO.play("deny");
      renderDailies();
    });
  }

  const vol = document.getElementById("opt-vol");
  if (vol) {
    vol.addEventListener("input", () => {
      SAVE.data.settings.volume = vol.value / 100;
      SAVE.write();
      AUDIO.setVolume(SAVE.data.settings.volume);
      const lab = document.getElementById("opt-vol-lab");
      if (lab) lab.textContent = vol.value + "%";
    });
    vol.addEventListener("change", () => AUDIO.play("jab"));
  }
  const shake = document.getElementById("opt-shake");
  if (shake) {
    shake.addEventListener("input", () => {
      SAVE.data.settings.shake = shake.value / 100;
      GAME.shakeScale = SAVE.data.settings.shake;
      SAVE.write();
      const lab = document.getElementById("opt-shake-lab");
      if (lab) lab.textContent = shake.value + "%";
    });
  }
  document.querySelectorAll("[data-quality]").forEach((b) => {
    b.addEventListener("click", () => {
      SAVE.data.settings.quality = Number(b.getAttribute("data-quality"));
      SAVE.write();
      renderOptions();
      GAME.applySettings();
      AUDIO.play("ui");
    });
  });
  on("opt-sound", "click", () => {
    SAVE.data.sound = SAVE.data.sound === false;
    SAVE.write();
    AUDIO.resume();
    AUDIO.setEnabled(SAVE.data.sound !== false);
    renderOptions();
    AUDIO.play("ui");
  });
  on("opt-vibrate", "click", () => {
    SAVE.data.settings.vibrate = !SAVE.data.settings.vibrate;
    SAVE.write();
    GAME.vibrate = SAVE.data.settings.vibrate;
    if (GAME.vibrate && navigator.vibrate) navigator.vibrate(18);
    renderOptions();
    AUDIO.play("ui");
  });
  on("opt-update", "click", () => GAME.checkUpdate(false));
  on("opt-reset", "click", () => {
    if (!window.confirm("Reset all fighters, weapons, stages and coins?")) return;
    SAVE.reset();
    location.reload();
  });

  document.querySelectorAll("[data-mode]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("[data-mode]").forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      SAVE.data.endless = b.getAttribute("data-mode") === "endless";
      SAVE.write();
      const hint = document.getElementById("mode-hint");
      if (hint) hint.textContent = SAVE.data.endless ? "Endless rounds. One loss ends the run." : "First to 2 rounds wins.";
      AUDIO.resume();
      AUDIO.play("ui");
    });
  });

  document.querySelectorAll("[data-diff]").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("[data-diff]").forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      GAME.difficulty = parseInt(b.getAttribute("data-diff"), 10);
      SAVE.data.diff = GAME.difficulty;
      SAVE.write();
      const dn = document.getElementById("diff-name");
      if (dn) dn.textContent = AI_LEVELS[GAME.difficulty].name;
      AUDIO.resume();
      AUDIO.play("ui");
    });
  });

  on("pause-btn", "click", () => GAME.pause());
  on("pause-resume", "click", () => GAME.resume());
  on("pause-quit", "click", () => GAME.quit());
  on("pause-options", "click", () => openSheet("options"));
  on("result-rematch", "click", () => GAME.rematch());
  on("result-change", "click", () => GAME.toSelect());
  on("result-menu", "click", () => GAME.quit());
  on("btn-guide", "click", () => { AUDIO.resume(); openSheet("guide"); });
  on("guide-close", "click", () => closeSheet("guide"));

  document.querySelectorAll(".sheet").forEach((sheet) => {
    sheet.addEventListener("click", (e) => {
      if (e.target === sheet && sheet.id !== "pause" && sheet.id !== "result") closeSheet(sheet.id);
    });
  });
  window.addEventListener("keydown", (e) => {
    if (e.code !== "Escape") return;
    document.querySelectorAll(".sheet.on").forEach((s) => {
      if (s.id !== "pause" && s.id !== "result" && s.id !== "exit") closeSheet(s.id);
    });
  });
}

GAME.refreshMenus = function () { refreshMenus(); };

/* ------------------------------------------------------------------- boot */
window.addEventListener("load", () => {
  try {
    GAME.init();
  } catch (err) {
    const el = document.getElementById("nogl");
    el.textContent = "RENDERER ERROR: " + (err && err.message ? err.message : err);
    el.classList.add("on");
    console.error(err);
  }
});
