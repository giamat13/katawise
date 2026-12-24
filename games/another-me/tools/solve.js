/* Finds the shortest answer to an island: the fewest steps of all walks together.
   All bodies are searched at once, turn by turn. Body j only looks at the bodies before it, exactly as when it was
   recorded, so what comes out can be played walk after walk. rules.js has the last word: every answer is replayed there. */
const { load } = require('../../../tools/source')('another-me');
const R = load(['rules'], ['parse', 'next', 'cloudCell', 'whereIs', 'shines', 'beamWay', 'view', 'step', 'replay', 'FLOOR', 'GO']);
const MOVES = 'URDLW';
const GONE = 63, // where an echo that ended and can no longer matter is put, so that equal situations are searched once
  FAR = 99;

/* bodies: 1 is you alone, 2 is one echo and you... limit: give up on answers that are not shorter than this.
   Gives { par, answer, states }, or { par: 0 } when there is none, or { big: true } when the search grew over cap. */
function solve(L, bodies, { cap = 8e6, limit = Infinity } = {}) {
  const N = L.cells.length,
    P = L.period,
    K = bodies,
    last = K - 1;
  const places = [...L.cells.keys()].filter(i => R.FLOOR.has(L.cells[i].k)).concat(L.clouds.map((_, i) => N + i));
  const id = new Map(places.map((p, i) => [p, i]));
  if (places.length > 62) throw Error(`${places.length} cells to stand on, 62 at most`);
  if (P > 30) throw Error(`the clouds and beams only repeat after ${P} turns, 30 at most`);
  const cellAt = (i, t) => (places[i] < N ? places[i] : R.cloudCell(L.clouds[places[i] - N], t));

  // where every move leads, and whether it needs a shoulder to climb from
  const to = new Int8Array(P * 64 * 5).fill(-1),
    climb = new Uint8Array(P * 64 * 5);
  for (let t = 0; t < P; t++)
    for (let i = 0; i < places.length; i++) {
      const c = cellAt(i, t),
        from = L.cells[c],
        row = (t * 64 + i) * 5;
      to[row + 4] = i;
      for (let m = 0; m < 4; m++) {
        const q = R.next(L, c, MOVES[m]),
          cell = L.cells[q];
        if (!cell || (from.k === 'arrow' && from.d !== MOVES[m]) || (cell.k === 'arrow' && cell.d !== MOVES[m])) continue;
        const cloud = cell.k === 'track' ? L.clouds.findIndex(k => R.cloudCell(k, t + 1) === q) : -1;
        const place = cloud >= 0 ? N + cloud : cell.k === 'pad' ? cell.to : q;
        if (!id.has(place)) continue;
        to[row + m] = id.get(place);
        climb[row + m] = cell.high && !from.high ? 1 : 0;
      }
    }
  const exit = id.get(L.exit);

  // beams: the order of cells along each one, for every turn of the period
  const B = L.lamps.length,
    order = new Uint8Array(P * B * 64 + 1).fill(FAR),
    lit = new Uint8Array(P * B + 1),
    gates = [];
  L.lamps.forEach((lamp, b) => {
    const { way } = R.beamWay(L, lamp, [], () => false);
    const along = new Map();
    way.forEach((c, i) => !L.cells[c].high && !along.has(c) && along.set(c, i));
    gates.push([...along].filter(([c]) => L.cells[c].k === 'gate').map(([c, i]) => ({ i, c: L.cells[c].c })));
    for (let t = 0; t < P; t++) {
      lit[t * B + b] = R.shines(lamp, t) ? 1 : 0;
      for (let i = 0; i < places.length; i++) if (along.has(cellAt(i, t))) order[(t * B + b) * 64 + i] = along.get(cellAt(i, t));
    }
  });
  const colours = [0, 1, 2, 3].map(c => ({
    plates: L.plates.filter(p => p.c === c).map(p => ({ id: id.get(p.at), need: p.need, lever: -1, sand: -1, at: p.at })),
    eyes: L.eyes.filter(e => e.c === c).flatMap(e => L.lamps.flatMap((l, b) => (R.beamWay(L, l, [], () => false).end === e.at ? [b] : []))),
  }));
  // plates that remember: 3 bits for a lever (the first body that pressed it), 3 bits per body for sand (turns left)
  const levers = [],
    sands = [];
  let bits = 0;
  for (const p of L.plates) {
    const plate = colours[p.c].plates.find(q => q.at === p.at);
    if (p.hold === Infinity) (levers.push({ id: plate.id, bit: (plate.lever = bits) }), (bits += 3));
    else if (p.hold) (sands.push({ id: plate.id, bit: (plate.sand = bits), full: p.hold + 1 }), (bits += 3 * K));
  }
  if (bits > 20) throw Error('too many levers and hourglasses for the search');

  const door = new Uint8Array(64),
    matters = new Uint8Array(64);
  places.forEach((p, i) => {
    const cell = L.cells[p];
    if (cell && (cell.k === 'gate' || cell.k === 'bridge')) door[i] = cell.c + 1;
    matters[i] = !cell || door[i] || cell.k === 'plate' || (!cell.high && [...'URDL'].some(d => L.cells[R.next(L, p, d)]?.high)) ? 1 : 0;
    for (let t = 0; t < P * B; t++) if (order[t * 64 + i] < FAR) matters[i] = 1;
  });

  // the situations seen so far
  let size = 1 << 15,
    count = 0,
    lo = new Int32Array(size),
    hi = new Int32Array(size),
    from = new Int32Array(size),
    cost = new Uint16Array(size),
    by = new Uint8Array(size),
    table = new Int32Array(size * 2);
  const grow = a => {
    const b = new a.constructor(size);
    b.set(a);
    return b;
  };
  const spot = (a, b) => {
    let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b);
    h ^= h >>> 15;
    return Math.imul(h, 0x2c1b3c6d) >>> 7;
  };
  let now = [],
    later = [],
    turn = 0;
  const add = (a, b, price, parent, move) => {
    const mask = table.length - 1;
    let h = spot(a, b) & mask,
      s;
    while ((s = table[h])) {
      s--;
      if (lo[s] === a && hi[s] === b) {
        if (cost[s] <= turn + price) return;
        cost[s] = turn + price;
        from[s] = parent;
        by[s] = move;
        (price ? later : now).push(s);
        return;
      }
      h = (h + 1) & mask;
    }
    if (count === size) {
      size *= 2;
      [lo, hi, from, cost, by] = [lo, hi, from, cost, by].map(grow);
      table = new Int32Array(size * 2);
      for (let i = 0; i < count; i++) {
        let g = spot(lo[i], hi[i]) & (size * 2 - 1);
        while (table[g]) g = (g + 1) & (size * 2 - 1);
        table[g] = i + 1;
      }
      h = spot(a, b) & (size * 2 - 1);
      while (table[h]) h = (h + 1) & (size * 2 - 1);
    }
    table[h] = count + 1;
    lo[count] = a;
    hi[count] = b;
    from[count] = parent;
    cost[count] = turn + price;
    by[count] = move;
    (price ? later : now).push(count++);
  };

  const pos = new Int32Array(6);
  const isOn = (c, j, held, t) => {
    const { plates, eyes } = colours[c];
    for (let k = 0; k < plates.length; k++) {
      const p = plates[k];
      let here = 0;
      for (let i = 0; i <= j; i++) if (pos[i] === p.id) here++;
      if (here >= p.need) continue;
      if (p.lever >= 0 && ((held >>> p.lever) & 7) <= j) continue;
      if (p.sand >= 0 && (held >>> (p.sand + 3 * j)) & 7) continue;
      return false;
    }
    for (let k = 0; k < eyes.length; k++) {
      if (!lit[t * B + eyes[k]]) continue;
      let cut = false;
      for (let i = 0; i <= j; i++) if (order[(t * B + eyes[k]) * 64 + pos[i]] < FAR) cut = true;
      if (!cut) return false;
    }
    return true;
  };

  // hi: 3 bits whose move it is, 4 bits who has ended, 5 bits the turn in the period (P: nobody has moved yet), then what plates remember
  let start = 0,
    fresh = 0;
  for (let i = 0; i < K; i++) start |= id.get(L.start) << (6 * i);
  for (const l of levers) fresh |= K << l.bit;
  add(start, (P << 7) | (fresh << 12), 0, -1, 5);

  for (let head = 0; ; head++) {
    if (head === now.length) {
      [now, later] = [later, []];
      head = 0;
      turn++;
      if (!now.length || turn >= limit) return { par: 0, states: count };
    }
    if (count > cap) return { par: 0, big: true, states: count };
    const s = now[head];
    if (cost[s] !== turn || by[s] & 8) continue;
    by[s] |= 8;
    const a = lo[s],
      b = hi[s],
      j = b & 7,
      ended = (b >>> 3) & 15,
      phase = (b >>> 7) & 31,
      t = phase === P ? 0 : phase,
      t1 = (t + 1) % P,
      kept = b >>> 12;
    for (let i = 0; i < K; i++) pos[i] = (a >>> (6 * i)) & 63;
    const was = pos[j],
      rest = a & ~(63 << (6 * j)),
      row = (t * 64 + was) * 5,
      over = (ended >>> j) & 1;
    // the last choice, 5, is to stay for good: the walk was ended here, or ends now
    for (let m = over ? 5 : 0; m < 6; m++) {
      if (m === 5 && !over && (j === last || phase === P)) break;
      const q = m === 5 ? was : to[row + m];
      if (q < 0) continue;
      if (m < 4 && climb[row + m]) {
        let shoulder = false;
        for (let i = 0; i < j; i++) if (pos[i] === was) shoulder = true;
        if (!shoulder) continue;
      }
      pos[j] = q;
      let held = kept;
      for (let k = 0; k < levers.length; k++)
        if (q === levers[k].id && ((held >>> levers[k].bit) & 7) > j) held = (held & ~(7 << levers[k].bit)) | (j << levers[k].bit);
      for (let k = 0; k < sands.length; k++) {
        const bit = sands[k].bit + 3 * j;
        let left = Math.max(0, ((held >>> bit) & 7) - 1);
        for (let i = 0; i <= j; i++) if (pos[i] === sands[k].id) left = sands[k].full;
        held = (held & ~(7 << bit)) | (left << bit);
      }
      let hit = false;
      if (m < 5) {
        if (m < 4 && door[q]) {
          let open = false;
          for (let i = 0; i < j; i++) if (pos[i] === q) open = true;
          if (!open && !isOn(door[q] - 1, j, held, t1)) continue;
        }
        for (let k = 0; k < B && !hit; k++) {
          const line = (t1 * B + k) * 64,
            o = order[line + q];
          if (!lit[t1 * B + k] || o === FAR) continue;
          hit = true;
          for (let i = 0; i < j; i++) if (order[line + pos[i]] <= o) hit = false;
          for (let g = 0; g < gates[k].length && hit; g++) if (gates[k][g].i < o && !isOn(gates[k][g].c, j, held, t1)) hit = false;
        }
        if (hit && j === last) continue;
        if (q === exit && !hit) {
          if (j !== last) continue; // that would have been the end, one echo earlier
          const walks = Array.from({ length: K }, () => []);
          walks[j].push(MOVES[m]);
          for (let i = s; from[i] >= 0; i = from[i]) if ((by[i] & 7) < 5) walks[hi[from[i]] & 7].push(MOVES[by[i] & 7]);
          return { par: turn + 1, answer: walks.map(w => w.reverse().join('')).join('|'), states: count };
        }
      }
      const done = m === 5 || hit ? ended | (1 << j) : ended,
        place = m === 5 || hit ? (matters[q] ? q : GONE) : q;
      add(rest | (place << (6 * j)), (j === last ? 0 : j + 1) | (done << 3) | ((j === last ? t1 : phase) << 7) | (held << 12), m < 5 ? 1 : 0, s, m);
    }
  }
}

module.exports = { ...R, solve };
