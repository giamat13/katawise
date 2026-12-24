/* ---------------------------------------------------------------
   Rules. The world is a grid of X × Z × 4, and every cell has a height.
   The fourth axis (w) is the seasons and it wraps: after autumn comes winter.
   The player always sees a slice: (x, z) of one season, or, after a turn,
   (w, z) of one column x, with all the seasons side by side.
   This file knows nothing about drawing, so the solver can use it too.
   --------------------------------------------------------------- */
const SEASONS = 4; // 0 winter, 1 spring, 2 summer, 3 autumn
const K = { GROUND: 0, WALL: 1, TREE: 2, WATER: 3, ICE: 4, HOUSE: 5, FLOOR: 6, SHELF: 7 };
const VOID = -9;

function parseLevel(def) {
  const rows = def.maps.map(m =>
    m
      .trim()
      .split('\n')
      .map(r => r.trim().split(/\s+/)),
  );
  const Z = rows[0].length,
    X = rows[0][0].length,
    n = X * Z * SEASONS;
  const L = {
    def,
    X,
    Z,
    n,
    top: new Int8Array(n).fill(VOID),
    kind: new Uint8Array(n),
    plate: new Int8Array(n).fill(-1),
    gate: new Int8Array(n).fill(-1),
    ground: new Int8Array(n).fill(VOID),
    crates: [],
    hero: -1,
    cat: -1,
    yarn: -1,
    heroTurn: def.turn || 0,
    plates: [[], [], []],
  };
  for (let w = 0; w < SEASONS; w++)
    for (let z = 0; z < Z; z++) {
      if (rows[w].length !== Z || rows[w][z].length !== X) throw new Error(def.id + ': bad row w' + w + ' z' + z + ' len ' + rows[w][z].length);
      for (let x = 0; x < X; x++) {
        const tok = rows[w][z][x],
          c = x + X * (z + Z * w);
        if (tok === '.') continue;
        const m = /^(\d?)(.*)$/.exec(tok),
          h = m[1] === '' ? 1 : +m[1];
        L.ground[c] = h;
        L.top[c] = h;
        for (const ch of m[2]) {
          if (ch === '#') {
            L.kind[c] = K.WALL;
            L.top[c] = h + 7;
          } // nobody climbs hedges, trees or houses
          else if (ch === 'T') {
            L.kind[c] = K.TREE;
            L.top[c] = h + 7;
          } else if (ch === 'M') {
            L.kind[c] = K.HOUSE;
            L.top[c] = h + 7;
          } else if (ch === 'S') {
            L.kind[c] = K.SHELF;
            L.top[c] = h + 7;
          } else if (ch === '~') {
            L.kind[c] = K.WATER;
            L.top[c] = h - 1;
          } else if (ch === '*') L.kind[c] = K.ICE;
          else if (ch === '=') L.kind[c] = K.FLOOR;
          else if (ch === 'o') L.crates.push(c);
          else if (ch === 'H') L.hero = c;
          else if (ch === 'K') L.cat = c;
          else if (ch === 'Y') L.yarn = c;
          else if (ch === 'a' || ch === 'b' || ch === 'c') {
            const k = ch.charCodeAt(0) - 97;
            L.plate[c] = k;
            L.plates[k].push(c);
          } else if (ch === 'A' || ch === 'B' || ch === 'C') L.gate[c] = ch.charCodeAt(0) - 65;
          else throw new Error(def.id + ': unknown symbol ' + ch);
        }
      }
    }
  return L;
}

const cellX = (L, c) => c % L.X;
const cellZ = (L, c) => ((c / L.X) | 0) % L.Z;
const cellW = (L, c) => (c / (L.X * L.Z)) | 0;
const cellAt = (L, x, z, w) => x + L.X * (z + L.Z * (((w % SEASONS) + SEASONS) % SEASONS));

function startState(L) {
  return { c: L.hero, r: L.heroTurn, yarn: false, crates: L.crates.slice(), cy: L.crates.map(c => L.top[c]) };
}

/* dir: 0 right (+u), 1 left (−u), 2 toward the viewer (+z), 3 away (−z) */
function neighbour(L, c, r, dir) {
  let x = cellX(L, c),
    z = cellZ(L, c),
    w = cellW(L, c);
  if (dir === 2) z++;
  else if (dir === 3) z--;
  else if (r === 0) x += dir === 0 ? 1 : -1;
  else w += dir === 0 ? 1 : -1;
  if (x < 0 || z < 0 || x >= L.X || z >= L.Z) return -1;
  return cellAt(L, x, z, w);
}

const countAt = (s, c) => {
  let n = 0;
  for (const k of s.crates) if (k === c) n++;
  return n;
};

function pressed(L, s, k) {
  const P = L.plates[k];
  if (!P.length) return false;
  for (const c of P) if (s.c !== c && !s.crates.includes(c)) return false;
  return true;
}
/* A gate that has somebody in it stays open, so nobody gets squashed. */
const gateShut = (L, s, c) => L.gate[c] >= 0 && s.c !== c && !s.crates.includes(c) && !pressed(L, s, L.gate[c]);

/* How tall a cell looks, which for hedges and trees is less than how tall they count. */
const looks = (L, c) => L.ground[c] + [0, 1.4, 2.2, -0.3, 0, 1.6, 0, 1.3][L.kind[c]];
function heroHeight(L, s) {
  return L.top[s.c] + countAt(s, s.c);
}

/* One step. Returns { s, ev } where ev says what happened, for the animation. */
function step(L, s, dir) {
  const H = heroHeight(L, s),
    c2 = neighbour(L, s.c, s.r, dir);
  if (c2 < 0 || L.top[c2] === VOID) return { s, ev: { type: 'bump', why: 'edge', dir } };
  if (gateShut(L, s, c2)) return { s, ev: { type: 'bump', why: 'gate', dir, to: c2 } };
  const n2 = countAt(s, c2);
  if (L.kind[c2] === K.WATER && n2 === 0) return { s, ev: { type: 'bump', why: 'water', dir, to: c2 } };
  const T = L.top[c2] + n2;
  if (n2 > 0 && T === H + 1) {
    const c3 = neighbour(L, c2, s.r, dir);
    if (c3 >= 0 && L.top[c3] !== VOID && !gateShut(L, s, c3) && c3 !== s.c && c3 !== L.cat && !(c3 === L.yarn && !s.yarn)) {
      const T3 = L.top[c3] + countAt(s, c3);
      if (T3 <= H) {
        let i = -1;
        s.crates.forEach((k, j) => {
          if (k === c2 && (i < 0 || s.cy[j] > s.cy[i])) i = j;
        });
        const t = { c: c2, r: s.r, yarn: s.yarn || c2 === L.yarn, crates: s.crates.slice(), cy: s.cy.slice() };
        t.crates[i] = c3;
        t.cy[i] = T3;
        return {
          s: t,
          ev: {
            type: 'push',
            dir,
            from: s.c,
            to: c2,
            h0: H,
            h1: H,
            crate: i,
            cfrom: c2,
            cto: c3,
            cy0: s.cy[i],
            cy1: T3,
            splash: L.kind[c3] === K.WATER && T3 === L.top[c3],
          },
        };
      }
    }
  }
  if (T - H > 1) return { s, ev: { type: 'bump', why: n2 ? 'crate' : 'wall', dir, to: c2 } };
  const t = { c: c2, r: s.r, yarn: s.yarn || c2 === L.yarn, crates: s.crates, cy: s.cy };
  return { s: t, ev: { type: 'walk', dir, from: s.c, to: c2, h0: H, h1: T } };
}
function turn(s) {
  return { c: s.c, r: 1 - s.r, yarn: s.yarn, crates: s.crates, cy: s.cy };
}
const act = (L, s, a) => (a === 4 ? { s: turn(s), ev: { type: 'turn' } } : step(L, s, a));

/* Breadth first search over the real rules. Shortest answer, or null if there is none. */
function stateKey(L, s, withYarn) {
  const cr = s.crates.length > 1 ? s.crates.slice().sort((a, b) => a - b) : s.crates;
  let k = 0;
  for (const c of cr) k = k * L.n + c;
  return ((k * L.n + s.c) * 2 + s.r) * 2 + (withYarn && s.yarn ? 1 : 0);
}
function solve(L, s0, opt) {
  const o = opt || {},
    needYarn = !!o.yarn,
    limit = o.limit || 400000;
  if (s0.c === L.cat && (!needYarn || s0.yarn)) return { path: [], states: 1 };
  const seen = new Set([stateKey(L, s0, needYarn)]),
    S = [s0],
    P = [-1],
    A = [-1];
  for (let q = 0; q < S.length; q++) {
    if (S.length > limit) return { path: null, states: S.length, gaveUp: true };
    for (let a = 0; a < 5; a++) {
      const t = act(L, S[q], a).s;
      if (t === S[q]) continue;
      const k = stateKey(L, t, needYarn);
      if (seen.has(k)) continue;
      seen.add(k);
      if (t.c === L.cat) {
        if (needYarn && !t.yarn) continue; // reaching the cat ends the level
        const path = [a];
        for (let i = q; P[i] >= 0; i = P[i]) path.push(A[i]);
        return { path: path.reverse(), states: S.length };
      }
      S.push(t);
      P.push(q);
      A.push(a);
    }
  }
  return { path: null, states: S.length };
}
