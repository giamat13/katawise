/* ---------------------------------------------------------------
   World. Puts the models from Blender (models.js) together into floating islands.
   One cell is one unit, x goes right, z goes down the map, and the grass is at y = 0.
   --------------------------------------------------------------- */
const MODELS = Object.fromEntries(
  Object.entries(SHAPES).map(([name, packed]) => {
    const b = Uint8Array.from(atob(packed), c => c.charCodeAt(0)).buffer,
      [n, m] = new Uint16Array(b, 0, 2),
      tri = 4 + n * 6,
      nor = tri + m * 2;
    return [
      name,
      { n, p: new Int16Array(b, 4, n * 3), i: new Uint16Array(b, tri, m), q: new Int8Array(b, nor, n * 3), c: new Uint8Array(b, nor + n * 3, n) },
    ];
  }),
);
const HIGH = 0.55; // how far high ground stands over the rest
const TINT = ['#ff4d5e', '#3f8cff', '#ffc62e', '#35c26b'].map(hex); // r b y g
const PAIR = ['#c07bff', '#ff9d3f', '#4fe3e0', '#ffffff'].map(hex); // @1 to @4

/* Copies of models as one mesh. parts: [model, place, colour]
   place: { x, y, z, ry, rx, rz, s } where s is a number or [sx, sy, sz]
   colour: { tint, glow, k }: the colour of its tinted paints, whether they shine, and how light the whole copy is
   look: paints that replace those in PAINT: a colour, or [colour, material] */
const placed = ({ x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1 }) => M4.trs(x, y, z, ry, rx, rz, ...(s.length ? s : [s, s, s]));
function bake(parts, look = {}) {
  let n = 0,
    m = 0;
  for (const [name] of parts) {
    n += MODELS[name].n;
    m += MODELS[name].i.length;
  }
  const v = new ArrayBuffer(n * VERTEX),
    F = new Float32Array(v),
    S = new Int8Array(v),
    U = new Uint8Array(v),
    i = new Uint32Array(m);
  const paints = PAINT.map(([name, c, mat, sway, glow]) => {
    const own = [look[name] || c].flat();
    return { tinted: name.startsWith('tint'), c: hex(own[0]), mat: own[1] ?? mat, sway: sway * 255, glow: glow * 255 };
  });
  let at = 0,
    to = 0;
  parts.forEach(([name, place, { tint, glow, k = 1 } = {}], part) => {
    const M = MODELS[name],
      t = placed(place),
      len = [0, 4, 8].map(c => t[c] ** 2 + t[c + 1] ** 2 + t[c + 2] ** 2);
    for (const j of M.i) i[to++] = at + j;
    for (let a = 0; a < M.n; a++, at++) {
      const [x, y, z] = [M.p[a * 3] / 4096, M.p[a * 3 + 1] / 4096, M.p[a * 3 + 2] / 4096],
        q = [M.q[a * 3] / len[0], M.q[a * 3 + 1] / len[1], M.q[a * 3 + 2] / len[2]],
        w = [0, 1, 2].map(r => t[r] * q[0] + t[4 + r] * q[1] + t[8 + r] * q[2]),
        l = Math.hypot(...w) || 1,
        f = at * 6,
        u = at * VERTEX,
        paint = paints[M.c[a]],
        c = shade(paint.tinted && tint ? tint : paint.c, k);
      for (let r = 0; r < 3; r++) {
        F[f + r] = t[r] * x + t[4 + r] * y + t[8 + r] * z + t[12 + r];
        S[u + 12 + r] = (w[r] / l) * 127;
        U[u + 16 + r] = c[r];
      }
      U[u + 19] = 255;
      U[u + 20] = paint.tinted && glow ? MAT.GLOW : paint.mat;
      U[u + 21] = paint.sway;
      U[u + 22] = part * 97;
      U[u + 23] = paint.tinted && glow !== undefined ? glow * 255 : paint.glow;
    }
  });
  return { v, i };
}

/* How each world looks: two colours of ground, soil, rock, two of leaves, and what grows on its rocks */
const LOOKS = {
  gates: ['#8fcb58', '#74b045', '#8a6248', '#96908a', '#5fae4a', '#86cc5a', 'tree0 tree1 boulder0 bush0 boulder1'],
  bridges: ['#7ecb8c', '#5fae74', '#7d6558', '#8d969c', '#3f9a72', '#63bd8b', 'pine0 pine1 boulder0 boulder2 bush1'],
  heavy: ['#e2b04e', '#c8923a', '#75493a', '#8b7a74', '#d8642f', '#f09a3c', 'tree0 tree1 boulder1 boulder0 bush0'],
  beams: ['#a79be0', '#8b7dcb', '#4d4473', '#6d648f', '#7a6ad0', '#a897ee', 'gem0 gem1 boulder0 boulder1 pine1'],
  blink: ['#f4b6c4', '#e196ab', '#7d4a5d', '#99808c', '#ff9fc0', '#ffd0de', 'tree0 tree1 bush0 boulder2 boulder0'],
  arrows: ['#cdd46c', '#b2b951', '#86673f', '#a0927c', '#8fa53d', '#b7c95a', 'bush0 bush1 boulder0 boulder2 tree1'],
  pads: ['#86bfa9', '#69a592', '#4e4a60', '#6f6c85', '#4f9f86', '#7cc4a8', 'shroom0 shroom1 boulder2 gem1 bush1'],
  mirrors: ['#e9e3d4', '#d3ccb9', '#a1977f', '#b9b2a4', '#5f9a6a', '#83bb84', 'column0 column1 bush0 pine0 boulder2'],
  heights: ['#8bc46c', '#6aa551', '#6f6a66', '#8e9196', '#3f8a5c', '#66ae76', 'pine0 boulder1 pine1 boulder0 boulder2'],
  clouds: ['#eef6fb', '#cfe2ef', '#7485ab', '#93a2bf', '#5f93ac', '#e8f4fa', 'pine0 pine1 boulder0 gem1 boulder2'],
  levers: ['#d09a6d', '#b67f52', '#6c4534', '#8d6a58', '#7f9c4c', '#a4bd62', 'boulder0 boulder1 column1 bush1 cactus1'],
  sand: ['#f2d28b', '#e2bb6b', '#c08950', '#cda274', '#5f9d5c', '#7fba6b', 'cactus0 cactus1 boulder0 boulder2 cactus0'],
  eyes: ['#57a59f', '#418a87', '#2f4a57', '#526c78', '#3f8f94', '#64b9b2', 'shroom1 shroom0 gem0 boulder0 boulder1'],
};
const SNOWY = new Set(['clouds']);
function lookOf(world) {
  const names = Object.keys(LOOKS),
    sum = [...world].reduce((n, c) => n * 31 + c.charCodeAt(0), 7),
    L = LOOKS[world] || LOOKS[names[Math.abs(sum) % names.length]],
    [grass, grass2, soil, rock, leaf, leaf2, on] = L;
  const css = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const snow = SNOWY.has(world);
  return {
    grass: snow ? [grass, MAT.SNOW] : grass,
    grass2: snow ? [grass2, MAT.SNOW] : grass2,
    soil,
    rock,
    leaf,
    leaf2,
    brick: css(mixc(hex(rock), [255, 246, 230], 0.28)),
    blade: css(mixc(hex(grass), [255, 255, 235], 0.3)),
    cap: css(mixc(hex(grass2), [255, 60, 90], 0.8)),
    gem: css(mixc(hex(leaf2), [150, 235, 255], 0.65)),
    on: on.split(' '),
  };
}

const cellX = (L, c) => (c % L.w) - (L.w - 1) / 2;
const cellZ = (L, c) => Math.floor(c / L.w) - (L.h - 1) / 2;
const ABROAD = new Set(['sky', 'track', 'bridge']); // nothing under these
const TOWARD = { D: 0, R: Math.PI / 2, U: Math.PI, L: -Math.PI / 2 }; // turns a front (+z) this way
const ALONG = { R: 0, U: Math.PI / 2, L: Math.PI, D: -Math.PI / 2 }; // turns a +x this way
const hash = s => [...s].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 17);

/* Everything on an island that never moves, as parts for bake, and the gates and bridges, which do.
   face: how far the camera is turned, because on a tall screen a wide island is looked at from its side */
function buildIsland(L, look, face) {
  const R = rng(hash(L.id)),
    parts = [],
    doors = [],
    walks = c => FLOOR.has(L.cells[c]?.k) || L.cells[c]?.k === 'track',
    stops = new Set(L.lamps.map(l => beamWay(L, l, [], () => false).end));
  const around = c => 'URDL'.split('').map(d => next(L, c, d));
  // rock that touches nothing is left out, so that the island gets a nicer outline
  const kept = L.cells.map((cell, c) => {
    if (cell.k !== 'rock' || stops.has(c)) return true;
    const x = c % L.w,
      y = Math.floor(c / L.w);
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) if (L.cells[(y + j) * L.w + x + i] && x + i >= 0 && x + i < L.w && walks((y + j) * L.w + x + i)) return true;
    return false;
  });
  const land = c => c >= 0 && kept[c] && !ABROAD.has(L.cells[c].k);
  const far = L.cells.map((_, c) => (land(c) ? 99 : 0));
  for (let turn = 0; turn < 6; turn++)
    L.cells.forEach((_, c) => far[c] && (far[c] = Math.min(far[c], 1 + Math.min(...around(c).map(q => (q < 0 ? 0 : far[q]))))));
  let lights = 0;

  L.cells.forEach((cell, c) => {
    const x = cellX(L, c),
      z = cellZ(L, c),
      y = cell.high ? HIGH : 0,
      put = (name, o, colour) => parts.push([name, { ...o, x: x + (o.x || 0), y: y + (o.y || 0), z: z + (o.z || 0) }, colour]),
      corner = (a, b) => ({ x: a * Math.cos(face) + b * Math.sin(face), z: b * Math.cos(face) - a * Math.sin(face) });
    if (cell.k === 'track') return void parts.push(['dot', { x, y: -0.12, z, s: 0.8 }]);
    if (land(c)) {
      const k = ((c % L.w) + Math.floor(c / L.w)) % 2 ? 0.93 : 1;
      put('tile', { ry: ((R() * 4) | 0) * (Math.PI / 2) }, { k: (k + R() * 0.03) * (cell.high ? 1.05 : 1) });
      parts.push(['soil', { x, z }]);
      if (cell.high) put('soil', {});
      const deep = 0.45 + 0.5 * far[c] + R() * 0.55;
      parts.push([`crag${(R() * 4) | 0}`, { x, z, y: -0.86, ry: ((R() * 4) | 0) * (Math.PI / 2), s: [1, deep, 1] }, { k: 0.9 + R() * 0.2 }]);
      'URDL'.split('').forEach(d => {
        const q = next(L, c, d);
        if (cell.high && !(q >= 0 && L.cells[q].high && land(q)))
          parts.push([`wall${(R() * 2) | 0}`, { x, z, ry: TOWARD[d] }, { k: 0.95 + R() * 0.1 }]);
        if (!land(q)) parts.push([`edge${(R() * 3) | 0}`, { x, z, ry: TOWARD[d] }]);
      });
    }
    const shut = d => {
      const q = next(L, c, d);
      return q >= 0 && !['sky', 'track'].includes(L.cells[q].k) && !walks(q);
    };
    switch (cell.k) {
      case 'rock': {
        if (!kept[c]) return;
        // something tall must not hide a cell that matters
        const behind = walks(next(L, c, face ? 'L' : 'U')),
          low = look.on.filter(n => !behind || !/tree|pine|column0|cactus0|shroom0/.test(n)),
          what = pick(R, low.length ? low : ['boulder2']),
          big = 0.92 + R() * 0.2;
        put(
          what,
          { x: (R() - 0.5) * 0.08, z: (R() - 0.5) * 0.08, ry: R() * 6.28, s: [big, big * (0.92 + R() * 0.2), big] },
          { k: 0.93 + R() * 0.14 },
        );
        if (/boulder|bush|gem|column1/.test(what) && lights < 3 && R() < 0.35) {
          lights++;
          put('lantern', corner(-0.39, 0.39));
        }
        break;
      }
      case 'start':
        put('start', { ry: face }, { tint: hex('#ff8f66') });
        break;
      case 'exit':
        put('arch', { ry: face + 0.16 });
        put('portal', { ry: face + 0.16 });
        break;
      case 'lamp':
        put('lamp', { ry: ALONG[cell.d] });
        break;
      case 'mirror':
        put('mirror', { ry: cell.lean === '/' ? Math.PI / 4 : -Math.PI / 4 });
        break;
      case 'plate':
        put(cell.need > 1 ? 'plate2' : 'plate', {});
        if (cell.hold === Infinity) put('lever', { ...corner(0.33, -0.33), y: 0.04, ry: face });
        break;
      case 'arrow':
        put('arrow', { ry: ALONG[cell.d] }, { tint: hex('#ff7a59') });
        break;
      case 'pad':
        put('ring', {}, { tint: PAIR[cell.n - 1] });
        break;
      case 'gate': {
        const tint = TINT[cell.c];
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ])
          put('post', { x: a * 0.42, z: b * 0.42 }, { tint });
        const bars = [];
        for (const d of 'URDL')
          if (!shut(d)) {
            const a = TOWARD[d];
            bars.push(['bars', { x: Math.sin(a) * 0.42, z: Math.cos(a) * 0.42, ry: a }, { tint }]);
            bars.push([`mark${cell.c}`, { x: Math.sin(a) * 0.45, z: Math.cos(a) * 0.45, y: 0.33, ry: a, rx: Math.PI / 2, s: 1.15 }]);
          }
        doors.push({ x, y, z, at: c, c: cell.c, parts: bars });
        break;
      }
      case 'bridge': {
        const tint = TINT[cell.c],
          over = (a, b) => walks(next(L, c, a)) + walks(next(L, c, b)),
          ry = over('U', 'D') > over('L', 'R') ? Math.PI / 2 : 0;
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ])
          put('stub', { x: a * 0.46, z: b * 0.46, y: -0.05 }, { tint });
        doors.push({
          x,
          y,
          z,
          at: c,
          c: cell.c,
          bridge: true,
          parts: [
            ['deck', { ry }, { tint }],
            [`mark${cell.c}`, { y: -0.012, ry: face, s: 1.3 }],
          ],
        });
        break;
      }
      case 'floor':
        if (R() < 0.6) {
          const a = R() < 0.5 ? -1 : 1,
            b = R() < 0.5 ? -1 : 1,
            what = pick(R, ['tuft0', 'tuft0', 'tuft1', 'flower0', 'flower1', 'pebble']);
          put(what, { x: a * (0.3 + R() * 0.1), z: b * (0.3 + R() * 0.1), ry: R() * 6.28, s: 0.9 + R() * 0.4 }, { k: 0.95 + R() * 0.1 });
        }
    }
  });
  look.petal = ['#ffffff', '#ffd84a', '#ff9db5', '#b9a3ff', '#ffb37a'][(R() * 5) | 0];
  return { parts, doors };
}

/* Small islets and banks of mist around the island, far below */
function buildAround(L, look) {
  const R = rng(hash(L.id) ^ 77),
    isles = [],
    size = Math.max(L.w, L.h) / 2;
  for (let n = 0; n < 6; n++) {
    const a = (n / 6) * 6.28 + R() * 0.7,
      far = size + 3.4 + R() * 3.5,
      x = Math.sin(a) * far * 1.25,
      z = Math.cos(a) * far * 0.9,
      y = -2.6 - R() * 3.2,
      s = 0.8 + R() * 0.8;
    const cells = [
      [0, 0],
      [1, 0],
      [0, 1],
    ].slice(0, 1 + ((R() * 3) | 0));
    cells.forEach(([i, j], q) => {
      const o = { x: x + i * s, y, z: z + j * s };
      isles.push(['tile', { ...o, s }], ['soil', { ...o, s }], [`crag${(R() * 4) | 0}`, { ...o, y: y - 0.86 * s, s: [s, s * (0.9 + R()), s] }]);
      for (const d of 'RDL') isles.push([`edge${(R() * 3) | 0}`, { ...o, ry: TOWARD[d], s }]);
      if (!q || R() < 0.5) isles.push([pick(R, look.on), { ...o, ry: R() * 6.28, s: s * 0.95 }]);
    });
  }
  const mist = Array.from({ length: 9 }, (_, n) => ({ a: (n / 9) * 6.28 + R(), far: size + 1.5 + R() * 9, y: -8.6 - R() * 3, s: 1.2 + R() * 1.6 }));
  return { isles, mist };
}
