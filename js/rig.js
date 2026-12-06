/* NEON ARENA — procedural fighter rig: skeleton, keyframed poses, rendering. */
"use strict";

const CHAR_DEFS = [
  {
    id: "volt", name: "VOLT", title: "ION STRIKER", price: 0,
    accent: "#3ce7ff", accent2: "#b6f6ff",
    suit: "#1d2c47", suit2: "#2a3a5c", skin: "#39405a",
    superName: "THUNDER RUSH", superStyle: "bolt", special: "bolt",
    reach: 1.0, speed: 1.04, power: 0.98, hair: 0,
  },
  {
    id: "ember", name: "EMBER", title: "SOLAR BERSERKER", price: 0,
    accent: "#ff7a33", accent2: "#ffd08a",
    suit: "#3a2024", suit2: "#54292a", skin: "#4a3032",
    superName: "SOLAR FIST", superStyle: "flame", special: "flame",
    reach: 0.98, speed: 0.97, power: 1.1, hair: 2,
  },
  {
    id: "frost", name: "FROST", title: "GLACIER WARDEN", price: 0,
    accent: "#a98bff", accent2: "#ded4ff",
    suit: "#232a44", suit2: "#323b5e", skin: "#3b4258",
    superName: "GLACIER BREAK", superStyle: "frost", special: "frost",
    reach: 1.06, speed: 0.94, power: 1.03, hair: 1,
  },
  {
    id: "raze", name: "RAZE", title: "IRON BRUISER", price: 260,
    accent: "#ff5a4a", accent2: "#ffc2a8",
    suit: "#3a2a22", suit2: "#543a2c", skin: "#4c352c",
    superName: "METEOR SLAM", superStyle: "flame", special: "flame",
    reach: 0.95, speed: 0.9, power: 1.22, hair: 3,
  },
  {
    id: "zephyr", name: "ZEPHYR", title: "STORM DANCER", price: 320,
    accent: "#7dffb0", accent2: "#d6ffe6",
    suit: "#1c3328", suit2: "#2a4738", skin: "#33463f",
    superName: "CYCLONE CUT", superStyle: "bolt", special: "gale",
    reach: 1.02, speed: 1.16, power: 0.88, hair: 1,
  },
  {
    id: "nox", name: "NOX", title: "VOID ASSASSIN", price: 420,
    accent: "#c76bff", accent2: "#eeccff",
    suit: "#291f44", suit2: "#3a2a5c", skin: "#3d3154",
    superName: "UMBRA REAP", superStyle: "frost", special: "void",
    reach: 1.12, speed: 1.05, power: 1.0, hair: 2,
  },
];

/* Weapons ride in the right hand and change damage / reach / speed. */
const WEAPONS = [
  { id: "fist", name: "BARE FISTS", price: 0, kind: "none", dmg: 1.0, reach: 1.0, speed: 1.0, note: "Balanced. No weight." },
  { id: "knuckle", name: "ARC KNUCKLES", price: 180, kind: "knuckle", dmg: 1.16, reach: 0.97, speed: 0.98, note: "Heavier impacts." },
  { id: "blade", name: "SPLIT BLADE", price: 300, kind: "blade", dmg: 1.22, reach: 1.14, speed: 0.95, note: "Long reaching edge." },
  { id: "staff", name: "TEMPLE STAFF", price: 380, kind: "staff", dmg: 0.94, reach: 1.32, speed: 1.06, note: "Wide control." },
  { id: "claw", name: "SHADE CLAWS", price: 460, kind: "claw", dmg: 1.1, reach: 1.08, speed: 1.12, note: "Fast, vicious." },
  { id: "scythe", name: "MOON SCYTHE", price: 700, kind: "staff", dmg: 1.24, reach: 1.36, speed: 0.9, note: "Sweeping lunar arc." },
  { id: "twin", name: "TWIN FANG", price: 900, kind: "claw", dmg: 1.12, reach: 1.02, speed: 1.26, note: "Two blades, no pause." },
  { id: "hammer", name: "GRAVE HAMMER", price: 1100, kind: "knuckle", dmg: 1.42, reach: 1.06, speed: 0.84, note: "Slow. Fatal." },
  { id: "glaive", name: "STORM GLAIVE", price: 1300, kind: "blade", dmg: 1.3, reach: 1.26, speed: 0.94, note: "Reach of a spear, edge of a storm." },
];

function hexRGB(hex) {
  const h = hex.replace("#", "");
  return [parseInt(h.substr(0, 2), 16) / 255, parseInt(h.substr(2, 2), 16) / 255, parseInt(h.substr(4, 2), 16) / 255];
}
function scaleRGB(c, k) {
  return [c[0] * k, c[1] * k, c[2] * k];
}

/* --------------------------------------------------------------- geometry */

const RIGM = {};

function buildRigMeshes() {
  RIGM.pelvis = makeTorso(0.175, 0.155, 0.18, 8);
  RIGM.abdomen = makeTorso(0.16, 0.152, 0.21, 8);
  RIGM.chest = makeTorso(0.225, 0.172, 0.21, 9);
  RIGM.neck = makeCylinder(0.062, 0.1, 7);
  RIGM.head = makeSphere(0.145, 11, 8);
  RIGM.pad = makeSphere(0.1, 8, 6);
  RIGM.hand = makeSphere(0.078, 8, 6);
  RIGM.upperArm = makeLimb(0.078, 0.30, 7);
  RIGM.foreArm = makeLimb(0.07, 0.27, 7);
  RIGM.thigh = makeLimb(0.108, 0.42, 7);
  RIGM.shin = makeLimb(0.088, 0.40, 7);
  RIGM.boot = makeBox(1, 1, 1, 0.86);
  RIGM.plate = makeBox(1, 1, 1, 0.92);
  RIGM.shard = makeBox(1, 1, 1, 0.25);
  RIGM.core = lathe(
    [
      { y: 0.075, r: 0.001 },
      { y: 0.03, r: 0.05 },
      { y: -0.03, r: 0.05 },
      { y: -0.075, r: 0.001 },
    ],
    4,
    true,
    true
  );
  RIGM.knee = makeSphere(0.095, 7, 5);
  RIGM.shadow = makeDisc(1, 18);
}

/* ------------------------------------------------------------- pose model
   Angle conventions (all degrees):
     aLx / aRx  shoulder swing    + = forward (towards opponent)
     aLz / aRz  shoulder abduction + = away from the body on that side
     eL / eR    elbow bend        + = fist towards shoulder
     lLx / lRx  hip swing         + = forward
     kL / kR    knee bend         + = heel to backside
     s1 c1 n1 h1 spine / chest / neck / head   + = lean forward
     s2 c2 h2    the same joints              + = twist towards the opponent
*/

const POS0 = {
  hy: 0, hx: 0, hz: 0, hrx: 0, hry: 0, hrz: 0,
  s1: 0, s2: 0, s3: 0,
  c1: 0, c2: 0, c3: 0,
  n1: 0, h1: 0, h2: 0, h3: 0,
  aLx: 0, aLy: 0, aLz: 0, eL: 0,
  aRx: 0, aRy: 0, aRz: 0, eR: 0,
  lLx: 0, lLy: 0, lLz: 0, kL: 0, fL: 0,
  lRx: 0, lRy: 0, lRz: 0, kR: 0, fR: 0,
};
const POSE_KEYS = Object.keys(POS0);

function P(o) {
  const p = {};
  for (let i = 0; i < POSE_KEYS.length; i++) p[POSE_KEYS[i]] = POS0[POSE_KEYS[i]];
  if (o) for (const k in o) p[k] = o[k];
  return p;
}

const STANCE = {
  hy: -0.075, hry: 9,
  s1: 5, c1: 3, n1: -2, h1: -2,
  aLx: 44,     aLz: 15, eL: 100,
    aRx: 30, aRz: 12, eR: 112,
  lLx: 17, lLz: 4, kL: 17, fL: 4,
  lRx: -17, lRz: 3, kR: 26, fR: -7,
};

const KEY = (t, o, ease) => ({ t, p: P(Object.assign({}, STANCE, o)), ease });

/* ------------------------------------------------------------- animations */

const ANIM = {
  idle: {
    dur: 9999,
    keys: [KEY(0, {})],
    loop: true,
  },
  walkF: {
    dur: 9999,
    keys: [KEY(0, {})],
    loop: true,
  },
  jump: {
    dur: 9999,
    keys: [
      KEY(0, { hy: 0.02, lLx: 30, kL: 60, lRx: -10, kR: 40, aLx: 60, eL: 80, aRx: 40, eR: 90, s1: 6 }),
      KEY(10, { hy: 0.04, lLx: 40, kL: 80, lRx: 4, kR: 66, aLx: 70, eL: 86, aRx: 20, eR: 110, s1: 4 }),
    ],
    loop: true,
  },
  block: {
    dur: 6,
    keys: [
      KEY(0, {
        hy: -0.12, hry: 16, s1: 9, c2: -14, c1: 4, h1: 3,
        aLx: 62, aLz: -14, eL: 126, aRx: 54, aRz: 18, eR: 132,
        lLx: 14, kL: 24, lRx: -16, kR: 30,
      }),
    ],
  },
  hitL: {
    dur: 14,
    keys: [
      KEY(0, {
        hy: -0.09, hrx: -6, s1: -12, c1: -8, h1: 12, h2: -10,
        aLx: 20, aLz: 30, eL: 60, aRx: 8, aRz: 24, eR: 50,
        lLx: 8, kL: 22, lRx: -20, kR: 30,
      }, easeOut),
      KEY(14, {}),
    ],
  },
  hitH: {
    dur: 22,
    keys: [
      KEY(0, {
        hy: -0.13, hrx: -14, s1: -20, c1: -12, h1: 22, h2: -16, s2: 6,
        aLx: 4, aLz: 42, eL: 44, aRx: -8, aRz: 38, eR: 40,
        lLx: 4, kL: 28, lRx: -26, kR: 38,
      }, easeOut),
      KEY(9, {
        hy: -0.1, hrx: -8, s1: -12, c1: -8, h1: 14, s2: 4,
        aLx: 14, aLz: 30, eL: 62, aRx: 2, aRz: 28, eR: 58,
        lLx: 8, kL: 24, lRx: -22, kR: 32,
      }),
      KEY(22, {}),
    ],
  },
  juggle: {
    dur: 9999,
    keys: [
      KEY(0, {
        hy: -0.05, hrx: -50, s1: -16, c1: -8, h1: 18,
        aLx: 10, aLz: 50, eL: 40, aRx: -6, aRz: 46, eR: 44,
        lLx: 34, kL: 36, lRx: -18, kR: 44,
      }),
    ],
    loop: true,
  },
  down: {
    dur: 9999,
    keys: [
      KEY(0, {
        hy: -0.62, hrx: -78, s1: -6, c1: -4, h1: 16, h2: 8,
        aLx: 24, aLz: 56, eL: 30, aRx: 10, aRz: 52, eR: 26,
        lLx: 26, kL: 40, lRx: -6, kR: 26,
      }),
      KEY(14, {
        hy: -0.66, hrx: -84, s1: -3, c1: -2, h1: 12, h2: 10,
        aLx: 20, aLz: 62, eL: 24, aRx: 8, aRz: 58, eR: 20,
        lLx: 18, kL: 30, lRx: -2, kR: 18,
      }),
    ],
    loop: true,
  },
  getup: {
    dur: 22,
    keys: [
      KEY(0, {
        hy: -0.6, hrx: -76, s1: -4, h1: 10,
        aLx: 22, aLz: 54, eL: 30, aRx: 10, aRz: 50, eR: 26,
        lLx: 24, kL: 40, lRx: -4, kR: 24,
      }),
      KEY(9, {
        hy: -0.3, hrx: -30, s1: 16, c1: 8, h1: 4,
        aLx: 46, aLz: 20, eL: 70, aRx: 30, aRz: 20, eR: 80,
        lLx: 46, kL: 66, lRx: -10, kR: 52,
      }),
      KEY(16, { hy: -0.16, hrx: -6, s1: 10, c1: 5, lLx: 26, kL: 34, lRx: -14, kR: 34 }),
      KEY(22, {}),
    ],
  },
  win: {
    dur: 9999,
    keys: [
      KEY(0, {
        hy: -0.02, hry: 16, s1: -3, c1: -4, h1: -10, h2: 10,
        aRx: 168, aRz: 14, eR: 18, aLx: 34, aLz: 26, eL: 86,
        lLx: 10, kL: 8, lRx: -10, kR: 12,
      }),
    ],
    loop: true,
  },
  lose: {
    dur: 9999,
    keys: [
      KEY(0, {
        hy: -0.5, hrx: 6, s1: 30, c1: 16, h1: 26,
        aLx: -20, aLz: 8, eL: 20, aRx: -18, aRz: 6, eR: 16,
        lLx: 42, kL: 74, lRx: 16, kR: 80,
      }),
    ],
    loop: true,
  },

  /* ------------------------------ attacks ------------------------------ */
  jab: {
    dur: 22,
    hit: [4, 8],
    keys: [
      KEY(0, {}),
      KEY(3, { aLx: 34, aLz: 8, eL: 120, c2: -10, s2: -5, hy: -0.09 }),
      KEY(6, {
        hy: 0.005, hx: 0.16, s1: 11, s2: 15, c2: 28, h1: 3,
        aLx: 104, aLz: 2, eL: 2, aRx: 22, eR: 134,
        lLx: 30, kL: 8, lRx: -30, kR: 26,
      }, easeOut),
      KEY(9, {
        hy: -0.01, hx: 0.14, s1: 10, s2: 13, c2: 25,
        aLx: 98, aLz: 3, eL: 6, aRx: 24, eR: 130,
        lLx: 28, kL: 10, lRx: -28, kR: 25,
      }),
      KEY(16, { hy: -0.07, hx: 0.04, aLx: 56, eL: 88, c2: 4 }),
      KEY(22, {}),
    ],
  },
  heavy: {
    dur: 32,
    hit: [10, 15],
    keys: [
      KEY(0, {}),
      KEY(7, {
        hy: -0.13, hx: -0.06, s2: -16, c2: -20, s1: 2,
        aRx: 2, aRz: 16, eR: 136, aLx: 58, aLz: 18, eL: 112,
        lRx: -12, kR: 34,
      }),
      KEY(12, {
        hy: 0.005, hx: 0.26, s1: 16, s2: 23, c2: 38, h1: 4,
        aRx: 106, aRz: -6, eR: 2, aLx: 28, aLz: 26, eL: 136,
        lLx: 40, kL: 6, lRx: -34, kR: 18, fR: 16,
      }, easeOut),
      KEY(16, {
        hy: -0.01, hx: 0.24, s1: 15, s2: 21, c2: 35,
        aRx: 100, aRz: -5, eR: 6, aLx: 30, aLz: 25, eL: 132,
        lLx: 38, kL: 8, lRx: -32, kR: 18,
      }),
      KEY(25, { hy: -0.09, hx: 0.07, aRx: 46, eR: 70, c2: 8, s2: 6 }),
      KEY(32, {}),
    ],
  },
  kick: {
    dur: 32,
    hit: [11, 16],
    keys: [
      KEY(0, {}),
      KEY(8, {
        hy: -0.14, hx: -0.05, s1: -3, s2: -12, c2: -14,
        lRx: -26, kR: 82, fR: 16, aLx: 64, aLz: 16, eL: 118, aRx: 8, aRz: 20, eR: 120,
      }),
      KEY(13, {
        hy: 0.03, hx: 0.16, s1: -20, s2: 16, c2: 26, h1: 5,
        lRx: 94, kR: 6, fR: 16, lLx: 4, kL: 12,
        aLx: 18, aLz: 54, eL: 54, aRx: -26, aRz: 54, eR: 40,
      }, easeOut),
      KEY(17, {
        hy: 0.02, hx: 0.15, s1: -18, s2: 14, c2: 23,
        lRx: 98, kR: 4, fR: 14, lLx: 5, kL: 14,
        aLx: 16, aLz: 52, eL: 56, aRx: -24, aRz: 52, eR: 42,
      }),
      KEY(24, {
        hy: -0.13, hx: 0.02, s1: 0, lRx: 12, kR: 62, fR: 4,
        aLx: 52, aLz: 20, eL: 96, aRx: 12, aRz: 18, eR: 110,
      }),
      KEY(32, {}),
    ],
  },
  uppercut: {
    dur: 38,
    hit: [12, 19],
    launch: true,
    keys: [
      KEY(0, {}),
      KEY(8, {
        hy: -0.26, hx: -0.04, s1: 16, c1: 8, h1: -4,
        aRx: -14, aRz: 18, eR: 142, aLx: 58, aLz: 16, eL: 118,
        lLx: 32, kL: 54, lRx: -8, kR: 58,
      }),
      KEY(13, {
        hy: 0.16, hx: 0.12, s1: -14, s2: 10, c2: 20, h1: -8,
        aRx: 146, aRz: 6, eR: 16, aLx: 24, aLz: 30, eL: 96,
        lLx: 6, kL: 6, lRx: -18, kR: 8, fR: 22,
      }, easeOut),
      KEY(18, {
        hy: 0.19, hx: 0.12, s1: -12, s2: 9, c2: 18,
        aRx: 152, aRz: 6, eR: 12, aLx: 22, aLz: 30, eL: 94,
        lLx: 4, kL: 4, lRx: -20, kR: 6, fR: 24,
      }),
      KEY(28, { hy: -0.12, hx: 0.04, s1: 6, aRx: 74, eR: 58, aLx: 46, eL: 106, lRx: -14, kR: 30 }),
      KEY(38, {}),
    ],
  },
  lowkick: {
    dur: 30,
    hit: [9, 14],
    low: true,
    keys: [
      KEY(0, {}),
      KEY(6, {
        hy: -0.28, s1: 16, c1: 6,
        lLx: 30, kL: 52, lRx: -6, kR: 58, aLx: 56, eL: 104, aRx: 26, eR: 118,
      }),
      KEY(11, {
        hy: -0.31, hx: 0.12, s1: 22, c1: 8, h1: -4,
        lRx: 66, kR: 6, fR: 10, lLx: 34, kL: 62,
        aLx: 40, aLz: 34, eL: 78, aRx: 16, aRz: 26, eR: 100,
      }, easeOut),
      KEY(15, {
        hy: -0.3, hx: 0.12, s1: 21,
        lRx: 70, kR: 4, lLx: 34, kL: 62,
        aLx: 38, aLz: 34, eL: 76, aRx: 16, aRz: 26, eR: 100,
      }),
      KEY(22, { hy: -0.2, s1: 12, lRx: 8, kR: 54, aLx: 52, eL: 98, aRx: 22, eR: 112 }),
      KEY(30, {}),
    ],
  },

  /* -------------------------------- super -------------------------------- */
  superA: {
    dur: 60,
    hit: [24, 40],
    keys: [
      KEY(0, {}),
      KEY(9, {
        hy: -0.22, hrx: -4, s1: 18, c1: 10, h1: -12, h2: -8,
        aRx: -18, aRz: 34, eR: 150, aLx: -22, aLz: 40, eL: 146,
        lLx: 34, kL: 52, lRx: -14, kR: 54,
      }),
      KEY(20, {
        hy: -0.26, s1: 22, c1: 12, h1: -16,
        aRx: -34, aRz: 46, eR: 158, aLx: -36, aLz: 50, eL: 156,
        lLx: 36, kL: 58, lRx: -16, kR: 60,
      }),
      KEY(26, {
        hy: 0.02, hx: 0.4, s1: 8, s2: 18, c2: 30, h1: 6,
        aRx: 96, aRz: -10, eR: 2, aLx: 24, aLz: 34, eL: 120,
        lLx: 34, kL: 12, lRx: -30, kR: 14, fR: 16,
      }, easeOutCubic),
      KEY(36, {
        hy: 0.0, hx: 0.55, s1: 12, s2: 16, c2: 26,
        aRx: 92, aRz: -8, eR: 6, aLx: 20, aLz: 36, eL: 118,
        lLx: 36, kL: 14, lRx: -32, kR: 16,
      }),
      KEY(46, {
        hy: -0.14, hx: 0.5, s1: 2, c2: 6,
        aRx: 58, eR: 74, aLx: 44, eL: 104,
        lLx: 26, kL: 24, lRx: -24, kR: 28,
      }),
      KEY(60, { hx: 0.5 }),
    ],
  },

  /* ------------------------------ mobility ------------------------------ */
  dash: {
    dur: 16,
    keys: [
      KEY(0, {}),
      KEY(3, {
        hy: -0.17, hx: 0.08, s1: 22, c1: 10, h1: -6,
        aLx: -30, aLz: 8, eL: 58, aRx: -42, aRz: 10, eR: 50,
        lRx: 52, kR: 38, lLx: -28, kL: 20,
      }, easeOut),
      KEY(9, {
        hy: -0.11, hx: 0.05, s1: 13,
        aLx: -16, eL: 66, aRx: -24, eR: 60,
        lRx: 26, kR: 22, lLx: -12, kL: 16,
      }, easeOut),
      KEY(16, {}),
    ],
  },
  backdash: {
    dur: 18,
    keys: [
      KEY(0, {}),
      KEY(4, {
        hy: -0.2, hx: -0.06, s1: -16, h1: 9,
        aLx: 66, aLz: 20, eL: 94, aRx: 58, aRz: 18, eR: 90,
        lLx: 30, kL: 44, lRx: -34, kR: 16,
      }, easeOut),
      KEY(10, {
        hy: -0.14, s1: -9, aLx: 58, eL: 92, aRx: 50, eR: 88,
        lLx: 20, kL: 28, lRx: -22, kR: 18,
      }, easeOut),
      KEY(18, {}),
    ],
  },
  airP: {
    dur: 22,
    hit: [4, 10],
    keys: [
      KEY(0, { hy: -0.02, aLx: 42, eL: 92, aRx: 40, eR: 102, lLx: 28, kL: 48, lRx: -20, kR: 32 }),
      KEY(4, {
        hy: 0.02, hx: 0.1, s1: 13, s2: 14, c2: 24,
        aLx: 100, aLz: 4, eL: 2, aRx: 16, eR: 138,
        lLx: 34, kL: 32, lRx: -26, kR: 46,
      }, easeOut),
      KEY(10, {
        aLx: 92, eL: 8, aRx: 18, eR: 132,
        s1: 11, c2: 20, lLx: 30, kL: 36, lRx: -22, kR: 40,
      }),
      KEY(22, { aLx: 48, eL: 88, aRx: 34, eR: 112, lLx: 20, kL: 32, lRx: -18, kR: 30 }),
    ],
  },
  airK: {
    dur: 28,
    hit: [6, 14],
    keys: [
      KEY(0, { hy: -0.02, aLx: 56, eL: 96, aRx: 30, eR: 110 }),
      KEY(6, {
        hy: 0.04, hx: 0.1, s1: -16, s2: 14, c2: 20,
        lRx: 90, kR: 6, fR: 14, lLx: 12, kL: 62,
        aLx: 16, aLz: 54, eL: 50, aRx: -14, aRz: 46, eR: 64,
      }, easeOut),
      KEY(14, {
        hy: 0.02, hx: 0.09, s1: -13, s2: 12, lRx: 84, kR: 10,
        lLx: 10, kL: 58, aLx: 14, aLz: 50, eL: 54, aRx: -12, aRz: 44, eR: 64,
      }),
      KEY(28, { lRx: 12, kR: 42, lLx: 8, kL: 42, aLx: 48, eL: 92, aRx: 30, eR: 108 }),
    ],
  },
  special: {
    dur: 36,
    hit: [12, 22],
    keys: [
      KEY(0, {}),
      KEY(8, {
        hy: -0.22, hx: -0.1, s1: 15, s2: -16, c2: -20,
        aLx: -22, aLz: 28, eL: 130, aRx: -34, aRz: 30, eR: 134,
        lLx: 30, kL: 48, lRx: -24, kR: 52,
      }),
      KEY(13, {
        hy: 0.0, hx: 0.26, s1: 11, s2: 16, c2: 30, h1: 2,
        aLx: 96, aLz: 4, eL: 4, aRx: 88, aRz: 6, eR: 8,
        lLx: 30, kL: 12, lRx: -30, kR: 18,
      }, easeOut),
      KEY(22, {
        hy: -0.03, hx: 0.24, s1: 10, s2: 14, c2: 27,
        aLx: 90, aLz: 5, eL: 10, aRx: 84, aRz: 7, eR: 12,
      }),
      KEY(36, {}),
    ],
  },
};

function lerpPoseInto(out, a, b, t) {
  for (let i = 0; i < POSE_KEYS.length; i++) {
    const k = POSE_KEYS[i];
    const av = a[k], bv = b[k];
    out[k] = av + (bv - av) * t;
  }
  return out;
}
function copyPose(out, a) {
  for (let i = 0; i < POSE_KEYS.length; i++) out[POSE_KEYS[i]] = a[POSE_KEYS[i]];
  return out;
}
function blendPose(out, a, b, t) {
  return lerpPoseInto(out, a, b, t);
}

const _sampleTmp = P();
function sampleAnim(anim, frame, out) {
  const keys = anim.keys;
  if (keys.length === 1) return out ? copyPose(out, keys[0].p) : keys[0].p;
  let i = 0;
  while (i < keys.length - 2 && frame >= keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1];
  let t = clamp((frame - a.t) / Math.max(b.t - a.t, 1), 0, 1);
  t = b.ease ? b.ease(t) : smoothstep(t);
  return out ? lerpPoseInto(out, a.p, b.p, t) : lerpPoseInto(P(), a.p, b.p, t);
}

/* Procedural life on top of the keyframes: breathing, weight shift, hair. */
function addLife(out, t, moving, hurt) {
  const br = Math.sin(t * 2.1) * 1.2;
  const sway = Math.sin(t * 1.35) * 1.1;
  out.c1 += br * 0.5;
  out.s1 += br * 0.35;
  out.h1 += Math.sin(t * 1.7) * 0.8;
  out.hy += br * 0.0022;
  out.aLy += sway * 0.5;
  out.aRy -= sway * 0.4;
  if (moving) {
    out.hy += Math.abs(Math.sin(t * 9)) * 0.012;
  }
  if (hurt) out.hrz += Math.sin(t * 30) * 1.2;
}

/* --------------------------------------------------------------- drawing */

const _lm = M4.create();
const _jm = M4.create();
const _partM = M4.create();
const _tmpM = M4.create();
const J = {
  root: M4.create(), spine: M4.create(), chest: M4.create(), neck: M4.create(), head: M4.create(),
  shL: M4.create(), elL: M4.create(), wrL: M4.create(),
  shR: M4.create(), elR: M4.create(), wrR: M4.create(),
  hipL: M4.create(), knL: M4.create(), ftL: M4.create(),
  hipR: M4.create(), knR: M4.create(), ftR: M4.create(),
};

function joint(out, parent, ox, oy, oz, rx, ry, rz) {
  M4.trs(_lm, ox, oy, oz, rx * RAD, ry * RAD, rz * RAD);
  M4.mul(out, parent, _lm);
}

function part(batch, jointM, mesh, ox, oy, oz, rx, ry, rz, sx, sy, sz, col, emi, alpha) {
  M4.trs(_lm, ox, oy, oz, rx * RAD, ry * RAD, rz * RAD);
  if (sx !== 1 || sy !== 1 || sz !== 1) {
    _lm[0] *= sx; _lm[1] *= sx; _lm[2] *= sx;
    _lm[4] *= sy; _lm[5] *= sy; _lm[6] *= sy;
    _lm[8] *= sz; _lm[9] *= sz; _lm[10] *= sz;
  }
  M4.mul(_partM, jointM, _lm);
  batch.push(mesh, _partM, col[0], col[1], col[2], emi ? emi[0] : 0, emi ? emi[1] : 0, emi ? emi[2] : 0, alpha === undefined ? 1 : alpha);
}

/* box between two world points — used by the scarf ribbon */
function boxBetween(batch, ax, ay, az, bx, by, bz, w, h, col, emi, alpha) {
  let dx = bx - ax, dy = by - ay, dz = bz - az;
  const len = Math.hypot(dx, dy, dz) || 0.001;
  dx /= len; dy /= len; dz /= len;
  // build an orthonormal basis with Y along the segment
  let ux = 0, uy = 1, uz = 0;
  if (Math.abs(dy) > 0.95) { ux = 1; uy = 0; }
  let xx = uy * dz - uz * dy, xy = uz * dx - ux * dz, xz = ux * dy - uy * dx;
  let l = Math.hypot(xx, xy, xz) || 1;
  xx /= l; xy /= l; xz /= l;
  const zx = xy * dz - xz * dy, zy = xz * dx - xx * dz, zz = xx * dy - xy * dx;
  M4.ident(_tmpM);
  _tmpM[0] = xx * w; _tmpM[1] = xy * w; _tmpM[2] = xz * w;
  _tmpM[4] = dx * len; _tmpM[5] = dy * len; _tmpM[6] = dz * len;
  _tmpM[8] = zx * w; _tmpM[9] = zy * w; _tmpM[10] = zz * w;
  _tmpM[12] = ax + dx * len * 0.5; _tmpM[13] = ay + dy * len * 0.5; _tmpM[14] = az + dz * len * 0.5;
  // mesh is a unit box centred at origin, so shrink Y around centre
  _tmpM[4] = dx * len; _tmpM[5] = dy * len; _tmpM[6] = dz * len;
  batch.push(MESHES.box, _tmpM, col[0], col[1], col[2], emi ? emi[0] : 0, emi ? emi[1] : 0, emi ? emi[2] : 0, alpha === undefined ? 1 : alpha);
  void h;
}

function drawFighter(batch, f, time) {
  const C = f.c;
  const p = f.pose;
  const suit = C.suit, suit2 = C.suit2, acc = C.accent, acc2 = C.accent2;
  const dimAcc = scaleRGB(acc, 0.16);
  const glowAmt = f.glow || 0;
  const e = (k) => [acc[0] * k * (1 + glowAmt * 1.6), acc[1] * k * (1 + glowAmt * 1.6), acc[2] * k * (1 + glowAmt * 1.6)];

  const face = f.face === 1 ? Math.PI / 2 : -Math.PI / 2;
  // hips sit a leg-length above the floor, otherwise the lower body is buried
  const HIP_H = 0.98;
  M4.trs(J.root, f.x + p.hx * f.face, f.y + p.hy + HIP_H, p.hz, p.hrx * RAD, face + p.hry * RAD, p.hrz * RAD);

  joint(J.spine, J.root, 0, 0.14, 0, p.s1, p.s2, p.s3);
  joint(J.chest, J.spine, 0, 0.2, 0, p.c1, p.c2, p.c3);
  joint(J.neck, J.chest, 0, 0.2, 0, p.n1, 0, 0);
  joint(J.head, J.neck, 0, 0.03, 0, p.h1, p.h2, p.h3);

  joint(J.shL, J.chest, 0.225, 0.135, 0, -p.aLx, p.aLy, p.aLz);
  joint(J.elL, J.shL, 0, -0.3, 0, -p.eL, 0, 0);
  joint(J.wrL, J.elL, 0, -0.27, 0, 0, 0, 0);
  joint(J.shR, J.chest, -0.225, 0.135, 0, -p.aRx, -p.aRy, -p.aRz);
  joint(J.elR, J.shR, 0, -0.3, 0, -p.eR, 0, 0);
  joint(J.wrR, J.elR, 0, -0.27, 0, 0, 0, 0);

  joint(J.hipL, J.root, 0.125, -0.05, 0, -p.lLx, p.lLy, p.lLz);
  joint(J.knL, J.hipL, 0, -0.42, 0, p.kL, 0, 0);
  joint(J.ftL, J.knL, 0, -0.4, 0, p.fL, 0, 0);
  joint(J.hipR, J.root, -0.125, -0.05, 0, -p.lRx, -p.lRy, -p.lRz);
  joint(J.knR, J.hipR, 0, -0.42, 0, p.kR, 0, 0);
  joint(J.ftR, J.knR, 0, -0.4, 0, p.fR, 0, 0);

  // world positions of the fists feed the additive glow layer
  const xp = (m, x, y, z) => [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ];
  f.fistL = xp(J.wrL, 0, -0.04, 0.02);
  f.fistR = xp(J.wrR, 0, -0.04, 0.02);

  /* --- torso --- */
  part(batch, J.root, RIGM.pelvis, 0, -0.04, 0, 0, 0, 0, 1, 1, 1, suit);
  part(batch, J.spine, RIGM.abdomen, 0, -0.02, 0, 0, 0, 0, 1, 1, 1, suit);
  part(batch, J.chest, RIGM.chest, 0, -0.02, 0, 0, 0, 0, 1, 1, 1, suit2);
  // chest plate
  part(batch, J.chest, RIGM.plate, 0, 0.09, 0.16, 0, 0, 0, 0.3, 0.2, 0.09, suit, e(0.05));
  part(batch, J.chest, RIGM.plate, 0, 0.19, 0.155, 0, 0, 0, 0.22, 0.035, 0.075, acc, e(0.7));
  // core light
  part(batch, J.chest, RIGM.core, 0, 0.1, 0.205, 0, 0, 0, 1, 1, 0.7, acc, e(1.35));
  // belt
  part(batch, J.root, RIGM.plate, 0, 0.05, 0, 0, 0, 0, 0.32, 0.06, 0.25, suit2, e(0.45));
  // back pack / spine unit
  part(batch, J.spine, RIGM.plate, 0, 0.12, -0.15, 0, 0, 0, 0.2, 0.24, 0.07, suit, e(0.02));
  part(batch, J.spine, RIGM.core, 0, 0.12, -0.2, 0, 0, 0, 0.7, 0.9, 0.5, acc, e(0.8));

  /* --- head --- */
  part(batch, J.neck, RIGM.neck, 0, 0.03, 0, 0, 0, 0, 1, 1, 1, C.skin);
  part(batch, J.head, RIGM.head, 0, 0.115, 0, 0, 0, 0, 0.98, 1.02, 0.96, C.skin);
  // visor
  part(batch, J.head, RIGM.plate, 0, 0.13, 0.12, 0, 0, 0, 0.21, 0.062, 0.07, acc2, e(1.2));
  // jaw guard
  part(batch, J.head, RIGM.plate, 0, 0.055, 0.09, 0, 0, 0, 0.16, 0.07, 0.1, suit2);
  // crest / hair, one silhouette per fighter
  const hair = C.hair || 0;
  if (hair === 0) {
    part(batch, J.head, RIGM.shard, 0, 0.19, -0.03, 0, 0, 0, 0.055, 0.24, 0.14, acc, e(0.55));
    part(batch, J.head, RIGM.shard, 0.07, 0.15, -0.09, -22, 0, 18, 0.045, 0.22, 0.12, suit2, e(0.15));
    part(batch, J.head, RIGM.shard, -0.07, 0.15, -0.09, -22, 0, -18, 0.045, 0.22, 0.12, suit2, e(0.15));
  } else if (hair === 1) {
    part(batch, J.head, RIGM.shard, 0, 0.14, -0.13, -46, 0, 0, 0.16, 0.36, 0.1, suit2, e(0.1));
    part(batch, J.head, RIGM.shard, 0, 0.2, -0.06, -18, 0, 0, 0.1, 0.1, 0.16, acc, e(0.6));
  } else if (hair === 2) {
    for (let s = -1; s <= 1; s++) {
      part(batch, J.head, RIGM.shard, s * 0.055, 0.2, -0.02, 0, 0, s * 10, 0.035, 0.2 - Math.abs(s) * 0.05, 0.1, s === 0 ? acc : suit2, e(s === 0 ? 0.7 : 0.2));
    }
  } else {
    part(batch, J.head, RIGM.plate, 0, 0.03, 0.09, -8, 0, 0, 0.15, 0.14, 0.05, suit2, e(0.12));
    part(batch, J.head, RIGM.shard, 0, 0.06, 0.15, 0, 0, 0, 0.12, 0.035, 0.05, acc, e(0.9));
  }
  // ear fins
  part(batch, J.head, RIGM.shard, 0.13, 0.1, -0.02, 0, 0, -66, 0.03, 0.14, 0.07, acc, e(0.9));
  part(batch, J.head, RIGM.shard, -0.13, 0.1, -0.02, 0, 0, 66, 0.03, 0.14, 0.07, acc, e(0.9));

  /* --- arms --- */
  for (let s = 0; s < 2; s++) {
    const sh = s === 0 ? J.shL : J.shR;
    const el = s === 0 ? J.elL : J.elR;
    const wr = s === 0 ? J.wrL : J.wrR;
    part(batch, sh, RIGM.pad, 0, -0.01, 0, 0, 0, 0, 1.0, 0.86, 1.0, suit2, e(0.1));
    part(batch, sh, RIGM.pad, 0, 0.02, 0, 0, 0, 0, 0.8, 0.5, 0.8, acc, e(0.6));
    part(batch, sh, RIGM.upperArm, 0, 0, 0, 0, 0, 0, 1, 1, 1, suit);
    part(batch, el, RIGM.foreArm, 0, 0, 0, 0, 0, 0, 1, 1, 1, suit2);
    part(batch, el, RIGM.plate, 0, -0.11, 0, 0, 0, 0, 0.145, 0.19, 0.15, suit, e(0.03));
    part(batch, el, RIGM.plate, 0, -0.19, 0.055, 0, 0, 0, 0.1, 0.035, 0.07, acc, e(1.1));
    part(batch, wr, RIGM.hand, 0, -0.02, 0.01, 0, 0, 0, 0.98, 0.96, 0.98, C.skin);
    part(batch, wr, RIGM.plate, 0, -0.03, 0.06, 0, 0, 0, 0.11, 0.06, 0.06, acc, e(1.5));
  }

  /* --- weapon in the right hand --- */
  drawWeapon(batch, J.wrR, f.weapon, C, e);

  /* --- legs --- */
  for (let s = 0; s < 2; s++) {
    const hip = s === 0 ? J.hipL : J.hipR;
    const kn = s === 0 ? J.knL : J.knR;
    const ft = s === 0 ? J.ftL : J.ftR;
    part(batch, hip, RIGM.thigh, 0, 0, 0, 0, 0, 0, 1, 1, 1, suit);
    part(batch, kn, RIGM.knee, 0, 0.01, 0.015, 0, 0, 0, 0.95, 0.9, 0.95, suit2, e(0.06));
    part(batch, kn, RIGM.plate, 0, 0.005, 0.075, 0, 0, 0, 0.1, 0.08, 0.05, acc, e(0.8));
    part(batch, kn, RIGM.shin, 0, 0, 0, 0, 0, 0, 1, 1, 1, suit2);
    part(batch, ft, RIGM.boot, 0, -0.045, 0.07, 0, 0, 0, 0.17, 0.1, 0.32, suit);
    part(batch, ft, RIGM.plate, 0, -0.085, 0.09, 0, 0, 0, 0.15, 0.02, 0.28, acc, e(0.9));
    part(batch, ft, RIGM.plate, 0, -0.03, 0.2, 0, 12, 0, 0.12, 0.05, 0.06, acc, e(1.1));
  }

  /* --- scarf / energy ribbon --- */
  const rib = f.ribbon;
  if (rib && rib.length > 1) {
    const pts = [];
    pts.push(rib[0]);
    for (let i = 1; i < rib.length; i++) pts.push(rib[i]);
    const n = pts.length;
    for (let i = 0; i < n - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const w = 0.13 - (i / (n - 1)) * 0.08;
      const col = i === 0 ? acc : scaleRGB(acc, 0.65);
      boxBetween(batch, a[0], a[1], a[2], b[0], b[1], b[2], w, 2, col, e(0.55 + 0.2 * (1 - i / n)), 1);
    }
  }
  if (f.hat) drawHat(batch, J.head, f.hat);
  if (f.fistfx) {
    const c = f.fistfx;
    const em = [c[0] * 1.9, c[1] * 1.9, c[2] * 1.9];
    part(batch, J.wrL, RIGM.core, 0, -0.04, 0.02, 0, 0, 0, 1.7, 1.7, 1.7, c, em);
    part(batch, J.wrR, RIGM.core, 0, -0.04, 0.02, 0, 0, 0, 1.7, 1.7, 1.7, c, em);
  }
  void dimAcc;
  void suit2;
  void time;
}

/* limited cosmetic: a tall court hat that sits on the head joint */
function drawHat(batch, head, col) {
  const band = scaleRGB(col, 0.35);
  part(batch, head, RIGM.plate, 0, 0.245, 0, 0, 0, 0, 0.47, 0.045, 0.47, band, [0.18, 0.11, 0.02]);
  part(batch, head, RIGM.plate, 0, 0.35, 0, 0, 0, 0, 0.3, 0.21, 0.3, col, [0.5, 0.34, 0.06]);
  part(batch, head, RIGM.plate, 0, 0.3, 0, 0, 0, 0, 0.32, 0.05, 0.32, band, [0.85, 0.6, 0.1]);
}

/* Weapon models are built from the shared box/cylinder meshes, so they cost
   nothing extra in draw calls. */
function drawWeapon(batch, wrist, kind, C, e) {
  if (!kind || kind === "none") return;
  const steel = [0.42, 0.46, 0.55];
  const acc = C.accent;
  if (kind === "blade") {
    part(batch, wrist, RIGM.plate, 0, -0.03, 0.02, 0, 0, 0, 0.15, 0.07, 0.13, C.suit2, e(0.2));
    part(batch, wrist, RIGM.plate, 0, -0.4, 0.04, 0, 0, 0, 0.055, 0.66, 0.11, steel, e(0.2));
    part(batch, wrist, RIGM.plate, 0, -0.42, 0.1, 0, 0, 0, 0.02, 0.6, 0.03, acc, e(1.6));
    part(batch, wrist, RIGM.plate, 0, -0.76, 0.04, 0, 45, 0, 0.045, 0.16, 0.1, steel, e(0.25));
  } else if (kind === "staff") {
    part(batch, wrist, RIGM.plate, 0, 0, 0.03, 0, 0, 0, 0.05, 1.55, 0.05, [0.3, 0.24, 0.2], e(0.08));
    part(batch, wrist, RIGM.plate, 0, -0.72, 0.03, 0, 0, 0, 0.07, 0.09, 0.07, acc, e(1.7));
    part(batch, wrist, RIGM.plate, 0, 0.72, 0.03, 0, 0, 0, 0.06, 0.08, 0.06, acc, e(1.2));
  } else if (kind === "claw") {
    for (let s = -1; s <= 1; s++) {
      part(batch, wrist, RIGM.plate, s * 0.045, -0.15, 0.07, 16, 0, s * 8, 0.024, 0.2, 0.05, steel, e(0.3));
      part(batch, wrist, RIGM.plate, s * 0.045, -0.24, 0.085, 16, 0, s * 8, 0.014, 0.06, 0.03, acc, e(1.8));
    }
  } else if (kind === "knuckle") {
    part(batch, wrist, RIGM.plate, 0, -0.055, 0.055, 0, 0, 0, 0.15, 0.1, 0.08, C.suit2, e(0.25));
    part(batch, wrist, RIGM.plate, 0, -0.075, 0.1, 0, 0, 0, 0.13, 0.03, 0.03, acc, e(2.2));
  }
}

/* blob shadow: three stacked discs fake a soft gradient cheaply */
function drawShadow(batch, x, y, z, scale, alpha) {
  if (alpha <= 0.005) return;
  M4.trs(_tmpM, x, 0.014, z, 0, 0, 0);
  const rings = [[1.0, 0.3], [0.74, 0.5], [0.46, 0.75]];
  for (const [s, a] of rings) {
    _tmpM[0] = 0.62 * scale * s;
    _tmpM[5] = 1;
    _tmpM[10] = 0.34 * scale * s;
    batch.push(RIGM.shadow, _tmpM, 0, 0, 0, 0, 0, 0, alpha * a);
  }
  void y;
}

/* Fighter factory keeps pose + ribbon state together. */
function makeFighterVisual(char) {
  return {
    c: {
      suit: hexRGB(char.suit),
      suit2: hexRGB(char.suit2),
      skin: hexRGB(char.skin),
      accent: hexRGB(char.accent),
      accent2: hexRGB(char.accent2),
      hair: char.hair || 0,
    },
    weapon: "none",
    accentHex: char.accent,
    pose: P(),
    target: P(),
    ribbon: [
      [0, 1.3, -0.2], [0, 1.2, -0.4], [0, 1.1, -0.55], [0, 1.0, -0.66],
    ],
    glow: 0,
    face: 1,
    x: 0,
    y: 0,
  };
}
