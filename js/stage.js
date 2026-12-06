/* NEON ARENA — stage construction. All static geometry is baked once into the
   renderer's static batch; animated props are appended every frame. */

"use strict";

const STAGES = [
  {
    id: "neon", name: "NEON SPIRE", price: 180, prop: "city",
    note: "A floating platform over a sleepless skyline.",
    sky: [0.028, 0.035, 0.075], fog: [0.045, 0.062, 0.12],
    accent: [0.24, 0.95, 0.86],
    floor: [0.045, 0.05, 0.075], floor2: [0.07, 0.08, 0.115],
    rim: [0.05, 0.055, 0.08], grid: [0.06, 0.12, 0.16],
    metal: [0.055, 0.062, 0.095], metal2: [0.03, 0.033, 0.05],
  },
  {
    id: "dojo", name: "LANTERN DOJO", price: 0, prop: "dojo",
    note: "Rain on the boards, lanterns in the rafters.",
    sky: [0.055, 0.032, 0.048], fog: [0.085, 0.05, 0.06],
    accent: [1.0, 0.45, 0.2],
    floor: [0.12, 0.082, 0.068], floor2: [0.16, 0.11, 0.086],
    rim: [0.09, 0.058, 0.048], grid: [0.2, 0.11, 0.07],
    metal: [0.1, 0.07, 0.058], metal2: [0.05, 0.034, 0.03],
  },
  {
    id: "bamboo", name: "WHISPERING GROVE", price: 260, prop: "bamboo",
    note: "Moonlight between a thousand stalks.",
    sky: [0.016, 0.04, 0.034], fog: [0.03, 0.075, 0.055],
    accent: [0.5, 1.0, 0.6],
    floor: [0.05, 0.08, 0.06], floor2: [0.07, 0.105, 0.078],
    rim: [0.05, 0.085, 0.06], grid: [0.12, 0.3, 0.16],
    metal: [0.06, 0.11, 0.07], metal2: [0.03, 0.06, 0.04],
  },
  {
    id: "caldera", name: "EMBER CALDERA", price: 420, prop: "lava",
    note: "A ring of stone above a breathing volcano.",
    sky: [0.055, 0.02, 0.018], fog: [0.11, 0.045, 0.03],
    accent: [1.0, 0.42, 0.14],
    floor: [0.09, 0.052, 0.045], floor2: [0.125, 0.072, 0.058],
    rim: [0.085, 0.05, 0.045], grid: [0.28, 0.12, 0.06],
    metal: [0.09, 0.055, 0.05], metal2: [0.045, 0.028, 0.025],
  },
  {
    id: "frost", name: "FROZEN TEMPLE", price: 340, prop: "ice",
    note: "Wind-cut ice above a silent glacier.",
    sky: [0.028, 0.05, 0.095], fog: [0.07, 0.1, 0.16],
    accent: [0.52, 0.84, 1.0],
    floor: [0.065, 0.085, 0.125], floor2: [0.095, 0.125, 0.175],
    rim: [0.07, 0.09, 0.13], grid: [0.12, 0.2, 0.26],
    metal: [0.08, 0.1, 0.15], metal2: [0.04, 0.05, 0.08],
  },
];

const STAGE = {
  radius: 8.4,
  def: STAGES[0],
  accent: [0.24, 0.95, 0.86],
  sky: [0.028, 0.035, 0.075],
  fog: [0.045, 0.062, 0.12],
};

const MESHES = {};

function buildMeshes() {
  MESHES.limb = makeLimb(0.087, 0.34, 7);
  MESHES.limbThin = makeLimb(0.07, 0.32, 7);
  MESHES.head = makeSphere(0.155, 10, 7);
  MESHES.joint = makeSphere(0.085, 7, 5);
  MESHES.hand = makeSphere(0.075, 7, 5);
  MESHES.box = makeBox(1, 1, 1);
  MESHES.disc = makeDisc(1, 40);
  MESHES.annulus = makeDisc(1, 64, 0.955);
  MESHES.floor = makeDisc(STAGE.radius, 48);
  MESHES.ring = makeRing(1, 0.12, 40);
  MESHES.ringThick = makeRing(1, 0.4, 48);
  MESHES.plane = makePlaneZ(1, 1);
  MESHES.cyl = makeCylinder(1, 1, 10);
  MESHES.rock = lathe(
    [
      { y: 0.34, r: 0.02 },
      { y: 0.16, r: 0.3 },
      { y: -0.1, r: 0.42 },
      { y: -0.34, r: 0.12 },
    ],
    6,
    true,
    true
  );
  MESHES.spire = lathe(
    [
      { y: 1.0, r: 0.02 },
      { y: 0.45, r: 0.22 },
      { y: 0.0, r: 0.34 },
      { y: -0.55, r: 0.18 },
    ],
    5,
    true,
    true
  );
}

function addBoxAt(batch, cx, cy, cz, w, h, d, col, emi, alpha) {
  const m = M4.create();
  M4.trs(m, cx, cy, cz, 0, 0, 0);
  m[0] = w; m[5] = h; m[10] = d;
  batch.push(MESHES.box, m, col[0], col[1], col[2], emi ? emi[0] : 0, emi ? emi[1] : 0, emi ? emi[2] : 0, alpha === undefined ? 1 : alpha);
}

/* Scale a rotated matrix by its local axes (T * R * S). Overwriting the
   matrix diagonal after a rotation shears the mesh, so never do that. */
function scaleMat(m, sx, sy, sz) {
  for (let i = 0; i < 3; i++) {
    m[i] *= sx;
    m[4 + i] *= sy;
    m[8 + i] *= sz;
  }
  return m;
}

/* ---------------------------------------------------------------- stages */

function buildStage(def) {
  const D = def || STAGES[0];
  STAGE.def = D;
  STAGE.accent = D.accent;
  STAGE.sky = D.sky;
  STAGE.fog = D.fog;

  const B = GL.stage;
  B.reset();
  const A = D.accent;
  const metal = D.metal, metal2 = D.metal2;
  const dojo = D.prop === "dojo";
  const ice = D.prop === "ice";
  const bamboo = D.prop === "bamboo";
  const lava = D.prop === "lava";

  /* --- platform -------------------------------------------------------- */
  const sc = M4.create();
  M4.trs(sc, 0, 0, 0, 0, 0, 0);
  sc[0] = STAGE.radius; sc[10] = STAGE.radius;
  B.push(MESHES.floor, sc, D.floor[0], D.floor[1], D.floor[2], 0, 0, 0, 1);

  const inr = M4.create();
  M4.trs(inr, 0, 0.006, 0, 0, 0, 0);
  inr[0] = STAGE.radius * 0.97; inr[10] = STAGE.radius * 0.97;
  B.push(MESHES.disc, inr, D.floor2[0], D.floor2[1], D.floor2[2], 0, 0, 0, 1);

  // glowing grid: concentric rings + radial spokes
  const gridCol = D.grid;
  for (let i = 1; i <= 5; i++) {
    const r = i * 1.55;
    const rm = M4.create();
    M4.trs(rm, 0, 0.08, 0, 0, 0, 0);
    rm[0] = r; rm[10] = r;
    const inten = i === 5 ? 1.9 : 1.05;
    B.push(MESHES.annulus, rm, gridCol[0] * 1.5, gridCol[1] * 1.5, gridCol[2] * 1.5, A[0] * inten, A[1] * inten, A[2] * inten, 1);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const len = STAGE.radius * 0.94;
    const sm = M4.create();
    M4.trs(sm, Math.cos(a) * len * 0.5, 0.012, Math.sin(a) * len * 0.5, 0, -a, 0);
    scaleMat(sm, len, 0.012, 0.022);
    B.push(MESHES.box, sm, gridCol[0], gridCol[1], gridCol[2], A[0] * 0.16, A[1] * 0.16, A[2] * 0.16, 1);
  }

  // centre motif: a painted seal on wood, a circuit ring on metal
  const cm = M4.create();
  M4.trs(cm, 0, 0.09, 0, 0, 0, 0);
  cm[0] = 1.4; cm[10] = 1.4;
  B.push(MESHES.annulus, cm, gridCol[0], gridCol[1], gridCol[2], A[0] * 0.75, A[1] * 0.75, A[2] * 0.75, 1);
  if (dojo) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bm = M4.create();
      M4.trs(bm, Math.cos(a) * 1.05, 0.016, Math.sin(a) * 1.05, 0, -a, 0);
      scaleMat(bm, 0.5, 0.01, 0.06);
      B.push(MESHES.box, bm, A[0] * 0.5, A[1] * 0.5, A[2] * 0.5, A[0] * 0.2, A[1] * 0.2, A[2] * 0.2, 1);
    }
  }

  /* --- rim ------------------------------------------------------------- */
  const rimSeg = 32;
  for (let i = 0; i < rimSeg; i++) {
    const a = (i / rimSeg) * Math.PI * 2;
    const x = Math.cos(a) * (STAGE.radius + 0.12);
    const z = Math.sin(a) * (STAGE.radius + 0.12);
    const w = (Math.PI * 2 * STAGE.radius) / rimSeg + 0.04;
    const bm = M4.create();
    M4.trs(bm, x, 0.13, z, 0, -a, 0);
    scaleMat(bm, 0.16, 0.26, w);
    B.push(MESHES.box, bm, D.rim[0], D.rim[1], D.rim[2], 0, 0, 0, 1);
    const gm = M4.create();
    M4.trs(gm, x * 1.004, 0.21, z * 1.004, 0, -a, 0);
    scaleMat(gm, 0.18, 0.03, w * 0.86);
    const pulse = i % 4 === 0 ? 1 : 0.45;
    B.push(MESHES.box, gm, A[0], A[1], A[2], A[0] * 1.3 * pulse, A[1] * 1.3 * pulse, A[2] * 1.3 * pulse, 1);
  }

  /* --- underside ------------------------------------------------------- */
  for (let i = 0; i < 4; i++) {
    const r = STAGE.radius * (1 - i * 0.2);
    const cm2 = M4.create();
    M4.trs(cm2, 0, -0.3 - i * 0.75, 0, 0, 0, 0);
    cm2[0] = r; cm2[10] = r; cm2[5] = 0.7;
    B.push(MESHES.cyl, cm2, metal2[0], metal2[1], metal2[2], 0, 0, 0, 1);
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.4;
    const r = STAGE.radius * rand(0.5, 0.85);
    const sm = M4.create();
    const sc2 = rand(1.4, 3.2);
    M4.trs(sm, Math.cos(a) * r, -rand(1.6, 3.2), Math.sin(a) * r, rand(-0.3, 0.3), rand(0, 6), rand(-0.3, 0.3));
    scaleMat(sm, sc2 * 0.7, sc2, sc2 * 0.7);
    B.push(ice ? MESHES.spire : MESHES.rock, sm, metal[0], metal[1], metal[2], 0, 0, 0, 1);
  }

  /* --- pillars & gates -------------------------------------------------- */
  const pillarPositions = [
    [-6.4, -5.4], [6.4, -5.4],
    [-8.6, -11.5], [8.6, -11.5],
  ];
  for (let p = 0; p < pillarPositions.length; p++) {
    const [px, pz] = pillarPositions[p];
    const h = p < 2 ? 5.4 : 7.2;
    const near = p < 2;
    addBoxAt(B, px, h * 0.5, pz, 0.55, h, 0.55, near ? metal : metal2);
    for (let b = 0; b < 3; b++) {
      const by = h * (0.28 + b * 0.24);
      const em = near ? 1.15 : 0.8;
      addBoxAt(B, px, by, pz, 0.6, 0.055, 0.6, A, [A[0] * em, A[1] * em, A[2] * em]);
    }
    addBoxAt(B, px, h + 0.14, pz, 0.85, 0.22, 0.85, metal2, [A[0] * 0.4, A[1] * 0.4, A[2] * 0.4]);
    if (near) {
      addBoxAt(B, 0, h - 0.35, pz, Math.abs(px) * 2 + 0.6, 0.3, 0.3, metal2);
      addBoxAt(B, 0, h - 0.55, pz, Math.abs(px) * 2 - 0.6, 0.06, 0.1, A, [A[0] * 1.2, A[1] * 1.2, A[2] * 1.2]);
    }
  }

  /* --- hanging lanterns (every stage gets its own mood) ----------------- */
  for (let i = 0; i < 3; i++) {
    const x = -3.6 + i * 3.6;
    const len = 1.5 + (i % 2) * 0.5;
    addBoxAt(B, x, 5.4 - len * 0.5, -5.4, 0.03, len, 0.03, metal2);
    const lc = dojo ? [0.95, 0.4, 0.18] : [0.9, 0.62, 0.28];
    addBoxAt(B, x, 5.4 - len, -5.4, dojo ? 0.38 : 0.3, dojo ? 0.44 : 0.34, dojo ? 0.38 : 0.3, lc, [1.3, 0.55, 0.24], 1);
  }

  /* --- backdrop --------------------------------------------------------- */
  if (dojo) {
    buildDojo(B, A, metal, metal2);
  } else if (ice) {
    buildIce(B, A, metal, metal2);
  } else if (bamboo) {
    buildBamboo(B, A, metal, metal2);
  } else if (lava) {
    buildCaldera(B, A, metal, metal2);
  } else {
    buildCity(B, A, metal2);
  }

  // horizon panel so the sky never feels empty
  const bw = M4.create();
  M4.trs(bw, 0, 6, -38, 0, 0, 0);
  bw[0] = 130; bw[5] = 46;
  B.push(MESHES.plane, bw, D.sky[0] + 0.01, D.sky[1] + 0.015, D.sky[2] + 0.03, 0, 0, 0, 1);

  GL.uploadStage();
}

/* Tokyo-ish skyline, the original arena backdrop. */
function buildCity(B, A, metal2) {
  for (let i = 0; i < 34; i++) {
    const a = rand(-2.6, -0.5);
    const dist = rand(19, 34);
    const x = Math.cos(a) * dist;
    const z = Math.sin(a) * dist - 6;
    const h = rand(3, 15) * (dist / 22);
    const w = rand(1.2, 3.4);
    addBoxAt(B, x, h * 0.5 - 2, z, w, h, w, [0.026, 0.03, 0.05]);
    const rows = Math.floor(h / 1.5);
    for (let r = 0; r < rows; r++) {
      if (Math.random() > 0.45) continue;
      const yy = r * 1.5 + 0.7 - 2;
      const on = Math.random() < 0.5;
      const cc = on ? [0.35, 0.75, 0.95] : [0.95, 0.45, 0.7];
      addBoxAt(B, x, yy, z + w * 0.5 + 0.02, w * 0.62, 0.12, 0.04, cc, [cc[0] * 0.75, cc[1] * 0.75, cc[2] * 0.75]);
    }
  }
  const moonM = M4.create();
  M4.trs(moonM, -7.5, 9.5, -32, Math.PI / 2, 0, 0);
  moonM[0] = 3.1; moonM[10] = 3.1;
  B.push(MESHES.disc, moonM, 0.82, 0.87, 0.98, 0.62, 0.66, 0.82, 1);
  const haloM = M4.create();
  M4.trs(haloM, -7.5, 9.5, -32.4, Math.PI / 2, 0, 0);
  haloM[0] = 6.2; haloM[10] = 6.2;
  B.push(MESHES.disc, haloM, 0.3, 0.48, 0.8, 0.16, 0.26, 0.55, 1);

  const signs = [
    [-11, 4.2, -17, 2.6, 1.0, [0.1, 0.9, 0.95]],
    [12, 6.4, -21, 3.2, 1.2, [0.95, 0.22, 0.55]],
    [2, 8.8, -27, 4.4, 1.4, [0.2, 0.55, 1.0]],
  ];
  for (const [sx, sy, sz, sw, sh, col] of signs) {
    const sm = M4.create();
    M4.trs(sm, sx, sy, sz, 0, sx < 0 ? 0.5 : -0.5, 0);
    scaleMat(sm, sw, sh, 1);
    B.push(MESHES.plane, sm, col[0] * 0.22, col[1] * 0.22, col[2] * 0.22, col[0] * 0.5, col[1] * 0.5, col[2] * 0.5, 1);
    const fr = M4.create();
    M4.trs(fr, sx, sy, sz - 0.05, 0, sx < 0 ? 0.5 : -0.5, 0);
    scaleMat(fr, sw * 1.1, sh * 1.12, 1);
    B.push(MESHES.plane, fr, 0.02, 0.025, 0.04, 0.02, 0.03, 0.06, 1);
  }
  void metal2;
}

/* Wooden hall, paper windows, pitched roof, lantern reflections. */
function buildDojo(B, A, metal, metal2) {
  const wood = [0.135, 0.098, 0.078];
  const wood2 = [0.075, 0.052, 0.042];
  const dark = [0.028, 0.02, 0.019];
  void metal; void metal2;

  // main hall, front face at z = -12.5
  addBoxAt(B, -2, 3.7, -15.6, 31, 7.4, 6.2, wood2);
  addBoxAt(B, -2, 0.2, -15.4, 31, 1.2, 6.4, [0.05, 0.036, 0.03]);

  // paper windows, two rows, warm glow (the heart of the reference image)
  for (let i = 0; i < 8; i++) {
    const wx = -13.6 + i * 3.3;
    addBoxAt(B, wx, 3.1, -12.44, 2.3, 2.5, 0.06, [0.85, 0.46, 0.24], [0.95, 0.38, 0.16], 1);
    addBoxAt(B, wx, 4.55, -12.4, 2.3, 0.09, 0.1, dark);
    addBoxAt(B, wx, 3.1, -12.4, 0.09, 2.5, 0.1, dark);
    addBoxAt(B, wx, 5.95, -12.42, 2.0, 1.35, 0.06, [0.7, 0.38, 0.2], [0.6, 0.24, 0.1], 1);
    addBoxAt(B, wx - 1.68, 3.1, -12.36, 0.22, 7.0, 0.28, dark);
  }
  addBoxAt(B, -2, 0.95, -12.3, 31, 0.5, 0.6, wood);

  // pitched roof: two slabs + ridge + eave beam
  const roofL = M4.create();
  M4.trs(roofL, -9.4, 9.0, -15.0, 0, 0, 0.2);
  scaleMat(roofL, 15.5, 0.55, 9.0);
  B.push(MESHES.box, roofL, 0.045, 0.032, 0.028, 0, 0, 0, 1);
  const roofR = M4.create();
  M4.trs(roofR, 5.4, 9.0, -15.0, 0, 0, -0.2);
  scaleMat(roofR, 15.5, 0.55, 9.0);
  B.push(MESHES.box, roofR, 0.045, 0.032, 0.028, 0, 0, 0, 1);
  addBoxAt(B, -2, 10.15, -15.0, 1.0, 0.7, 9.2, [0.06, 0.042, 0.034]);
  addBoxAt(B, 0, 7.62, -12.2, 32.4, 0.45, 1.0, [0.09, 0.064, 0.05]);

  // railing across the veranda
  for (let i = 0; i < 10; i++) {
    addBoxAt(B, -14.4 + i * 3.2, 1.15, -9.6, 0.18, 2.3, 0.18, wood2);
  }
  addBoxAt(B, -2, 2.35, -9.6, 29.6, 0.2, 0.24, wood);

  // deck, slightly below the ring
  addBoxAt(B, 0, -1.15, -11.0, 34, 0.5, 12, [0.06, 0.043, 0.036]);

  // trees crowding the hall
  for (let i = 0; i < 5; i++) {
    const m = M4.create();
    const sx = i < 3 ? -17 - i * 2.4 : 18 + (i - 3) * 2.6;
    M4.trs(m, sx, 5.5 + i * 0.7, -19 - i * 1.5, 0, i, 0);
    scaleMat(m, 2.4 + i * 0.3, 7 + i, 2.4);
    B.push(MESHES.rock, m, 0.03, 0.035, 0.03, 0, 0, 0, 1);
  }

  // lanterns strung along the eave, with a warm pool of light under each
  for (let i = 0; i < 6; i++) {
    const x = -12 + i * 4.8;
    const y = 6.7 + Math.sin(i * 1.7) * 0.3;
    addBoxAt(B, x, y + 0.75, -10.9, 0.03, 1.5, 0.03, dark);
    addBoxAt(B, x, y, -10.9, 0.52, 0.66, 0.52, [0.98, 0.42, 0.16], [1.5, 0.6, 0.22], 1);
    addBoxAt(B, x, y + 0.36, -10.9, 0.6, 0.08, 0.6, dark);
    addBoxAt(B, x, y - 0.36, -10.9, 0.6, 0.08, 0.6, dark);
  }

  // moon through the haze
  const moonM = M4.create();
  M4.trs(moonM, 14, 11.5, -32, Math.PI / 2, 0, 0);
  moonM[0] = 3.8; moonM[10] = 3.8;
  B.push(MESHES.disc, moonM, 0.95, 0.74, 0.6, 0.5, 0.3, 0.24, 1);
  const haloM = M4.create();
  M4.trs(haloM, 14, 11.5, -32.4, Math.PI / 2, 0, 0);
  haloM[0] = 7.4; haloM[10] = 7.4;
  B.push(MESHES.disc, haloM, 0.6, 0.35, 0.3, 0.16, 0.08, 0.06, 1);
  void A;
}

/* Frozen spires, broken arches, cold moon. */
function buildIce(B, A, metal, metal2) {
  for (let i = 0; i < 16; i++) {
    const a = rand(-2.7, -0.4);
    const dist = rand(14, 30);
    const x = Math.cos(a) * dist;
    const z = Math.sin(a) * dist - 4;
    const h = rand(4, 16);
    const m = M4.create();
    M4.trs(m, x, h * 0.35 - 2, z, rand(-0.12, 0.12), rand(0, 6), rand(-0.12, 0.12));
    scaleMat(m, rand(0.7, 1.6), h * 0.5, rand(0.7, 1.6));
    B.push(MESHES.spire, m, metal[0], metal[1], metal[2], A[0] * 0.05, A[1] * 0.08, A[2] * 0.12, 1);
  }
  // broken arches framing the fight
  for (let s = -1; s <= 1; s += 2) {
    addBoxAt(B, s * 9.4, 2.2, -8, 0.7, 4.4, 0.7, metal2);
    addBoxAt(B, s * 9.4, 4.5, -8.4, 0.8, 0.8, 0.8, metal);
    addBoxAt(B, s * 7.3, 5.2, -8.2, 4.6, 0.6, 0.6, metal2, [A[0] * 0.1, A[1] * 0.14, A[2] * 0.2]);
    addBoxAt(B, s * 7.3, 5.2, -8.2, 3.4, 0.12, 0.68, A, [A[0] * 0.5, A[1] * 0.75, A[2] * 0.95]);
  }
  // snow drifts on the ring
  for (let i = 0; i < 10; i++) {
    const a = rand(0, 6.28);
    const r = rand(7.4, 8.2);
    const m = M4.create();
    M4.trs(m, Math.cos(a) * r, 0.12, Math.sin(a) * r, 0, a, 0);
    scaleMat(m, rand(0.5, 1.1), rand(0.1, 0.24), rand(0.5, 1.1));
    B.push(MESHES.rock, m, 0.14, 0.18, 0.24, 0.03, 0.05, 0.08, 1);
  }
  const moonM = M4.create();
  M4.trs(moonM, -8, 11, -33, Math.PI / 2, 0, 0);
  moonM[0] = 4.0; moonM[10] = 4.0;
  B.push(MESHES.disc, moonM, 0.9, 0.95, 1.0, 0.5, 0.62, 0.85, 1);
  const haloM = M4.create();
  M4.trs(haloM, -8, 11, -33.4, Math.PI / 2, 0, 0);
  haloM[0] = 8.0; haloM[10] = 8.0;
  B.push(MESHES.disc, haloM, 0.35, 0.55, 0.9, 0.14, 0.24, 0.5, 1);
}

/* Bamboo grove: layered stalks, a shrine gate and drifting leaves. */
function buildBamboo(B, A, metal, metal2) {
  const stalk = [0.052, 0.115, 0.07];
  const stalk2 = [0.035, 0.08, 0.05];
  for (let i = 0; i < 54; i++) {
    const far = i > 34;
    const x = rand(-26, 26);
    const z = far ? rand(-30, -18) : rand(-17, -8);
    const h = rand(9, far ? 22 : 16);
    const w = rand(0.18, far ? 0.3 : 0.42);
    addBoxAt(B, x, h * 0.5 - 2, z, w, h, w, far ? stalk2 : stalk);
    for (let k = 1; k < 5; k++) {
      addBoxAt(B, x, -2 + h * (k / 5), z, w * 1.35, 0.08, w * 1.35, [0.08, 0.16, 0.1]);
    }
    // leaf clusters
    for (let k = 0; k < 3; k++) {
      const lm = M4.create();
      M4.trs(lm, x + rand(-0.9, 0.9), h - 2 + rand(-1.6, 1.2), z + rand(-0.5, 0.5), rand(-0.5, 0.5), rand(0, 6), rand(-0.7, 0.7));
      scaleMat(lm, rand(0.7, 1.6), rand(0.05, 0.1), rand(0.22, 0.4));
      B.push(MESHES.box, lm, 0.055, 0.13, 0.075, A[0] * 0.02, A[1] * 0.03, A[2] * 0.02, 1);
    }
  }

  // shrine gate above the ring
  const wood = [0.12, 0.07, 0.055];
  for (let s = -1; s <= 1; s += 2) {
    addBoxAt(B, s * 4.6, 4.2, -11.5, 0.55, 8.4, 0.55, wood);
  }
  addBoxAt(B, 0, 8.6, -11.5, 11.8, 0.5, 0.7, wood);
  addBoxAt(B, 0, 7.7, -11.5, 10.2, 0.3, 0.55, [0.16, 0.09, 0.07]);
  addBoxAt(B, 0, 8.85, -11.5, 9.2, 0.12, 0.66, A, [A[0] * 0.5, A[1] * 0.5, A[2] * 0.5]);

  // hall behind the gate, dimly lit
  addBoxAt(B, 0, 2.4, -20, 24, 5.2, 6, metal2);
  for (let i = 0; i < 5; i++) {
    addBoxAt(B, -8 + i * 4, 2.6, -16.9, 2.0, 2.2, 0.06, [0.5, 0.42, 0.3], [0.55, 0.4, 0.24], 1);
  }
  addBoxAt(B, 0, -1.6, -14, 40, 0.4, 22, [0.025, 0.04, 0.032]);

  const moonM = M4.create();
  M4.trs(moonM, 10, 12.5, -33, Math.PI / 2, 0, 0);
  moonM[0] = 4.6; moonM[10] = 4.6;
  B.push(MESHES.disc, moonM, 0.82, 0.95, 0.82, 0.4, 0.6, 0.42, 1);
  const haloM = M4.create();
  M4.trs(haloM, 10, 12.5, -33.4, Math.PI / 2, 0, 0);
  haloM[0] = 9.0; haloM[10] = 9.0;
  B.push(MESHES.disc, haloM, 0.35, 0.6, 0.4, 0.08, 0.18, 0.1, 1);
}

/* Volcanic caldera: lava lake, jagged spires, glowing vents. */
function buildCaldera(B, A, metal, metal2) {
  // lava lake far below the ring
  const lake = M4.create();
  M4.trs(lake, 0, -4.2, -6, 0, 0, 0);
  lake[0] = 46; lake[10] = 46;
  B.push(MESHES.disc, lake, 0.9, 0.28, 0.06, 1.35, 0.38, 0.07, 1);

  // ring of jagged rock
  for (let i = 0; i < 22; i++) {
    const a = rand(0, Math.PI * 2);
    const r = rand(13, 27);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r - 4;
    const h = rand(3, 12);
    const m = M4.create();
    M4.trs(m, x, h * 0.4 - 3.4, z, rand(-0.16, 0.16), rand(0, 6), rand(-0.16, 0.16));
    scaleMat(m, rand(1.2, 3.4), h * 0.55, rand(1.2, 3.4));
    B.push(MESHES.spire, m, 0.045, 0.03, 0.03, 0, 0, 0, 1);
  }

  // volcano cone on the horizon
  const cone = M4.create();
  M4.trs(cone, -4, 4.5, -32, 0, 0.4, 0);
  scaleMat(cone, 20, 17, 20);
  B.push(MESHES.spire, cone, 0.05, 0.028, 0.026, 0.12, 0.03, 0.01, 1);
  const glow = M4.create();
  M4.trs(glow, -4, 12.6, -32, Math.PI / 2, 0, 0);
  glow[0] = 3.2; glow[10] = 3.2;
  B.push(MESHES.disc, glow, 1.0, 0.45, 0.1, 1.6, 0.5, 0.1, 1);

  // glowing vents in the rock
  for (let i = 0; i < 10; i++) {
    const a = rand(-2.8, -0.4);
    const r = rand(10, 20);
    addBoxAt(B, Math.cos(a) * r, rand(-2.6, -0.6), Math.sin(a) * r - 4, rand(0.6, 1.6), 0.14, rand(0.4, 1.2), [1.0, 0.4, 0.1], [1.5, 0.5, 0.12], 1);
  }

  // embers drifting over the arena
  for (let i = 0; i < 26; i++) {
    addBoxAt(B, rand(-16, 16), rand(1.5, 9), rand(-18, -4), 0.07, 0.07, 0.07, [1, 0.5, 0.18], [1.8, 0.7, 0.2], 1);
  }
  void A; void metal; void metal2;
}

/* Debris, light shafts and stage-specific ambience: rebuilt every frame. */
const STAGE_DYNAMIC = {
  rocks: [],
  beams: [],
  init() {
    this.rocks.length = 0;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + rand(-0.2, 0.2);
      const r = rand(9.4, 11.5);
      this.rocks.push({
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        y: rand(-1.4, 3.2),
        s: rand(0.28, 0.85),
        ph: rand(0, 6.28),
        sp: rand(0.15, 0.4),
        rot: rand(0, 6.28),
      });
    }
    this.beams.length = 0;
    for (let i = 0; i < 3; i++) {
      this.beams.push({ x: -6 + i * 6 + rand(-1, 1), z: rand(-4, -9) - 6, w: rand(0.5, 1.3), ph: rand(0, 6.28) });
    }
  },
  draw(t) {
    const D = STAGE.def;
    const A = D.accent;
    const m = M4.create();
    const dojo = D.prop === "dojo";
    for (const r of this.rocks) {
      const bob = Math.sin(t * r.sp + r.ph) * 0.35;
      const rot = r.rot + t * r.sp * 0.6;
      M4.trs(m, r.x, r.y + bob, r.z, rot * 0.4, rot, rot * 0.2);
      scaleMat(m, r.s, r.s, r.s);
      GL.chars.push(MESHES.rock, m, D.metal[0], D.metal[1], D.metal[2], A[0] * 0.06, A[1] * 0.06, A[2] * 0.08, 1);
    }
    // volumetric-ish light shafts
    for (const b of this.beams) {
      const flick = (dojo ? 0.1 : 0.07) + 0.035 * Math.sin(t * 1.3 + b.ph);
      const bm = M4.create();
      M4.trs(bm, b.x, 7.5, b.z, 0.12, 0, 0.05);
      scaleMat(bm, b.w, 15, b.w * 0.5);
      GL.glow.push(MESHES.cyl, bm, A[0], A[1], A[2], A[0] * flick, A[1] * flick, A[2] * flick, flick);
    }
  },
};
