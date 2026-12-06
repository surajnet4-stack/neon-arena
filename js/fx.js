/* NEON ARENA — particles, impact effects, aura and super-move FX. */
"use strict";

const FX = {
  rings: [],
  beams: [],
  bolts: [],
  embers: 0,

  reset() {
    this.rings.length = 0;
    this.beams.length = 0;
    this.bolts.length = 0;
    GL.particles.reset();
  },

  /* ------------------------------ helpers ------------------------------ */
  spark(x, y, z, col, n, speed, life, size, grav) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const b = Math.random() * Math.PI - Math.PI * 0.5;
      const sp = speed * (0.35 + Math.random() * 0.9);
      GL.particles.spawn({
        x: x + rand(-0.06, 0.06),
        y: y + rand(-0.06, 0.06),
        z: z + rand(-0.12, 0.12),
        vx: Math.cos(a) * Math.cos(b) * sp,
        vy: Math.sin(b) * sp + speed * 0.18,
        vz: Math.sin(a) * Math.cos(b) * sp * 0.5,
        life: life * (0.5 + Math.random() * 0.9),
        size: size * (0.6 + Math.random() * 0.9),
        size2: size * 0.15,
        r: col[0], g: col[1], b: col[2],
        drag: 0.9,
        grav: grav === undefined ? 0.5 : grav,
        floor: true,
        fadeIn: true,
      });
    }
  },

  ring(x, y, z, r0, r1, life, col, thick, boost) {
    this.rings.push({ x, y, z, r0, r1, life, age: 0, col, thick: thick || 0.14, boost: boost || 1 });
  },

  /* ------------------------------- events ------------------------------- */
  hit(a, v, m) {
    const col = hexRGB(a.char.accent);
    const white = [1, 0.98, 0.92];
    const y = v.y + (m.low ? 0.5 : 1.16);
    const x = v.x + a.face * 0.1;
    const p = m.power;
    this.spark(x, y, 0, white, Math.round(10 + p * 12), 0.22 * p, 0.5, 0.075);
    this.spark(x, y, 0, col, Math.round(8 + p * 14), 0.16 * p, 0.65, 0.11, 0.18);
    this.ring(x, y, 0, 0.12, 0.85 * p, 0.3, white, 0.16, 1.5);
    this.ring(x, y, 0, 0.05, 1.5 * p, 0.42, col, 0.1, 1.2);
    if (p > 0.9) {
      this.spark(x, y, 0, col, 18, 0.3, 0.9, 0.14, 0.1);
      GL.particles.spawn({
        x, y, z: 0, vx: 0, vy: 0, vz: 0, life: 0.12, size: 1.2 * p, size2: 1.8 * p,
        r: 1, g: 1, b: 1, drag: 1, grav: 0, fadeIn: false,
      });
    }
  },

  blockSpark(v, m, dir) {
    const col = [0.55, 0.85, 1.0];
    const x = v.x + dir * 0.25;
    const y = v.y + 1.1;
    this.spark(x, y, 0, col, 8, 0.16, 0.35, 0.06, 0.4);
    this.ring(x, y, 0, 0.1, 0.42, 0.2, col, 0.09, 1.1);
    if (typeof GAME !== "undefined") GAME.blockFx();
  },

  whoosh(f, m) {
    if (m.low) return;
    const x = f.x + f.face * 0.7;
    const y = f.y + 1.2;
    const col = scaleRGB(hexRGB(f.char.accent), 0.6);
    for (let i = 0; i < 4; i++) {
      GL.particles.spawn({
        x: x + rand(-0.2, 0.2), y: y + rand(-0.25, 0.25), z: rand(-0.1, 0.1),
        vx: f.face * rand(0.04, 0.12), vy: rand(-0.01, 0.03), vz: 0,
        life: 0.22, size: 0.12, size2: 0.02, r: col[0], g: col[1], b: col[2],
        drag: 0.85, grav: 0, fadeIn: true,
      });
    }
  },

  jumpPuff(f) {
    const col = [0.35, 0.45, 0.6];
    this.spark(f.x, 0.1, 0, col, 6, 0.09, 0.4, 0.09, 0.3);
  },

  landPuff(f, impact) {
    const col = [0.4, 0.5, 0.65];
    this.spark(f.x, 0.06, 0, col, Math.round(5 + impact * 40), 0.12, 0.45, 0.1, 0.35);
    this.ring(f.x, 0.05, 0, 0.15, 0.7, 0.28, col, 0.1, 0.6);
  },

  dustBurst(f) {
    const col = [0.42, 0.48, 0.62];
    this.spark(f.x, 0.1, 0, col, 12, 0.13, 0.55, 0.12, 0.2);
  },

  /* ----------------------------- mobility -------------------------------- */
  dashPuff(f, back) {
    const col = back ? [0.5, 0.62, 0.8] : scaleRGB(hexRGB(f.char.accent), 0.75);
    const x = f.x - f.face * (back ? -0.15 : 0.2);
    for (let i = 0; i < 5; i++) {
      GL.particles.spawn({
        x: x + rand(-0.1, 0.1), y: rand(0.05, 0.4), z: rand(-0.2, 0.2),
        vx: -f.face * rand(0.01, 0.05), vy: rand(0.005, 0.03), vz: rand(-0.01, 0.01),
        life: 0.28, size: rand(0.05, 0.12), size2: 0.01,
        r: col[0], g: col[1], b: col[2], drag: 0.9, grav: 0, fadeIn: true, alpha: 0.55,
      });
    }
  },

  wallSlam(v) {
    const col = hexRGB(v.char.accent);
    const x = Math.sign(v.x) * 7.1;
    this.ring(x, 1.0, 0, 0.2, 1.6, 0.4, [1, 1, 1], 0.14, 1.6);
    this.spark(x, 1.0, 0, col, 16, 0.3, 0.6, 0.1, 0.3);
    this.spark(x, 1.0, 0, [1, 1, 1], 8, 0.22, 0.35, 0.06, 0.2);
  },

  /* ------------------------------ specials ------------------------------- */
  specialCharge(f) {
    const col = hexRGB(f.char.accent);
    this.ring(f.x, f.y + 1.05, 0, 0.2, 1.5, 0.34, col, 0.1, 1.3);
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      GL.particles.spawn({
        x: f.x + Math.cos(a) * 1.1, y: f.y + 1.05 + Math.sin(a) * 0.5, z: Math.sin(a) * 0.4,
        vx: -Math.cos(a) * 0.9, vy: -Math.sin(a) * 0.5, vz: 0,
        life: 0.3, size: 0.1, size2: 0.02,
        r: col[0], g: col[1], b: col[2], drag: 1, grav: 0, fadeIn: true,
      });
    }
    if (typeof AUDIO !== "undefined") AUDIO.play("specialCharge");
  },

  muzzle(f, colHex) {
    const col = hexRGB(colHex);
    const x = f.x + f.face * 0.6;
    this.ring(x, f.y + 1.1, 0, 0.1, 0.8, 0.22, [1, 1, 1], 0.12, 1.4);
    this.ring(x, f.y + 1.1, 0, 0.05, 1.2, 0.3, col, 0.08, 1.1);
    this.spark(x, f.y + 1.1, 0, col, 10, 0.2, 0.3, 0.07, 0.05);
  },

  specialHit(s, v) {
    const col = hexRGB(s.col);
    this.ring(v.x, v.y + 1.05, 0, 0.2, 2.6, 0.5, [1, 1, 1], 0.18, 2.2);
    this.ring(v.x, v.y + 1.05, 0, 0.1, 1.8, 0.4, col, 0.14, 1.6);
    this.spark(v.x, v.y + 1.05, 0, col, 26, 0.3, 0.7, 0.11, 0.2);
    this.spark(v.x, v.y + 1.05, 0, [1, 1, 1], 10, 0.2, 0.4, 0.06, 0.05);
    if (typeof AUDIO !== "undefined") AUDIO.play("specialHit");
  },

  /* ------------------------------- super -------------------------------- */
  superStart(f) {
    const col = hexRGB(f.char.accent);
    const white = [1, 1, 1];
    this.ring(f.x, f.y + 0.1, 0, 0.4, 2.4, 0.5, col, 0.12, 1.4);
    this.ring(f.x, f.y + 0.1, 0, 0.2, 1.4, 0.35, white, 0.08, 1.2);
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = rand(1.0, 2.2);
      GL.particles.spawn({
        x: f.x + Math.cos(a) * r,
        y: rand(0.2, 2.4),
        z: Math.sin(a) * r * 0.5,
        vx: -Math.cos(a) * r * 0.9,
        vy: rand(-0.02, 0.06),
        vz: -Math.sin(a) * r * 0.5,
        life: 0.5, size: 0.16, size2: 0.03,
        r: col[0], g: col[1], b: col[2], drag: 1, grav: 0, fadeIn: true,
      });
    }
    if (typeof AUDIO !== "undefined") AUDIO.play("supercharge");
  },

  superTick(f, frame) {
    const col = hexRGB(f.char.accent);
    const style = f.char.superStyle;
    if (frame < 24) {
      // energy spiralling into the fists
      const t = frame / 24;
      const ang = frame * 0.55;
      for (let i = 0; i < 2; i++) {
        const a = ang + i * Math.PI;
        const r = 1.5 * (1 - t) + 0.2;
        GL.particles.spawn({
          x: f.x + Math.cos(a) * r,
          y: f.y + 0.6 + Math.sin(a * 1.3) * 0.7 + t * 0.4,
          z: Math.sin(a) * r * 0.6,
          vx: -Math.cos(a) * 0.05, vy: 0.01, vz: -Math.sin(a) * 0.03,
          life: 0.3, size: 0.13, size2: 0.02,
          r: col[0] * 1.2, g: col[1] * 1.2, b: col[2] * 1.2, drag: 1, grav: 0, fadeIn: true,
        });
      }
      if (frame % 7 === 0) this.ring(f.x, f.y + 0.08, 0, 0.5, 1.6 + t, 0.4, col, 0.07, 1.2);
    } else if (frame < 46) {
      // dash streaks
      const bx = f.x + f.face * 0.7;
      for (let i = 0; i < 3; i++) {
        this.spark(bx, f.y + rand(0.7, 1.6), 0, col, 1, 0.1, 0.35, 0.16, 0);
      }
      if (frame % 4 === 0 && style === "bolt") this.bolt(f.x + f.face * 0.4, f.y + 1.2, col);
      if (frame === 24) {
        this.ring(f.x + f.face * 0.8, f.y + 1.1, 0, 0.2, 2.6, 0.5, [1, 1, 1], 0.2, 2.0);
      }
    }
    void style;
  },

  bolt(x, y, col) {
    // jagged lightning: a chain of glowing boxes between points
    const pts = [];
    let px = x, py = y + rand(0.6, 2.0), pz = rand(-0.5, 0.5);
    const steps = 5;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      pts.push([lerp(px, x + rand(-0.5, 0.5), t), lerp(py, y + rand(-0.4, 0.6), t), pz + rand(-0.2, 0.2)]);
    }
    this.bolts.push({ pts, life: 0.16, age: 0, col });
  },

  koBurst(v) {
    const col = hexRGB(v.char.accent);
    const white = [1, 1, 1];
    this.ring(v.x, v.y + 1.1, 0, 0.3, 4.2, 0.8, white, 0.22, 2.4);
    this.ring(v.x, v.y + 1.1, 0, 0.2, 3.0, 0.6, col, 0.16, 1.8);
    this.spark(v.x, v.y + 1.1, 0, col, 46, 0.34, 1.2, 0.14, 0.25);
    if (typeof AUDIO !== "undefined") AUDIO.play("ko");
  },

  superImpact(v, char) {
    const col = hexRGB(char.accent);
    this.ring(v.x, v.y + 1.1, 0, 0.3, 5.0, 0.9, [1, 1, 1], 0.3, 3.0);
    this.ring(v.x, v.y + 1.1, 0, 0.2, 3.4, 0.7, col, 0.2, 2.0);
    this.spark(v.x, v.y + 1.1, 0, col, 44, 0.38, 1.4, 0.16, 0.15);
    // pillar of light
    this.beams.push({ x: v.x, life: 0.9, age: 0, col, w: 1.5 });
  },

  /* ------------------------------- update ------------------------------- */
  update(dt) {
    GL.particles.update(dt);
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      if (r.age >= r.life) this.rings.splice(i, 1);
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.age += dt;
      if (b.age >= b.life) this.bolts.splice(i, 1);
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.age += dt;
      if (b.age >= b.life) this.beams.splice(i, 1);
    }
    // ambient floating embers around the arena
    this.embers -= dt;
    if (this.embers <= 0) {
      this.embers = 0.05;
      const a = Math.random() * Math.PI * 2;
      const r = rand(2, 9);
      const up = Math.random() < 0.5;
      GL.particles.spawn({
        x: Math.cos(a) * r, y: up ? rand(0, 0.4) : rand(0.5, 4), z: Math.sin(a) * r,
        vx: rand(-0.02, 0.02), vy: rand(0.03, 0.12), vz: rand(-0.02, 0.02),
        life: rand(1.6, 3.4), size: rand(0.02, 0.05), size2: 0.005,
        r: STAGE.accent[0] * 0.8, g: STAGE.accent[1] * 0.8, b: STAGE.accent[2] * 0.8,
        drag: 1, grav: -0.02, fadeIn: true, alpha: 0.7,
      });
    }
  },

  /* -------------------------------- draw -------------------------------- */
  draw(t) {
    this.drawShots(t);
    for (const r of this.rings) {
      const k = clamp(r.age / r.life, 0, 1);
      const e = easeOut(k);
      const rad = lerp(r.r0, r.r1, e);
      const a = (1 - k) * (1 - k) * r.boost;
      M4.trs(TMP_M, r.x, r.y, r.z, 0, 0, 0);
      TMP_M[0] = rad;
      TMP_M[5] = rad;
      TMP_M[10] = rad;
      const th = clamp(r.thick * (1 - k * 0.4), 0.01, 0.5);
      GL.glow.push(MESHES.ring, TMP_M, r.col[0], r.col[1], r.col[2], r.col[0] * a * 1.6, r.col[1] * a * 1.6, r.col[2] * a * 1.6, a);
      void th;
    }
    for (const b of this.beams) {
      const k = clamp(b.age / b.life, 0, 1);
      const a = Math.sin(k * Math.PI) * 0.85;
      M4.trs(TMP_M, b.x, 4.2, 0, 0, 0, 0);
      TMP_M[0] = b.w * (0.6 + k * 0.8);
      TMP_M[5] = 12;
      TMP_M[10] = b.w * (0.6 + k * 0.8);
      GL.glow.push(MESHES.cyl, TMP_M, b.col[0], b.col[1], b.col[2], b.col[0] * a * 0.9, b.col[1] * a * 0.9, b.col[2] * a * 0.9, a * 0.35);
    }
    for (const b of this.bolts) {
      const k = clamp(b.age / b.life, 0, 1);
      const a = (1 - k) * 1.0;
      for (let i = 0; i < b.pts.length - 1; i++) {
        const p = b.pts[i], q = b.pts[i + 1];
        boxBetween(GL.glow, p[0], p[1], p[2], q[0], q[1], q[2], 0.055, 2, b.col, [b.col[0] * a * 2.4, b.col[1] * a * 2.4, b.col[2] * a * 2.4], a);
      }
    }
    void t;
  },

  /* Signature projectiles: bright core + stretched additive shell + trail. */
  drawShots(t) {
    if (typeof FIGHT === "undefined" || !FIGHT.shots) return;
    for (const s of FIGHT.shots) {
      const col = hexRGB(s.col);
      const pulse = 1 + Math.sin(t * 26 + s.t) * 0.12;
      const spin = s.t * 0.5;
      M4.trs(TMP_M, s.x, s.y, 0, 0, spin, 0);
      TMP_M[0] = 0.3 * pulse; TMP_M[5] = 0.3 * pulse; TMP_M[10] = 0.9 * pulse;
      GL.glow.push(MESHES.head, TMP_M, col[0], col[1], col[2], col[0] * 1.9, col[1] * 1.9, col[2] * 1.9, 0.95);
      M4.trs(TMP_M, s.x, s.y, 0, 0, 0, 0);
      TMP_M[0] = 0.12; TMP_M[5] = 0.12; TMP_M[10] = 0.5;
      GL.glow.push(MESHES.head, TMP_M, 1, 1, 1, 2.2, 2.2, 2.2, 0.9);
      if (s.t % 3 === 0) {
        GL.particles.spawn({
          x: s.x - s.dir * 0.25, y: s.y + rand(-0.1, 0.1), z: rand(-0.1, 0.1),
          vx: -s.dir * rand(0.02, 0.08), vy: rand(-0.02, 0.03), vz: 0,
          life: 0.24, size: 0.13, size2: 0.02,
          r: col[0], g: col[1], b: col[2], drag: 0.92, grav: 0, fadeIn: true,
        });
      }
      // light cast on the floor
      M4.trs(TMP_M, s.x, 0.03, 0, 0, 0, 0);
      TMP_M[0] = 0.8; TMP_M[5] = 0.8; TMP_M[10] = 0.8;
      GL.glow.push(MESHES.ring, TMP_M, col[0], col[1], col[2], col[0] * 0.3, col[1] * 0.3, col[2] * 0.3, 0.22);
    }
  },

  /* Glow attached to a fighter: fists, aura, super charge. */
  drawFighterGlow(f, t) {
    const col = hexRGB(f.char.accent);
    const v = f.v;
    const punch = f.state === "attack" ? 1 : 0;
    const pulse = 0.6 + Math.sin(t * 12) * 0.25;
    const up = f.meter >= 100;

    const fists = [v.fistL, v.fistR];
    for (let i = 0; i < 2; i++) {
      const p = fists[i];
      if (!p) continue;
      const on = up ? 1 : 0.35;
      const s = (0.1 + 0.05 * punch) * (up ? pulse : 1);
      M4.trs(TMP_M, p[0], p[1], p[2], 0, 0, 0);
      TMP_M[0] = s * 2.2; TMP_M[5] = s * 2.2; TMP_M[10] = s * 2.2;
      GL.glow.push(MESHES.head, TMP_M, col[0], col[1], col[2], col[0] * 1.1 * on, col[1] * 1.1 * on, col[2] * 1.1 * on, 0.5 * on);
    }

    if (up) {
      const ringY = f.y + 0.06;
      const s = 0.75 + Math.sin(t * 3.4) * 0.06;
      M4.trs(TMP_M, f.x, ringY, 0, 0, 0, 0);
      TMP_M[0] = s; TMP_M[5] = s; TMP_M[10] = s;
      GL.glow.push(MESHES.ring, TMP_M, col[0], col[1], col[2], col[0] * 0.75, col[1] * 0.75, col[2] * 0.75, 0.5);
      // rising aura particles
      if (Math.random() < 0.55) {
        GL.particles.spawn({
          x: f.x + rand(-0.32, 0.32), y: f.y + rand(0.1, 1.7), z: rand(-0.25, 0.25),
          vx: rand(-0.01, 0.01), vy: rand(0.06, 0.15), vz: 0,
          life: 0.5, size: rand(0.04, 0.09), size2: 0.005,
          r: col[0], g: col[1], b: col[2], drag: 1, grav: -0.05, fadeIn: true,
        });
      }
    }

    if (f.superT > 0 && f.state === "attack") {
      const s = 0.5 + Math.sin(t * 22) * 0.12;
      M4.trs(TMP_M, f.x, f.y + 1.0, 0, 0, 0, 0);
      TMP_M[0] = s; TMP_M[5] = s * 2.1; TMP_M[10] = s;
      GL.glow.push(MESHES.head, TMP_M, col[0], col[1], col[2], col[0] * 1.3, col[1] * 1.3, col[2] * 1.3, 0.28);
    }
  },
};

const TMP_M = M4.create();
