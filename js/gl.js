/* NEON ARENA — tiny WebGL2 renderer.
   Everything is CPU-batched into three buffers (stage, shadows, characters)
   plus an additive glow buffer, so the whole scene is ~5 draw calls before
   post-processing. No textures, no libraries. */
"use strict";

const M4 = {
  create() {
    return new Float32Array(16);
  },
  ident(o) {
    o[0] = 1; o[1] = 0; o[2] = 0; o[3] = 0;
    o[4] = 0; o[5] = 1; o[6] = 0; o[7] = 0;
    o[8] = 0; o[9] = 0; o[10] = 1; o[11] = 0;
    o[12] = 0; o[13] = 0; o[14] = 0; o[15] = 1;
    return o;
  },
  copy(o, a) {
    o.set(a);
    return o;
  },
  mul(o, a, b) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      o[c * 4] = a00 * b0 + a10 * b1 + a20 * b2 + a30 * b3;
      o[c * 4 + 1] = a01 * b0 + a11 * b1 + a21 * b2 + a31 * b3;
      o[c * 4 + 2] = a02 * b0 + a12 * b1 + a22 * b2 + a32 * b3;
      o[c * 4 + 3] = a03 * b0 + a13 * b1 + a23 * b2 + a33 * b3;
    }
    return o;
  },
  perspective(o, fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2);
    const nf = 1 / (near - far);
    o[0] = f / aspect; o[1] = 0; o[2] = 0; o[3] = 0;
    o[4] = 0; o[5] = f; o[6] = 0; o[7] = 0;
    o[8] = 0; o[9] = 0; o[10] = (far + near) * nf; o[11] = -1;
    o[12] = 0; o[13] = 0; o[14] = 2 * far * near * nf; o[15] = 0;
    return o;
  },
  lookAt(o, ex, ey, ez, cx, cy, cz, ux, uy, uz) {
    let zx = ex - cx, zy = ey - cy, zz = ez - cz;
    let l = Math.hypot(zx, zy, zz) || 1;
    zx /= l; zy /= l; zz /= l;
    let xx = uy * zz - uz * zy, xy = uz * zx - ux * zz, xz = ux * zy - uy * zx;
    l = Math.hypot(xx, xy, xz) || 1;
    xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0;
    o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0;
    o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * ex + xy * ey + xz * ez);
    o[13] = -(yx * ex + yy * ey + yz * ez);
    o[14] = -(zx * ex + zy * ey + zz * ez);
    o[15] = 1;
    return o;
  },
  /* translate * ry * rx * rz — the joint convention used by the rig. */
  trs(o, px, py, pz, rx, ry, rz) {
    const cx = Math.cos(rx), sx = Math.sin(rx);
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const cz = Math.cos(rz), sz = Math.sin(rz);
    o[0] = cy * cz + sy * sx * sz;
    o[1] = cx * sz;
    o[2] = -sy * cz + cy * sx * sz;
    o[3] = 0;
    o[4] = -cy * sz + sy * sx * cz;
    o[5] = cx * cz;
    o[6] = sy * sz + cy * sx * cz;
    o[7] = 0;
    o[8] = sy * cx;
    o[9] = -sx;
    o[10] = cy * cx;
    o[11] = 0;
    o[12] = px; o[13] = py; o[14] = pz; o[15] = 1;
    return o;
  },
};

const RAD = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rand = (a, b) => a + Math.random() * (b - a);
const smoothstep = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const easeIn = (t) => t * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

/* ------------------------------------------------------------------ meshes */
/* A mesh is a flat list of triangles with smooth normals, in local space. */

function meshFrom(verts) {
  const n = verts.length / 9;
  const p = new Float32Array(n * 3);
  const nr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    p[i * 3] = verts[i * 9];
    p[i * 3 + 1] = verts[i * 9 + 1];
    p[i * 3 + 2] = verts[i * 9 + 2];
    nr[i * 3] = verts[i * 9 + 3];
    nr[i * 3 + 1] = verts[i * 9 + 4];
    nr[i * 3 + 2] = verts[i * 9 + 5];
  }
  return { p, n: nr, c: n };
}

function lathe(profile, seg, capTop, capBottom) {
  // profile: [{y, r}] from top (-y end) to bottom. Normals are computed from
  // the profile tangent, giving a smooth, rounded low-poly look.
  const pts = profile.length;
  const nrm = [];
  for (let i = 0; i < pts; i++) {
    const a = profile[Math.max(0, i - 1)];
    const b = profile[Math.min(pts - 1, i + 1)];
    const dy = b.y - a.y;
    const dr = b.r - a.r;
    const l = Math.hypot(dy, dr) || 1;
    nrm.push([dr / l, -dy / l]);
  }
  const out = [];
  const push = (x, y, z, nx, ny, nz) => out.push(x, y, z, nx, ny, nz, 0, 0, 0);
  const ringP = (ri, j) => {
    const a = (j / seg) * Math.PI * 2;
    return [profile[ri].r * Math.cos(a), profile[ri].y, profile[ri].r * Math.sin(a), nrm[ri][1] * Math.cos(a), nrm[ri][0], nrm[ri][1] * Math.sin(a)];
  };
  for (let i = 0; i < pts - 1; i++) {
    for (let j = 0; j < seg; j++) {
      const a = ringP(i, j), b = ringP(i, j + 1), c = ringP(i + 1, j), d = ringP(i + 1, j + 1);
      push(a[0], a[1], a[2], a[3], a[4], a[5]);
      push(c[0], c[1], c[2], c[3], c[4], c[5]);
      push(b[0], b[1], b[2], b[3], b[4], b[5]);
      push(b[0], b[1], b[2], b[3], b[4], b[5]);
      push(c[0], c[1], c[2], c[3], c[4], c[5]);
      push(d[0], d[1], d[2], d[3], d[4], d[5]);
    }
  }
  if (capTop) {
    const ny = nrm[0][0] < 0 ? -1 : 1;
    for (let j = 0; j < seg; j++) {
      const a = ringP(0, j), b = ringP(0, j + 1);
      push(0, profile[0].y, 0, 0, ny, 0);
      push(b[0], b[1], b[2], 0, ny, 0);
      push(a[0], a[1], a[2], 0, ny, 0);
    }
  }
  if (capBottom) {
    const k = pts - 1;
    const ny = nrm[k][0] < 0 ? -1 : 1;
    for (let j = 0; j < seg; j++) {
      const a = ringP(k, j), b = ringP(k, j + 1);
      push(0, profile[k].y, 0, 0, ny, 0);
      push(a[0], a[1], a[2], 0, ny, 0);
      push(b[0], b[1], b[2], 0, ny, 0);
    }
  }
  return meshFrom(out);
}

/* Limb mesh hanging from the joint at y=0 down to y=-len. */
function makeLimb(r, len, seg) {
  const t = Math.min(r * 0.55, len * 0.45);
  return lathe(
    [
      { y: 0, r: r * 0.62 },
      { y: -t * 0.5, r: r },
      { y: -len + t * 0.5, r: r },
      { y: -len, r: r * 0.62 },
    ],
    seg || 7,
    true,
    true
  );
}

/* Torso-style mesh growing UP from y=0 by len (rounded top & bottom). */
function makeTorso(rTop, rBot, len, seg) {
  const t = 0.09;
  return lathe(
    [
      { y: len, r: rTop * 0.55 },
      { y: len - t, r: rTop },
      { y: t, r: rBot },
      { y: 0, r: rBot * 0.62 },
    ],
    seg || 8,
    true,
    true
  );
}

function makeSphere(r, seg, rings) {
  const prof = [];
  for (let i = 0; i <= rings; i++) {
    const a = (i / rings) * Math.PI;
    prof.push({ y: Math.cos(a) * r, r: Math.sin(a) * r });
  }
  prof[rings] = { y: -r, r: 0.0001 };
  return lathe(prof, seg, true, true);
}

function makeCylinder(r, h, seg) {
  return lathe([{ y: h / 2, r: r * 0.94 }, { y: -h / 2, r: r * 0.94 }], seg || 8, true, true);
}

/* Tapered box (used for armour plates, boots, walls). */
function makeBox(w, h, d, taper) {
  const t = taper === undefined ? 1 : taper;
  const hx = w / 2, hy = h / 2, hz = d / 2;
  const tx = hx * t, tz = hz * t;
  const out = [];
  // vertex layout is pos3 + nrm3 + pad3 (see meshFrom / Batch stride 9)
  const quad = (a, b, c, dd, n) => {
    const v = (p) => out.push(p[0], p[1], p[2], n[0], n[1], n[2], 0, 0, 0);
    v(a); v(b); v(c); v(c); v(b); v(dd);
  };
  // bottom (-y)
  quad([-hx, -hy, hz], [hx, -hy, hz], [hx, -hy, -hz], [-hx, -hy, -hz], [0, -1, 0]);
  // top (+y)
  quad([-tx, hy, -tz], [tx, hy, -tz], [tx, hy, tz], [-tx, hy, tz], [0, 1, 0]);
  // front (+z)
  quad([-hx, -hy, hz], [-tx, hy, tz], [tx, hy, tz], [hx, -hy, hz], [0, 0, 1]);
  // back (-z)
  quad([hx, -hy, -hz], [tx, hy, -tz], [-tx, hy, -tz], [-hx, -hy, -hz], [0, 0, -1]);
  // left (-x)
  quad([-hx, -hy, -hz], [-tx, hy, -tz], [-tx, hy, tz], [-hx, -hy, hz], [-1, 0, 0]);
  // right (+x)
  quad([hx, -hy, hz], [tx, hy, tz], [tx, hy, -tz], [hx, -hy, -hz], [1, 0, 0]);
  return meshFrom(out);
}

/* Flat disc in the XZ plane, y = 0. Optional inner radius = annulus. */
function makeDisc(r, seg, inner) {
  const ri = inner || 0;
  const out = [];
  const push = (x, y, z) => out.push(x, y, z, 0, 1, 0, 0, 0, 0);
  for (let j = 0; j < seg; j++) {
    const a0 = (j / seg) * Math.PI * 2, a1 = ((j + 1) / seg) * Math.PI * 2;
    const x0 = Math.cos(a0), z0 = Math.sin(a0), x1 = Math.cos(a1), z1 = Math.sin(a1);
    if (ri > 0) {
      push(x0 * ri, 0, z0 * ri);
      push(x1 * r, 0, z1 * r);
      push(x0 * r, 0, z0 * r);
      push(x0 * ri, 0, z0 * ri);
      push(x1 * ri, 0, z1 * ri);
      push(x1 * r, 0, z1 * r);
    } else {
      push(0, 0, 0);
      push(x0 * r, 0, z0 * r);
      push(x1 * r, 0, z1 * r);
    }
  }
  return meshFrom(out);
}

/* Billboard-friendly annulus in the XY plane facing +Z. */
function makeRing(r, thick, seg) {
  const out = [];
  const push = (x, y, z) => out.push(x, y, z, 0, 0, 1, 0, 0, 0);
  for (let j = 0; j < seg; j++) {
    const a0 = (j / seg) * Math.PI * 2, a1 = ((j + 1) / seg) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const i0 = r - thick, o0 = r;
    push(c0 * i0, s0 * i0, 0); push(c1 * o0, s1 * o0, 0); push(c0 * o0, s0 * o0, 0);
    push(c0 * i0, s0 * i0, 0); push(c1 * i0, s1 * i0, 0); push(c1 * o0, s1 * o0, 0);
  }
  return meshFrom(out);
}

function makePlaneZ(w, h) {
  const out = [];
  const hw = w / 2, hh = h / 2;
  const push = (x, y) => out.push(x, y, 0, 0, 0, 1, 0, 0, 0);
  push(-hw, -hh); push(hw, -hh); push(hw, hh);
  push(-hw, -hh); push(hw, hh); push(-hw, hh);
  return meshFrom(out);
}

/* ------------------------------------------------------------------ batch */
/* 13 floats/vertex: pos3 nrm3 col3 emissive3 alpha1 */

class Batch {
  constructor(maxVerts) {
    this.cap = maxVerts;
    this.buf = new Float32Array(maxVerts * 13);
    this.n = 0;
  }
  reset() {
    this.n = 0;
  }
  /* push(mesh, matrix|null, r,g,b, er,eg,eb, alpha) */
  push(mesh, m, r, g, b, er, eg, eb, alpha) {
    const n = mesh.c;
    if (this.n + n > this.cap) return;
    const buf = this.buf;
    const mp = mesh.p, mn = mesh.n;
    let o = this.n * 13;
    const e0 = er || 0, e1 = eg || 0, e2 = eb || 0;
    const a = alpha === undefined ? 1 : alpha;
    if (m) {
      const m0 = m[0], m1 = m[1], m2 = m[2], m4 = m[4], m5 = m[5], m6 = m[6];
      const m8 = m[8], m9 = m[9], m10 = m[10], m12 = m[12], m13 = m[13], m14 = m[14];
      for (let i = 0; i < n; i++) {
        const x = mp[i * 3], y = mp[i * 3 + 1], z = mp[i * 3 + 2];
        buf[o] = m0 * x + m4 * y + m8 * z + m12;
        buf[o + 1] = m1 * x + m5 * y + m9 * z + m13;
        buf[o + 2] = m2 * x + m6 * y + m10 * z + m14;
        let nx = mn[i * 3], ny = mn[i * 3 + 1], nz = mn[i * 3 + 2];
        const tx = m0 * nx + m4 * ny + m8 * nz;
        const ty = m1 * nx + m5 * ny + m9 * nz;
        const tz = m2 * nx + m6 * ny + m10 * nz;
        const il = 1 / (Math.hypot(tx, ty, tz) || 1);
        buf[o + 3] = tx * il;
        buf[o + 4] = ty * il;
        buf[o + 5] = tz * il;
        buf[o + 6] = r; buf[o + 7] = g; buf[o + 8] = b;
        buf[o + 9] = e0; buf[o + 10] = e1; buf[o + 11] = e2;
        buf[o + 12] = a;
        o += 13;
      }
    } else {
      for (let i = 0; i < n; i++) {
        buf[o] = mp[i * 3]; buf[o + 1] = mp[i * 3 + 1]; buf[o + 2] = mp[i * 3 + 2];
        buf[o + 3] = mn[i * 3]; buf[o + 4] = mn[i * 3 + 1]; buf[o + 5] = mn[i * 3 + 2];
        buf[o + 6] = r; buf[o + 7] = g; buf[o + 8] = b;
        buf[o + 9] = e0; buf[o + 10] = e1; buf[o + 11] = e2;
        buf[o + 12] = a;
        o += 13;
      }
    }
    this.n += n;
  }
}

/* ---------------------------------------------------------------- shaders */

const VS_SCENE = `
attribute vec3 aPos;
attribute vec3 aNrm;
attribute vec3 aCol;
attribute vec3 aEmi;
attribute float aA;
uniform mat4 uVP;
varying vec3 vN;
varying vec3 vP;
varying vec3 vC;
varying vec3 vE;
varying float vA;
void main(){
  vN = aNrm; vP = aPos; vC = aCol; vE = aEmi; vA = aA;
  gl_Position = uVP * vec4(aPos, 1.0);
}`;

const FS_SCENE = `
precision mediump float;
varying vec3 vN;
varying vec3 vP;
varying vec3 vC;
varying vec3 vE;
varying float vA;
uniform vec3 uCam;
uniform vec3 uLight;
uniform vec3 uLightCol;
uniform vec3 uAmb;
uniform vec3 uRim;
uniform vec3 uFogCol;
uniform vec2 uFog;      // near, far
uniform float uEmit;
uniform float uToon;    // 1 on characters: banded cel shading
void main(){
  vec3 N = normalize(vN);
  vec3 V = normalize(uCam - vP);
  float ndl = dot(N, uLight);
  float wrap = clamp((ndl + 0.42) / 1.42, 0.0, 1.0);
  float rim = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.4);
  vec3 H = normalize(uLight + V);
  float spec = pow(max(dot(N, H), 0.0), 48.0);
  // three-step cel ramp on fighters, smooth light on the arena
  float band = ndl > 0.45 ? 1.0 : (ndl > 0.02 ? 0.74 : 0.52);
  float shade = mix(wrap, band, uToon);
  vec3 c = vC * (uAmb + shade * uLightCol);
  c += uLightCol * spec * (0.55 - uToon * 0.3);
  float rimMask = smoothstep(0.55, 0.98, vA);
  c += uRim * rim * (0.62 + uToon * 0.3) * (0.3 + 0.7 * shade) * rimMask;
  c += vE * uEmit;
  float d = length(vP - uCam);
  float fogF = clamp((d - uFog.x) / max(uFog.y - uFog.x, 1.0), 0.0, 1.0);
  c = mix(c, uFogCol, fogF * fogF * 0.92);
  gl_FragColor = vec4(c, vA);
}`;

const VS_FULL = `
attribute vec2 aP;
varying vec2 vUv;
void main(){ vUv = aP * 0.5 + 0.5; gl_Position = vec4(aP, 0.0, 1.0); }`;

const FS_BRIGHT = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform float uThresh;
void main(){
  vec3 c = texture2D(uTex, vUv).rgb;
  float l = max(max(c.r, c.g), c.b);
  float k = clamp((l - uThresh) / max(1.0 - uThresh, 0.001), 0.0, 1.0);
  gl_FragColor = vec4(c * k * k, 1.0);
}`;

const FS_BLUR = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uDir;
void main(){
  vec3 s = texture2D(uTex, vUv).rgb * 0.227;
  s += texture2D(uTex, vUv + uDir * 1.385).rgb * 0.316;
  s += texture2D(uTex, vUv - uDir * 1.385).rgb * 0.316;
  s += texture2D(uTex, vUv + uDir * 3.231).rgb * 0.070;
  s += texture2D(uTex, vUv - uDir * 3.231).rgb * 0.070;
  gl_FragColor = vec4(s, 1.0);
}`;

const FS_POST = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomAmt;
uniform float uVignette;
uniform float uFlash;
uniform float uTime;
uniform vec2 uRes;
void main(){
  vec3 c = texture2D(uScene, vUv).rgb;
  vec3 b = texture2D(uBloom, vUv).rgb;
  c += b * uBloomAmt;
  c = max(c, 0.0);
  // soft highlight shoulder so emissive props bloom without burning to white
  c = c / (1.0 + max(c - 0.62, 0.0) * 1.15);
  c = pow(c, vec3(0.92));
  vec2 d = vUv - 0.5;
  float vig = smoothstep(0.86, 0.16, length(d * vec2(1.06, 1.14)));
  c *= mix(1.0, vig, uVignette);
  c += uFlash * vec3(1.0, 0.97, 0.92) * (1.0 - length(d) * 0.9);
  float g = fract(sin(dot(vUv * uRes + uTime, vec2(12.9898, 78.233))) * 43758.5453);
  c += (g - 0.5) * 0.014;
  gl_FragColor = vec4(c, 1.0);
}`;

const VS_POINT = `
attribute vec3 aPos;
attribute vec3 aCol;
attribute float aSz;
attribute float aA;
uniform mat4 uVP;
uniform float uPx;
varying vec3 vC;
varying float vA;
void main(){
  vec4 p = uVP * vec4(aPos, 1.0);
  gl_Position = p;
  gl_PointSize = clamp(aSz * uPx / max(p.w, 0.35), 0.0, 220.0);
  vC = aCol; vA = aA;
}`;

const FS_POINT = `
precision mediump float;
varying vec3 vC;
varying float vA;
void main(){
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d) * 2.0;
  float a = smoothstep(1.0, 0.0, r);
  a = a * a;
  gl_FragColor = vec4(vC * a * vA, a * vA);
}`;

/* -------------------------------------------------------------- particles */

class Particles {
  constructor(max) {
    this.max = max;
    this.list = [];
    this.n = 0;
    this.buf = new Float32Array(max * 8);
  }
  reset() {
    this.list.length = 0;
  }
  spawn(p) {
    if (this.list.length >= this.max) this.list.shift();
    p.age = 0;
    this.list.push(p);
  }
  update(dt) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      p.age += dt;
      if (p.age >= p.life) {
        L.splice(i, 1);
        continue;
      }
      const drag = p.drag === undefined ? 0.94 : p.drag;
      const k = Math.pow(drag, dt * 60);
      p.vx *= k; p.vy *= k; p.vz *= k;
      p.vy -= (p.grav || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.floor && p.y < 0.02) {
        p.y = 0.02;
        p.vy *= -0.35;
        p.vx *= 0.7;
        p.vz *= 0.7;
      }
    }
  }
  fill() {
    const L = this.list;
    const buf = this.buf;
    let n = 0;
    for (let i = 0; i < L.length; i++) {
      const p = L[i];
      const t = p.age / p.life;
      const a = (p.fadeIn ? Math.min(1, t / 0.12) : 1) * (1 - t);
      const sz = lerp(p.size, p.size2 === undefined ? p.size : p.size2, t);
      buf[n * 8] = p.x; buf[n * 8 + 1] = p.y; buf[n * 8 + 2] = p.z;
      buf[n * 8 + 3] = p.r * (p.boost ? p.boost : 1);
      buf[n * 8 + 4] = p.g * (p.boost ? p.boost : 1);
      buf[n * 8 + 5] = p.b * (p.boost ? p.boost : 1);
      buf[n * 8 + 6] = sz;
      buf[n * 8 + 7] = a * (p.alpha === undefined ? 1 : p.alpha);
      n++;
    }
    this.n = n;
    return n;
  }
}

/* ------------------------------------------------------------------ render */

function createGL(canvas) {
  const opts = { antialias: false, alpha: false, depth: true, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: false };
  let gl = canvas.getContext("webgl2", opts);
  let gl2 = true;
  if (!gl) {
    gl = canvas.getContext("webgl", opts) || canvas.getContext("experimental-webgl", opts);
    gl2 = false;
  }
  if (!gl) return null;

  const halfFloat = gl2 && !!gl.getExtension("EXT_color_buffer_float");

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error("shader: " + gl.getShaderInfoLog(s) + "\n" + src);
    }
    return s;
  }
  function program(vs, fs, names) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error("link: " + gl.getProgramInfoLog(p));
    }
    const u = {};
    for (const k of names) u[k] = gl.getUniformLocation(p, k);
    for (const a of ["aPos", "aNrm", "aCol", "aEmi", "aA", "aP", "aSz"]) {
      gl.bindAttribLocation(p, 0, a);
    }
    return { p, u, a: {} };
  }

  const sceneProg = program(VS_SCENE, FS_SCENE, [
    "uVP", "uCam", "uLight", "uLightCol", "uAmb", "uRim", "uFogCol", "uFog", "uEmit", "uToon",
  ]);
  for (const a of ["aPos", "aNrm", "aCol", "aEmi", "aA"]) {
    sceneProg.a[a] = gl.getAttribLocation(sceneProg.p, a);
  }
  const brightProg = program(VS_FULL, FS_BRIGHT, ["uTex", "uThresh"]);
  brightProg.a.aP = gl.getAttribLocation(brightProg.p, "aP");
  const blurProg = program(VS_FULL, FS_BLUR, ["uTex", "uDir"]);
  blurProg.a.aP = gl.getAttribLocation(blurProg.p, "aP");
  const postProg = program(VS_FULL, FS_POST, ["uScene", "uBloom", "uBloomAmt", "uVignette", "uFlash", "uTime", "uRes"]);
  postProg.a.aP = gl.getAttribLocation(postProg.p, "aP");
  const pointProg = program(VS_POINT, FS_POINT, ["uVP", "uPx"]);
  for (const a of ["aPos", "aCol", "aSz", "aA"]) pointProg.a[a] = gl.getAttribLocation(pointProg.p, a);

  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  // --- shared vertex buffer for every batched draw -------------------------
  const sceneBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sceneBuf);
  gl.bufferData(gl.ARRAY_BUFFER, 13 * 4 * 70000, gl.DYNAMIC_DRAW);

  const pointBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, pointBuf);
  gl.bufferData(gl.ARRAY_BUFFER, 8 * 4 * 2000, gl.DYNAMIC_DRAW);

  const api = {
    ok: true,
    gl,
    gl2,
    W: 0,
    H: 0,
    scale: 1,
    stage: new Batch(46000),
    shadows: new Batch(2000),
    chars: new Batch(30000),
    glow: new Batch(20000),
    particles: new Particles(1400),
    vp: M4.create(),
    camPos: [0, 2.4, 8],
    time: 0,
  };

  // --- render targets ------------------------------------------------------
  let rtScene = null, rtA = null, rtB = null;
  const rtType = halfFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
  const rtFormat = halfFloat ? gl.RGBA16F : gl.RGBA;

  function makeRT(w, h, depth) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, rtFormat, w, h, 0, gl.RGBA, rtType, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    let db = null;
    if (depth) {
      db = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, db);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, db);
    }
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { tex, fb, db, w, h, ok };
  }
  function freeRT(rt) {
    if (!rt) return;
    gl.deleteTexture(rt.tex);
    gl.deleteFramebuffer(rt.fb);
    if (rt.db) gl.deleteRenderbuffer(rt.db);
  }

  api.resize = function (cssW, cssH, renderScale) {
    api.scale = renderScale || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(2, Math.round(cssW * dpr * api.scale));
    const h = Math.max(2, Math.round(cssH * dpr * api.scale));
    if (w === api.W && h === api.H) return;
    canvas.width = w;
    canvas.height = h;
    api.W = w;
    api.H = h;
    freeRT(rtScene);
    freeRT(rtA);
    freeRT(rtB);
    rtScene = makeRT(w, h, true);
    const bw = Math.max(2, w >> 1), bh = Math.max(2, h >> 1);
    rtA = makeRT(bw, bh, false);
    rtB = makeRT(bw, bh, false);
    if (!rtScene.ok || !rtA.ok || !rtB.ok) {
      // last-resort fallback: render straight to the canvas
      api.usePost = false;
    }
  };

  function bindSceneAttribs() {
    const stride = 13 * 4;
    const A = sceneProg.a;
    gl.vertexAttribPointer(A.aPos, 3, gl.FLOAT, false, stride, 0);
    gl.vertexAttribPointer(A.aNrm, 3, gl.FLOAT, false, stride, 12);
    gl.vertexAttribPointer(A.aCol, 3, gl.FLOAT, false, stride, 24);
    gl.vertexAttribPointer(A.aEmi, 3, gl.FLOAT, false, stride, 36);
    gl.vertexAttribPointer(A.aA, 1, gl.FLOAT, false, stride, 48);
    for (const k of ["aPos", "aNrm", "aCol", "aEmi", "aA"]) {
      if (A[k] >= 0) gl.enableVertexAttribArray(A[k]);
    }
  }
  function bindPointAttribs() {
    const stride = 8 * 4;
    const A = pointProg.a;
    gl.vertexAttribPointer(A.aPos, 3, gl.FLOAT, false, stride, 0);
    gl.vertexAttribPointer(A.aCol, 3, gl.FLOAT, false, stride, 12);
    gl.vertexAttribPointer(A.aSz, 1, gl.FLOAT, false, stride, 24);
    gl.vertexAttribPointer(A.aA, 1, gl.FLOAT, false, stride, 28);
    for (const k of ["aPos", "aCol", "aSz", "aA"]) {
      if (A[k] >= 0) gl.enableVertexAttribArray(A[k]);
    }
  }
  function unbindSceneAttribs() {
    for (const k of ["aPos", "aNrm", "aCol", "aEmi", "aA"]) {
      if (sceneProg.a[k] >= 0) gl.disableVertexAttribArray(sceneProg.a[k]);
    }
  }
  function unbindPointAttribs() {
    for (const k of ["aPos", "aCol", "aSz", "aA"]) {
      if (pointProg.a[k] >= 0) gl.disableVertexAttribArray(pointProg.a[k]);
    }
  }

  function drawBatch(batch, mode) {
    if (batch.n === 0) return;
    gl.useProgram(sceneProg.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, sceneBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.buf.subarray(0, batch.n * 13));
    bindSceneAttribs();
    if (mode === "opaque") {
      gl.disable(gl.BLEND);
      gl.depthMask(true);
    } else if (mode === "shadow") {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
    } else {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.depthMask(false);
    }
    gl.drawArrays(gl.TRIANGLES, 0, batch.n);
    unbindSceneAttribs();
  }

  /* Static stage geometry is uploaded once; main loop calls this on build. */
  api.uploadStage = function () {
    api.stageStatic = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, api.stageStatic);
    gl.bufferData(gl.ARRAY_BUFFER, api.stage.buf.subarray(0, api.stage.n * 13), gl.STATIC_DRAW);
  };

  api.frame = function (view, o) {
    const w = api.W, h = api.H;
    if (!w || !h) return;
    if (view) {
      api.camPos = view.pos;
      M4.perspective(api.proj || (api.proj = M4.create()), view.fov * RAD, w / h, 0.3, 120);
      M4.lookAt(api.view || (api.view = M4.create()), view.pos[0], view.pos[1], view.pos[2], view.target[0], view.target[1], view.target[2], 0, 1, 0);
      M4.mul(api.vp, api.proj, api.view);
    }
    const post = api.usePost !== false && rtScene;
    gl.bindFramebuffer(gl.FRAMEBUFFER, post ? rtScene.fb : null);
    gl.viewport(0, 0, w, h);
    gl.clearColor(o.bg[0], o.bg[1], o.bg[2], 1);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.CULL_FACE);

    gl.useProgram(sceneProg.p);
    gl.uniformMatrix4fv(sceneProg.u.uVP, false, api.vp);
    gl.uniform3fv(sceneProg.u.uCam, api.camPos);
    gl.uniform3fv(sceneProg.u.uLight, o.light);
    gl.uniform3fv(sceneProg.u.uLightCol, o.lightCol);
    gl.uniform3fv(sceneProg.u.uAmb, o.amb);
    gl.uniform3fv(sceneProg.u.uRim, o.rim);
    gl.uniform3fv(sceneProg.u.uFogCol, o.fogCol);
    gl.uniform2fv(sceneProg.u.uFog, o.fog);
    gl.uniform1f(sceneProg.u.uEmit, o.emit === undefined ? 1.0 : o.emit);
    gl.uniform1f(sceneProg.u.uToon, 0.0);

    gl.useProgram(sceneProg.p);
    // static stage
    if (api.stageStatic && api.stage.n > 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, api.stageStatic);
      bindSceneAttribs();
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.drawArrays(gl.TRIANGLES, 0, api.stage.n);
      unbindSceneAttribs();
    }
    drawBatch(api.shadows, "shadow");
    gl.uniform1f(sceneProg.u.uToon, 1.0);
    drawBatch(api.chars, "opaque");
    drawBatch(api.glow, "add");

    // particles (additive points)
    api.particles.fill();
    if (api.particles.n > 0) {
      gl.useProgram(pointProg.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, pointBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, api.particles.buf.subarray(0, api.particles.n * 8));
      bindPointAttribs();
      gl.uniformMatrix4fv(pointProg.u.uVP, false, api.vp);
      gl.uniform1f(pointProg.u.uPx, h * 0.5);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.depthMask(false);
      gl.drawArrays(gl.POINTS, 0, api.particles.n);
      unbindPointAttribs();
    }

    if (!post) return;

    // --- bloom -------------------------------------------------------------
    // full-screen passes must not inherit the additive blend used by the glow draw
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.colorMask(true, true, true, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, rtA.fb);
    gl.viewport(0, 0, rtA.w, rtA.h);
    gl.useProgram(brightProg.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, rtScene.tex);
    gl.uniform1i(brightProg.u.uTex, 0);
    gl.uniform1f(brightProg.u.uThresh, o.bloomThresh === undefined ? 0.62 : o.bloomThresh);
    drawQuad(brightProg);

    gl.useProgram(blurProg.p);
    gl.uniform1i(blurProg.u.uTex, 0);
    for (let i = 0; i < 2; i++) {
      const spread = 1 + i * 1.6;
      gl.bindFramebuffer(gl.FRAMEBUFFER, rtB.fb);
      gl.viewport(0, 0, rtB.w, rtB.h);
      gl.bindTexture(gl.TEXTURE_2D, rtA.tex);
      gl.uniform2f(blurProg.u.uDir, spread / rtA.w, 0);
      drawQuad(blurProg);
      gl.bindFramebuffer(gl.FRAMEBUFFER, rtA.fb);
      gl.bindTexture(gl.TEXTURE_2D, rtB.tex);
      gl.uniform2f(blurProg.u.uDir, 0, spread / rtA.h);
      drawQuad(blurProg);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(postProg.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, rtScene.tex);
    gl.uniform1i(postProg.u.uScene, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, rtA.tex);
    gl.uniform1i(postProg.u.uBloom, 1);
    gl.uniform1f(postProg.u.uBloomAmt, o.bloom === undefined ? 0.9 : o.bloom);
    gl.uniform1f(postProg.u.uVignette, o.vignette === undefined ? 0.85 : o.vignette);
    gl.uniform1f(postProg.u.uFlash, o.flash || 0);
    gl.uniform1f(postProg.u.uTime, api.time);
    gl.uniform2f(postProg.u.uRes, w, h);
    drawQuad(postProg);
    gl.activeTexture(gl.TEXTURE0);
  };

  function drawQuad(prog) {
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    const loc = prog.a.aP;
    if (loc >= 0) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (loc >= 0) gl.disableVertexAttribArray(loc);
  }

  gl.disable(gl.CULL_FACE);
  gl.enable(gl.DEPTH_TEST);
  return api;
}
