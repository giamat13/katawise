/* ---------------------------------------------------------------
   World. Turns a level into 4D boxes. Every detail is made twice: one copy is
   thin along x (you see it inside a season) and one is thin along w (you see
   it across the seasons), so the island looks finished from both sides.
   --------------------------------------------------------------- */
const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const lin = s => hex(s).map(v => Math.pow(v / 255, 2.2));
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (c, k) => [Math.max(0, Math.min(255, c[0] * k)), Math.max(0, Math.min(255, c[1] * k)), Math.max(0, Math.min(255, c[2] * k))];
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (R, a) => a[(R() * a.length) | 0];

/* 0 winter, 1 spring, 2 summer, 3 autumn */
const PAL = [
  {
    top: ['#e9f0f9', '#d6e3f3'],
    alt: ['#f6faff', '#c9daee', '#bdd2ea'],
    soil: '#6d7391',
    rock: '#8088a6',
    water: '#5f8fc0',
    wood: '#6b5a5a',
    mat: 2,
  },
  {
    top: ['#8fcb58', '#84c04f'],
    alt: ['#a3d867', '#73b045', '#b9e07a'],
    soil: '#8a6248',
    rock: '#8f8a86',
    water: '#35b7bd',
    wood: '#8a5f43',
    mat: 1,
  },
  {
    top: ['#dfa548', '#d3983d'],
    alt: ['#efc06a', '#bb8133', '#e5b254'],
    soil: '#b97f4c',
    rock: '#c9a274',
    water: '#16a0a8',
    wood: '#a9764a',
    mat: 1,
  },
  {
    top: ['#d2843a', '#c67732'],
    alt: ['#e39a3f', '#b4552c', '#cf4a2a', '#e8b04a'],
    soil: '#6d4636',
    rock: '#7d6f6c',
    water: '#3b7a92',
    wood: '#74503c',
    mat: 1,
  },
].map(p => ({ top: p.top.map(hex), alt: p.alt.map(hex), soil: hex(p.soil), rock: hex(p.rock), water: hex(p.water), wood: hex(p.wood), mat: p.mat }));

/* Light and sky for each season, in linear light. */
const LIGHT = {
  sun: new Float32Array([1.16, 1.12, 1.2, 1.95, 1.8, 1.45, 2.08, 1.74, 1.18, 2.15, 1.45, 0.84]),
  amb: new Float32Array([0.38, 0.5, 0.8, 0.4, 0.58, 0.74, 0.44, 0.56, 0.66, 0.46, 0.43, 0.58]),
  bnc: new Float32Array([0.34, 0.38, 0.52, 0.26, 0.3, 0.2, 0.46, 0.33, 0.17, 0.4, 0.24, 0.15]),
};
const SKY = [
  { t: lin('#7597d6'), b: lin('#dfe9f8'), g: [0.55, 0.55, 0.62] },
  { t: lin('#4fb4e0'), b: lin('#d6f2d2'), g: [0.7, 0.66, 0.36] },
  { t: lin('#1f98d6'), b: lin('#ffe2a0'), g: [1.1, 0.72, 0.26] },
  { t: lin('#c25f63'), b: lin('#ffcf94'), g: [1.1, 0.56, 0.18] },
];
const GATE_COL = ['#ff5a6e', '#2fd3e8', '#ffd84a'].map(hex);

/* A box centred on (x, w), narrow along one of the two axes and wide along the other. */
function thin(B, fam, x, w, a0, a1, wide, y0, y1, z0, z1, c, mat, sway, glow) {
  if (fam === 0) B.add(x + a0, x + a1, y0, y1, z0, z1, w - wide, w + wide, c, mat, sway, glow);
  else B.add(x - wide, x + wide, y0, y1, z0, z1, w + a0, w + a1, c, mat, sway, glow);
}
/* Pick a position that does not cross the centre line, so the two copies never show together. */
function side(R, r, s) {
  const a = 0.021 + R() * Math.max(0, r - s - 0.021);
  return R() < 0.5 ? [a, a + s] : [-a - s, -a];
}

/* Rough up the faces of a block with little boxes. */
function crust(B, R, x, z, w, r, y0, y1, n, size, prot, cols, mat, sway) {
  for (let i = 0; i < n; i++)
    for (let fam = 0; fam < 2; fam++) {
      const s = size * (0.6 + 0.8 * R()),
        hgt = size * (0.6 + 0.8 * R()),
        f = R(),
        c = pick(R, cols),
        p = prot * (0.4 + 0.9 * R()),
        [a, b] = side(R, r, s),
        y = y0 + R() * Math.max(0, y1 - y0 - hgt),
        zz = z - r + R() * (2 * r - s);
      if (f < 0.42) thin(B, fam, x, w, a, b, r, y, y + hgt, z + r - 0.02, z + r + p, c, mat, sway);
      else if (f < 0.72) thin(B, fam, x, w, a, b, r, y1 - 0.02, y1 + p, zz, zz + s, c, mat, sway);
      else if (f < 0.96) {
        const q = R() < 0.5 ? [r - 0.02, r + p] : [-r - p, -r + 0.02];
        thin(B, fam, x, w, q[0], q[1], r, y, y + hgt, zz, zz + s, c, mat, sway);
      } else thin(B, fam, x, w, a, b, r, y, y + hgt, z - r - p, z - r + 0.02, c, mat, sway);
    }
}
/* A chunky cloud of leaves or blossom: random 4D boxes around a centre. */
function puff(B, R, x, y, z, w, r, n, size, cols, mat, sway, flat) {
  for (let i = 0; i < n; i++) {
    let a, b, c, d, l;
    do {
      a = R() * 2 - 1;
      b = R() * 2 - 1;
      c = R() * 2 - 1;
      d = R() * 2 - 1;
      l = a * a + b * b + c * c + d * d;
    } while (l > 1);
    const k = Math.pow(l, -0.18) * r,
      s = size * (0.55 + 0.7 * R()) * 0.5,
      t = size * (0.7 + 0.8 * R()) * 0.5;
    a *= k * 0.92;
    c *= k;
    d *= k * 0.92;
    b *= k * (flat || 0.8);
    const col = shade(pick(R, cols), 0.9 + 0.2 * ((b / r) * 0.5 + 0.5) + R() * 0.08);
    B.add(x + a - t, x + a + t, y + b - s, y + b + s, z + c - s, z + c + s, w + d - t, w + d + t, col, mat, sway);
  }
}

const DECOR = {
  /* two blocks high: something you cannot climb without help */
  wall(B, R, x, z, w, h) {
    const P = PAL[w];
    if (w === 0) {
      // snowed-in boulder
      const j = () => (R() - 0.5) * 0.06;
      const t = 0.06 * R();
      B.add(x - 0.47, x + 0.47, h - 0.1, h + 0.78 + t, z - 0.46, z + 0.46, w - 0.47, w + 0.47, shade(P.rock, 0.92), MAT.SOIL);
      B.add(x - 0.4 + j(), x + 0.4 + j(), h + 0.76, h + 1.2 + t, z - 0.39, z + 0.39, w - 0.4, w + 0.4, P.rock, MAT.SOIL);
      B.add(x - 0.44, x + 0.44, h + 1.18 + t, h + 1.4 + t, z - 0.42, z + 0.42, w - 0.44, w + 0.44, P.alt[0], MAT.SNOW);
      B.add(x - 0.485, x + 0.485, h + 0.73 + t, h + 0.85 + t, z - 0.475, z + 0.475, w - 0.485, w + 0.485, P.top[0], MAT.SNOW);
      crust(B, R, x, z, w, 0.47, h, h + 0.76, 6, 0.24, 0.05, [shade(P.rock, 1.12), shade(P.rock, 0.8), P.alt[1]], MAT.SOIL, 0);
      crust(B, R, x, z, w, 0.4, h + 1.24, h + 1.4 + t, 3, 0.22, 0.06, P.alt, MAT.SNOW, 0);
    } else if (w === 1) {
      // flowering hedge
      const g = ['#3f8f4a', '#4ea155', '#357d44', '#62b35c'].map(hex);
      B.add(x - 0.45, x + 0.45, h - 0.1, h + 1.32, z - 0.43, z + 0.43, w - 0.45, w + 0.45, g[2], MAT.LEAF);
      crust(B, R, x, z, w, 0.45, h, h + 1.32, 17, 0.28, 0.085, g, MAT.LEAF, 0.1);
      crust(B, R, x, z, w, 0.5, h + 0.1, h + 1.38, 11, 0.11, 0.05, ['#ffd1e0', '#ff9cbd', '#fff3f6'].map(hex), MAT.LEAF, 0.1);
    } else if (w === 2) {
      // sabra: a cactus fence, as in every old village
      const g = ['#6f9a62', '#5c8a58', '#83ab6c', '#4f7a50'].map(hex);
      B.add(x - 0.3, x + 0.3, h - 0.1, h + 0.95, z - 0.22, z + 0.22, w - 0.3, w + 0.3, g[3], MAT.LEAF);
      for (let i = 0; i < 13; i++)
        for (let f = 0; f < 2; f++) {
          const s = 0.3 + 0.12 * R(),
            [a, b] = side(R, 0.56, s),
            y = h + (i / 13) * 0.88 + R() * 0.1,
            zz = z - 0.34 + R() * 0.6,
            t = 0.07;
          const c = shade(pick(R, g), 0.88 + (0.28 * i) / 13);
          thin(B, f, x, w, a, b, 0.5, y, y + 0.44, zz - t, zz + t, c, MAT.LEAF, 0.03);
          thin(B, f, x, w, a + 0.05, b - 0.05, 0.46, y + 0.42, y + 0.5, zz - t * 0.9, zz + t * 0.9, c, MAT.LEAF, 0.03);
          if (R() < 0.75) {
            const q = a + 0.04 + R() * (s - 0.14);
            thin(
              B,
              f,
              x,
              w,
              q,
              q + 0.08,
              0.42,
              y + 0.49,
              y + 0.6,
              zz - 0.045,
              zz + 0.045,
              pick(R, ['#e2453a', '#f0a02e', '#d2365e'].map(hex)),
              MAT.MATTE,
              0.03,
            );
          }
        }
    } else {
      // log pile with a pumpkin
      const c = ['#8a5a3c', '#7a4c33', '#9a6a45', '#6c432e'].map(hex),
        e = hex('#e2b27a');
      for (let r = 0; r < 3; r++)
        for (let k = 0; k < 3; k++) {
          const y = h + r * 0.33,
            zz = z - 0.31 + k * 0.31,
            s = 0.145,
            q = 0.47 + (R() - 0.5) * 0.04;
          B.add(x - q, x + q, y, y + 0.31, zz - s, zz + s, w - q, w + q, pick(R, c), MAT.SOIL);
          B.add(x - q - 0.012, x + q + 0.012, y + 0.06, y + 0.25, zz - s + 0.055, zz + s - 0.055, w - q - 0.012, w + q + 0.012, e, MAT.MATTE);
        }
      const o = ['#f59331', '#e67a1e', '#f28a26'].map(hex),
        y = h + 0.97; // five ribs and a stem
      B.add(x - 0.055, x + 0.055, y, y + 0.33, z - 0.27, z + 0.27, w - 0.055, w + 0.055, o[0], MAT.GLOSS);
      for (let f = 0; f < 2; f++)
        for (const [a, b, d, t, c] of [
          [0.055, 0.165, 0.25, 0.31, 1],
          [0.165, 0.265, 0.18, 0.26, 2],
        ])
          for (const g of [-1, 1])
            thin(B, f, x, w, g > 0 ? a : -b, g > 0 ? b : -a, 0.27, y + (d < 0.2 ? 0.02 : 0), y + t, z - d, z + d, o[c], MAT.GLOSS);
      B.add(x - 0.035, x + 0.035, y + 0.31, y + 0.43, z - 0.035, z + 0.035, w - 0.035, w + 0.035, hex('#5d7a3a'), MAT.MATTE);
      B.add(x - 0.035, x + 0.1, y + 0.4, y + 0.46, z - 0.035, z + 0.035, w - 0.1, w + 0.035, hex('#5d7a3a'), MAT.MATTE);
    }
  },
  /* three blocks high: a real obstacle */
  tree(B, R, x, z, w, h) {
    const P = PAL[w],
      jx = (R() - 0.5) * 0.08,
      jz = (R() - 0.5) * 0.1;
    z += jz;
    if (w === 0) {
      B.add(x - 0.08, x + 0.08, h - 0.1, h + 0.5, z - 0.08, z + 0.08, w - 0.08, w + 0.08, P.wood, MAT.MATTE);
      const rr = [0.52, 0.46, 0.39, 0.3, 0.2, 0.1],
        g = ['#2f5d62', '#366a6b', '#2a5459'].map(hex);
      let y = h + 0.28;
      rr.forEach((r, i) => {
        const t = 0.46 - i * 0.012,
          d = (R() - 0.5) * 0.05;
        B.add(x + d - r, x + d + r, y, y + t, z - r, z + r, w - r, w + r, g[i % 3], MAT.LEAF, 0.05 + i * 0.03);
        B.add(
          x + d - r * 0.97,
          x + d + r * 0.97,
          y + t - 0.03,
          y + t + 0.075,
          z - r * 0.97,
          z + r * 0.97,
          w - r * 0.97,
          w + r * 0.97,
          P.alt[0],
          MAT.SNOW,
          0.05 + i * 0.03,
        );
        crust(B, R, x + d, z, w, r * 0.98, y + t * 0.35, y + t, 3, 0.14, 0.05, [P.alt[0]], MAT.SNOW, 0.05 + i * 0.03);
        y += t - 0.02;
      });
    } else if (w === 1) {
      const t = hex('#6b4436');
      B.add(x - 0.1, x + 0.1, h - 0.1, h + 0.75, z - 0.1, z + 0.1, w - 0.1, w + 0.1, t, MAT.SOIL);
      B.add(x - 0.02, x + 0.15, h + 0.7, h + 1.5, z - 0.08, z + 0.08, w - 0.13, w + 0.13, t, MAT.SOIL);
      B.add(x - 0.28, x + 0.06, h + 1.05, h + 1.2, z - 0.06, z + 0.06, w - 0.28, w + 0.28, t, MAT.SOIL);
      puff(B, R, x + jx, h + 1.95, z, w, 0.6, 74, 0.3, ['#ffc4d8', '#ffdbe6', '#ff9fbf', '#fff2f5', '#f98bb0'].map(hex), MAT.LEAF, 0.35);
    } else if (w === 2) {
      const t = hex('#9b7350');
      for (let i = 0; i < 7; i++) {
        const r = 0.115 - i * 0.006;
        B.add(x - r, x + r, h - 0.1 + i * 0.32, h + 0.25 + i * 0.32, z - r, z + r, w - r, w + r, shade(t, i % 2 ? 1.08 : 0.9), MAT.SOIL, i * 0.03);
      }
      const g = ['#4f8a3c', '#5f9c45', '#447a36'].map(hex),
        y = h + 2.18,
        S = 0.24;
      for (const [dx, dz, dw] of [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 0, 1],
        [0, 0, -1],
        [0, 1, 0],
        [0, -1, 0],
        [0.7, 0.7, 0],
        [-0.7, 0.7, 0],
        [0.7, -0.7, 0],
        [-0.7, -0.7, 0],
        [0, 0.7, 0.7],
        [0, 0.7, -0.7],
        [0, -0.7, 0.7],
        [0, -0.7, -0.7],
      ]) {
        const c = pick(R, g);
        [
          [0.12, 0.06],
          [0.36, 0.1],
          [0.58, -0.03],
          [0.74, -0.22],
        ].forEach(([d, u], i) => {
          const s = 0.15 - i * 0.018,
            k = 0.085 + (i < 2 ? 0.05 : 0),
            ex = dx ? k + 0.05 : s,
            ew = dw ? k + 0.05 : s,
            ez = dz ? k + 0.05 : s;
          const cx = x + dx * d,
            cz = z + dz * d,
            cw = w + dw * d;
          B.add(
            cx - (dx ? ex : S * 0.5),
            cx + (dx ? ex : S * 0.5),
            y + u,
            y + u + 0.085,
            cz - ez,
            cz + ez,
            cw - (dw ? ew : S * 0.5),
            cw + (dw ? ew : S * 0.5),
            shade(c, 1 - i * 0.05),
            MAT.LEAF,
            0.3 + i * 0.15,
          );
        });
      }
      B.add(x - 0.16, x + 0.16, y - 0.2, y - 0.02, z - 0.16, z + 0.16, w - 0.16, w + 0.16, hex('#c5642a'), MAT.MATTE, 0.2);
    } else {
      const t = hex('#5b3a2e');
      B.add(x - 0.1, x + 0.1, h - 0.1, h + 1.0, z - 0.1, z + 0.1, w - 0.1, w + 0.1, t, MAT.SOIL);
      B.add(x - 0.22, x + 0.22, h + 0.95, h + 1.1, z - 0.07, z + 0.07, w - 0.22, w + 0.22, t, MAT.SOIL);
      puff(B, R, x + jx, h + 1.85, z, w, 0.6, 70, 0.32, ['#d8502a', '#e8792c', '#b93a26', '#f0a035', '#c9432a'].map(hex), MAT.LEAF, 0.32);
      crust(B, R, x + jx, z, w, 0.52, h + 1.35, h + 2.2, 4, 0.13, 0.1, ['#a3122a', '#c41f34'].map(hex), MAT.GLOSS, 0.32);
    }
  },
  /* the house is a doll's house: low walls in front, tall ones at the back, no roof */
  house(B, R, x, z, w, h, L) {
    const s = ['#f0e2c4', '#e6d3ae', '#f7ecd3', '#dcc69c'].map(hex),
      tile = w === 0 ? PAL[0].alt[0] : hex('#c2563c'),
      inside = (dx, dz) => {
        for (let k = 0; k < 4; k++) {
          const a = x + dx,
            b = z + dz;
          if (a < 0 || b < 0 || a >= L.X || b >= L.Z) return false;
          const q = L.kind[cellAt(L, a, b, k)];
          if (q === K.FLOOR || q === K.SHELF) return true;
        }
        return false;
      };
    let door = false;
    for (let k = 0; k < 4; k++) if (L.kind[cellAt(L, x, z, k)] === K.FLOOR) door = true;
    if (door) {
      // shut for the season
      const d = hex('#2c7f86');
      B.add(x - 0.5, x - 0.4, h, h + 1.42, z - 0.16, z + 0.16, w - 0.5, w + 0.5, s[1], MAT.SOIL);
      B.add(x + 0.4, x + 0.5, h, h + 1.42, z - 0.16, z + 0.16, w - 0.5, w + 0.5, s[1], MAT.SOIL);
      B.add(x - 0.5, x + 0.5, h + 1.3, h + 1.46, z - 0.18, z + 0.18, w - 0.5, w + 0.5, tile, w ? MAT.MATTE : MAT.SNOW);
      B.add(x - 0.42, x + 0.42, h, h + 1.32, z - 0.07, z + 0.07, w - 0.42, w + 0.42, d, MAT.GLOSS);
      for (let f = 0; f < 2; f++)
        for (const [a, b] of [
          [-0.32, -0.05],
          [0.05, 0.32],
        ])
          for (const [y0, y1] of [
            [0.14, 0.6],
            [0.72, 1.18],
          ])
            thin(B, f, x, w, a, b, 0.3, h + y0, h + y1, z - 0.085, z + 0.085, shade(d, 0.82), MAT.GLOSS);
      for (let f = 0; f < 2; f++) thin(B, f, x, w, 0.3, 0.36, 0.2, h + 0.6, h + 0.68, z - 0.13, z + 0.13, hex('#ffd23f'), MAT.GLOSS);
      return;
    }
    const back = inside(0, 1) || (inside(1, 1) && !inside(0, -1)) || inside(-1, 1),
      front = inside(0, -1) || inside(1, -1) || inside(-1, -1),
      top = h + (back ? 2.15 : front ? 0.52 : 1.25);
    B.add(x - 0.5, x + 0.5, h, top, z - 0.5, z + 0.5, w - 0.5, w + 0.5, s[1], MAT.SOIL);
    crust(B, R, x, z, w, 0.5, h, top, back ? 7 : 3, 0.24, 0.024, s, MAT.SOIL, 0);
    B.add(x - 0.53, x + 0.53, top - 0.02, top + 0.13, z - 0.53, z + 0.53, w - 0.53, w + 0.53, tile, w ? MAT.MATTE : MAT.SNOW);
    if (w) crust(B, R, x, z, w, 0.5, top + 0.06, top + 0.13, 3, 0.24, 0.035, ['#d06a4e', '#b04a32'].map(hex), MAT.MATTE, 0);
    if (inside(0, 1) && (x & 1) === 0) {
      B.add(x - 0.3, x + 0.3, h + 0.72, h + 1.62, z + 0.48, z + 0.535, w - 0.3, w + 0.3, hex('#8a5a3c'), MAT.MATTE);
      B.add(
        x - 0.24,
        x + 0.24,
        h + 0.78,
        h + 1.56,
        z + 0.53,
        z + 0.548,
        w - 0.24,
        w + 0.24,
        hex(['#cfe4ff', '#d8f6dc', '#fff0b4', '#ffd9a6'][w]),
        MAT.GLOW,
        0,
        0.3,
      );
      B.add(x - 0.025, x + 0.025, h + 0.78, h + 1.56, z + 0.54, z + 0.565, w - 0.24, w + 0.24, hex('#8a5a3c'), MAT.MATTE);
      B.add(x - 0.24, x + 0.24, h + 1.14, h + 1.19, z + 0.54, z + 0.565, w - 0.24, w + 0.24, hex('#8a5a3c'), MAT.MATTE);
      B.add(x - 0.34, x + 0.34, h + 0.66, h + 0.72, z + 0.47, z + 0.6, w - 0.34, w + 0.34, hex('#a9764a'), MAT.MATTE);
    }
  },
  /* furniture, which seems to move by itself from season to season */
  shelf(B, R, x, z, w, h) {
    const t = (x * 7 + z * 13 + w * 5) % 5,
      wd = hex('#8c5a38'),
      wl = hex('#a9764a'),
      S = (a, y0, y1, z0, z1, c, m, g) =>
        B.add(x - a, x + a, h + y0, h + y1, z + z0, z + z1, w - a, w + a, typeof c === 'string' ? hex(c) : c, m || 0, 0, g || 0);
    if (t === 0 || t === 3) {
      // books
      S(0.45, 0, 1.36, -0.42, 0.1, wd, MAT.SOIL);
      S(0.47, 1.34, 1.42, -0.44, 0.3, wl);
      for (let r = 0; r < 3; r++) {
        S(0.45, r * 0.44, r * 0.44 + 0.06, 0.08, 0.28, wl);
        for (let f = 0; f < 2; f++) {
          let a = -0.42;
          while (a < 0.36) {
            const q = 0.05 + R() * 0.05,
              t2 = 0.24 + R() * 0.12;
            if (R() < 0.9 && (a > 0.021 || a + q < -0.021))
              thin(
                B,
                f,
                x,
                w,
                a,
                a + q - 0.008,
                0.4,
                h + r * 0.44 + 0.06,
                h + r * 0.44 + 0.06 + t2,
                z + 0.06,
                z + 0.22 + R() * 0.04,
                hex(pick(R, ['#d94f4a', '#2f7f9e', '#f0b43c', '#4b8f5a', '#7a4f8f', '#f3ead6', '#2b3f63'])),
                MAT.GLOSS,
              );
            a += q;
          }
        }
      }
      for (const e of [-1, 1])
        for (let f = 0; f < 2; f++) thin(B, f, x, w, e > 0 ? 0.41 : -0.47, e > 0 ? 0.47 : -0.41, 0.45, h, h + 1.36, z - 0.42, z + 0.29, wd, MAT.SOIL);
    } else if (t === 1) {
      // armchair
      const c = hex('#d9574a'),
        d = shade(c, 0.8);
      S(0.42, 0.08, 0.44, -0.36, 0.38, c);
      S(0.34, 0.42, 0.54, -0.14, 0.38, shade(c, 1.14));
      S(0.42, 0.4, 1.05, -0.42, -0.18, d);
      for (const e of [-1, 1])
        for (let f = 0; f < 2; f++) thin(B, f, x, w, e > 0 ? 0.3 : -0.46, e > 0 ? 0.46 : -0.3, 0.42, h + 0.08, h + 0.7, z - 0.38, z + 0.38, d, 0);
      S(0.2, 0.54, 0.8, -0.22, -0.06, '#ffd98a');
    } else if (t === 2) {
      // table with a plant
      S(0.44, 0.62, 0.72, -0.4, 0.4, wl, MAT.SOIL);
      for (const zz of [-0.34, 0.26])
        for (const e of [-1, 1])
          for (let f = 0; f < 2; f++) thin(B, f, x, w, e > 0 ? 0.32 : -0.4, e > 0 ? 0.4 : -0.32, 0.4, h, h + 0.62, z + zz, z + zz + 0.08, wd, 0);
      S(0.13, 0.72, 0.94, -0.13, 0.13, '#e58a5a');
      puff(B, R, x, h + 1.12, z, w, 0.24, 34, 0.15, ['#4f9a4a', '#6ab45a', '#3f8542'].map(hex), MAT.LEAF, 0.2);
    } else {
      // stove
      S(0.36, 0.06, 0.92, -0.34, 0.3, '#33363f', MAT.GLOSS);
      S(0.4, 0.9, 0.98, -0.38, 0.34, '#454955', MAT.GLOSS);
      S(0.1, 0.96, 1.62, -0.22, -0.02, '#33363f', MAT.GLOSS);
      for (let f = 0; f < 2; f++) {
        thin(B, f, x, w, 0.03, 0.25, 0.22, h + 0.3, h + 0.66, z + 0.29, z + 0.318, hex('#ff8a2e'), MAT.GLOW, 0, 0.8);
        thin(B, f, x, w, -0.25, -0.03, 0.22, h + 0.3, h + 0.66, z + 0.29, z + 0.318, hex('#ffb347'), MAT.GLOW, 0, 0.8);
      }
      S(0.13, 0.98, 1.16, 0.02, 0.24, '#5fb3b3', MAT.GLOSS);
    }
  },
};

function sprinkle(B, R, x, z, w, h, cell) {
  // small things you walk through
  const P = PAL[w];
  for (let i = 0; i < 5; i++)
    for (let f = 0; f < 2; f++) {
      const s = 0.14 + 0.22 * R(),
        t = 0.12 + 0.2 * R(),
        [a, b] = side(R, 0.49, s),
        zz = z - 0.49 + R() * (0.98 - t);
      thin(B, f, x, w, a, b, 0.49, h - 0.03, h + 0.012 + 0.014 * R(), zz, zz + t, pick(R, P.alt), P.mat);
    }
  if (w === 0) {
    if (R() < 0.35)
      for (let f = 0; f < 2; f++) {
        const s = 0.2 + 0.16 * R(),
          [a, b] = side(R, 0.46, s),
          zz = z - 0.4 + R() * 0.5;
        thin(B, f, x, w, a, b, 0.4, h, h + 0.07, zz, zz + s, P.alt[0], MAT.SNOW);
        thin(B, f, x, w, a + 0.04, b - 0.05, 0.32, h + 0.06, h + 0.12, zz + 0.04, zz + s - 0.05, P.alt[0], MAT.SNOW);
      }
    return;
  }
  const n = w === 1 ? 7 : w === 2 ? 5 : 3;
  for (let i = 0; i < n; i++)
    for (let f = 0; f < 2; f++) {
      const s = 0.028 + 0.02 * R(),
        [a, b] = side(R, 0.46, s),
        zz = z - 0.46 + R() * 0.9,
        t = w === 2 ? 0.12 + 0.16 * R() : 0.07 + 0.13 * R();
      thin(
        B,
        f,
        x,
        w,
        a,
        b,
        0.03 + 0.3 * R(),
        h,
        h + t,
        zz,
        zz + s,
        shade(pick(R, w === 3 ? ['#a8602c', '#8a7a35'].map(hex) : P.alt), 0.92),
        MAT.LEAF,
        0.5,
      );
    }
  if (w === 1 && R() < 0.5)
    for (let f = 0; f < 2; f++) {
      const [a] = side(R, 0.4, 0.1),
        zz = z - 0.35 + R() * 0.7,
        q = 0.13 + 0.1 * R(),
        c = pick(R, ['#ff7f9e', '#ffffff', '#ffd23f', '#c78bff', '#ff5a5a'].map(hex));
      thin(B, f, x, w, a + 0.035, a + 0.06, 0.16, h, h + q, zz + 0.035, zz + 0.06, hex('#4c8b3a'), MAT.LEAF, 0.6);
      thin(B, f, x, w, a, a + 0.095, 0.16, h + q, h + q + 0.05, zz, zz + 0.095, c, MAT.LEAF, 0.6);
      thin(B, f, x, w, a + 0.03, a + 0.065, 0.16, h + q + 0.045, h + q + 0.065, zz + 0.03, zz + 0.065, hex('#ffd23f'), MAT.LEAF, 0.6);
    }
  if (w === 2 && R() < 0.28)
    for (let f = 0; f < 2; f++)
      for (let k = 0; k < 4; k++) {
        const [a, b] = side(R, 0.42, 0.035),
          zz = z - 0.35 + R() * 0.7,
          q = 0.26 + 0.14 * R();
        thin(B, f, x, w, a, b, 0.12, h, h + q, zz, zz + 0.035, hex('#d9a63c'), MAT.LEAF, 0.9);
        thin(B, f, x, w, a - 0.012, b + 0.012, 0.12, h + q, h + q + 0.1, zz - 0.012, zz + 0.047, hex('#f4d06a'), MAT.LEAF, 0.9);
      }
  if (w === 3 && R() < 0.7)
    for (let k = 0; k < 3; k++)
      for (let f = 0; f < 2; f++) {
        const s = 0.07 + 0.05 * R(),
          [a, b] = side(R, 0.45, s),
          zz = z - 0.42 + R() * 0.8;
        thin(
          B,
          f,
          x,
          w,
          a,
          b,
          0.2,
          h,
          h + 0.03 + 0.03 * R(),
          zz,
          zz + s,
          pick(R, ['#e0562b', '#f0a53a', '#c43a28', '#f3c04e'].map(hex)),
          MAT.LEAF,
          0.15,
        );
      }
}

function buildWorld(L, seed) {
  const B = new Boxes(9000),
    at = [],
    land = (x, z) => {
      if (x < 0 || z < 0 || x >= L.X || z >= L.Z) return false;
      for (let w = 0; w < 4; w++) if (L.ground[cellAt(L, x, z, w)] !== VOID) return true;
      return false;
    };
  const depth = (x, z) => {
    let d = 1;
    for (; d < 4; d++) {
      for (let i = -d; i <= d; i++) if (!land(x + i, z - d) || !land(x + i, z + d) || !land(x - d, z + i) || !land(x + d, z + i)) return d;
    }
    return d;
  };
  const G = (x, z, w) => (x < 0 || z < 0 || x >= L.X || z >= L.Z ? VOID : L.ground[cellAt(L, x, z, w)]);
  for (let w = 0; w < 4; w++) {
    at[w] = [];
    for (let x = 0; x < L.X; x++) {
      const first = B.n;
      for (let z = 0; z < L.Z; z++) {
        const c = cellAt(L, x, z, w),
          h = L.ground[c];
        if (h === VOID) continue;
        const R = rng(c * 7919 + seed * 104729 + 17),
          P = PAL[w],
          k = L.kind[c],
          even = (x + z + w) & 1,
          dp = depth(x, z);
        const bot = -(0.55 + 0.95 * (dp - 1) + R() * 0.7 + ((x * 3 + z * 5 + w * 2) % 3) * 0.14),
          wet = k === K.WATER || k === K.ICE,
          topY = wet ? h - 1 : h,
          lid = wet ? 0.1 : k === K.FLOOR || k === K.SHELF ? 0.12 : w === 0 ? 0.2 : 0.15;
        /* the ground itself, hanging in the air */
        B.add(x - 0.5, x + 0.5, bot, topY - lid, z - 0.5, z + 0.5, w - 0.5, w + 0.5, P.soil, MAT.SOIL);
        for (let i = 0; i < 2 + (dp > 1 ? 1 : 0); i++) {
          const r = 0.4 - i * 0.12,
            d = (R() - 0.5) * 0.16;
          B.add(
            x + d - r,
            x + d + r,
            bot - 0.35 - i * 0.34 - R() * 0.2,
            bot + 0.02,
            z - r,
            z + r,
            w - r,
            w + r,
            shade(P.soil, 0.92 - i * 0.08),
            MAT.SOIL,
          );
        }
        if (R() < 0.35 && !wet) {
          const r = 0.16 + 0.12 * R(),
            y = topY - 0.5 - R() * 0.8;
          B.add(x - 0.52, x + 0.52, y, y + r, z - r, z + r, w - 0.52, w + 0.52, P.rock, MAT.SOIL);
        }
        const planks = () => {
          for (let i = 0; i < 4; i++)
            B.add(
              x - 0.5,
              x + 0.5,
              h - 0.12,
              h - 0.004 - 0.008 * R(),
              z - 0.5 + i * 0.25,
              z - 0.262 + i * 0.25,
              w - 0.5,
              w + 0.5,
              shade(hex('#b98455'), 0.86 + 0.28 * R()),
              MAT.SOIL,
            );
        };
        if (k === K.WATER) {
          B.add(x - 0.5, x + 0.5, h - 1.1, h - 1.02, z - 0.5, z + 0.5, w - 0.5, w + 0.5, shade(P.water, 0.5), MAT.SOIL);
          B.add(x - 0.5, x + 0.5, h - 1.02, h - 0.3, z - 0.5, z + 0.5, w - 0.5, w + 0.5, P.water, MAT.WATER);
          if (w === 3 && R() < 0.6)
            for (let f = 0; f < 2; f++) {
              const s = 0.1,
                [a, b] = side(R, 0.4, s),
                zz = z - 0.3 + R() * 0.5;
              thin(B, f, x, w, a, b, 0.2, h - 0.31, h - 0.27, zz, zz + s, pick(R, ['#e0562b', '#f0a53a'].map(hex)), MAT.LEAF, 0.3);
            }
          if (w === 1 && R() < 0.4)
            for (let f = 0; f < 2; f++) {
              const s = 0.24,
                [a, b] = side(R, 0.42, s),
                zz = z - 0.3 + R() * 0.4;
              thin(B, f, x, w, a, b, 0.3, h - 0.31, h - 0.27, zz, zz + s, hex('#5fb45a'), MAT.LEAF, 0.12);
              if (R() < 0.6) thin(B, f, x, w, a + 0.07, b - 0.07, 0.2, h - 0.28, h - 0.18, zz + 0.07, zz + s - 0.07, hex('#ffd1e0'), MAT.LEAF, 0.12);
            }
        } else if (k === K.ICE) {
          B.add(x - 0.5, x + 0.5, h - 1.1, h - 0.02, z - 0.5, z + 0.5, w - 0.5, w + 0.5, hex('#a5cfe6'), MAT.ICE);
          if (R() < 0.5)
            for (let f = 0; f < 2; f++) {
              const s = 0.2 + 0.2 * R(),
                [a, b] = side(R, 0.49, s),
                zz = z - 0.45 + R() * 0.6;
              thin(B, f, x, w, a, b, 0.45, h - 0.04, h + 0.015, zz, zz + s * 0.7, P.alt[0], MAT.SNOW);
            }
        } else if (k === K.FLOOR || k === K.SHELF) {
          planks();
          if (k === K.SHELF) DECOR.shelf(B, R, x, z, w, h);
          else if (c === L.cat) {
            B.add(x - 0.44, x + 0.44, h - 0.01, h + 0.022, z - 0.44, z + 0.44, w - 0.44, w + 0.44, hex('#d9574a'), MAT.MATTE);
            B.add(x - 0.36, x + 0.36, h + 0.01, h + 0.03, z - 0.36, z + 0.36, w - 0.36, w + 0.36, hex('#fff0d6'), MAT.MATTE);
            B.add(x - 0.28, x + 0.28, h + 0.01, h + 0.036, z - 0.28, z + 0.28, w - 0.28, w + 0.28, hex('#2c7f86'), MAT.MATTE);
          }
        } else {
          const t = h === 0 && w === 2 ? hex(even ? '#c99a63' : '#bf8f59') : P.top[even],
            th = lid;
          B.add(x - 0.5, x + 0.5, h - th, h, z - 0.5, z + 0.5, w - 0.5, w + 0.5, shade(t, 0.985 + 0.03 * R()), P.mat);
          /* grass or snow spilling over the edges */
          const drip = (dx, dz, dw) => {
            if (G(x + dx, z + dz, w + dw) >= h) return;
            for (let i = 0; i < 4; i++) {
              const d = 0.06 + 0.2 * R(),
                a = -0.5 + i * 0.25 + R() * 0.06,
                b = a + 0.16 + R() * 0.08,
                y0 = h - th - d,
                y1 = h - th + 0.04,
                cc = shade(t, 0.93 + 0.06 * R());
              if (dz)
                for (let f = 0; f < 2; f++) thin(B, f, x, w, a, b, 0.5, y0, y1, z + (dz > 0 ? 0.49 : -0.53), z + (dz > 0 ? 0.53 : -0.49), cc, P.mat);
              else if (dx) B.add(x + (dx > 0 ? 0.49 : -0.53), x + (dx > 0 ? 0.53 : -0.49), y0, y1, z + a, z + b, w - 0.5, w + 0.5, cc, P.mat);
              else B.add(x - 0.5, x + 0.5, y0, y1, z + a, z + b, w + (dw > 0 ? 0.49 : -0.53), w + (dw > 0 ? 0.53 : -0.49), cc, P.mat);
            }
          };
          drip(0, 1, 0);
          drip(1, 0, 0);
          drip(-1, 0, 0);
          drip(0, 0, 1);
          drip(0, 0, -1);
          if (k === K.WALL) DECOR.wall(B, R, x, z, w, h);
          else if (k === K.TREE) DECOR.tree(B, R, x, z, w, h);
          else if (k === K.HOUSE) DECOR.house(B, R, x, z, w, h, L);
          else if (L.plate[c] < 0 && L.gate[c] < 0) sprinkle(B, R, x, z, w, h, c);
        }
      }
      at[w][x] = [first, B.n - first];
    }
  }
  return { boxes: B, at };
}

/* Which slabs of the world can the current slice touch? Everything else is not even sent. */
function worldDraws(store, at, X, px, pw, cos, sin, reach) {
  const out = [],
    sn = Math.abs(sin),
    cs = Math.abs(cos),
    whole = w => [at[w][0][0], at[w][X - 1][0] + at[w][X - 1][1] - at[w][0][0]];
  const span = sn < 1e-3 ? 1 : Math.ceil(reach * sn) + 1,
    base = Math.round(pw);
  for (let i = -span; i <= span; i++) {
    const wi = base + i,
      w = ((wi % 4) + 4) % 4;
    let first, count;
    if (cs < 1e-3) {
      const a = Math.max(0, Math.round(px) - 1),
        b = Math.min(X - 1, Math.round(px) + 1);
      first = at[w][a][0];
      count = at[w][b][0] + at[w][b][1] - first;
    } else [first, count] = whole(w);
    if (count) out.push({ s: store, first, count, w: wi - w });
  }
  return out;
}
