/* The rules of "עוד אני". Everything on an island follows from the paths walked so far and the number of the turn,
   so there is no other state to keep: undo cuts a path, an echo is a path that is over.
   A place on a path is a cell number, or cells.length + i for "standing on cloud i". */
const GO = { U: [0, -1], R: [1, 0], D: [0, 1], L: [-1, 0] };
const ARROW = { '^': 'U', '>': 'R', v: 'D', '<': 'L' };
const MIRROR = { '/': { R: 'U', U: 'R', L: 'D', D: 'L' }, '\\': { R: 'D', D: 'R', L: 'U', U: 'L' } };
const TINTS = 'rbyg';
const PLAIN = { '.': 'floor', S: 'start', E: 'exit', '#': 'rock', '-': 'sky' };
const FLOOR = new Set(['floor', 'start', 'exit', 'plate', 'gate', 'bridge', 'arrow', 'pad']);
const SOLID = new Set(['rock', 'lamp', 'eye']);

/* One cell of a map. A + in front puts it on high ground. LEVELS.md explains the signs. */
function readCell(text) {
  const high = text[0] === '+',
    s = high ? text.slice(1) || '.' : text;
  let m;
  if (PLAIN[s]) return { k: PLAIN[s], high };
  if (MIRROR[s]) return { k: 'mirror', turn: MIRROR[s], lean: s };
  if (ARROW[s]) return { k: 'arrow', high, d: ARROW[s] };
  if ((m = /^([rbyg])(?:([23])|(!)|~([1-6]))?$/.exec(s)))
    return { k: 'plate', high, c: TINTS.indexOf(m[1]), need: +(m[2] || 1), hold: m[3] ? Infinity : +(m[4] || 0) };
  if ((m = /^([RBYG])(=?)$/.exec(s))) return { k: m[2] ? 'bridge' : 'gate', high, c: 'RBYG'.indexOf(m[1]) };
  if ((m = /^([rbyg])\?$/.exec(s))) return { k: 'eye', c: TINTS.indexOf(m[1]) };
  if ((m = /^\*([<>^v])([01]*)$/.exec(s))) return { k: 'lamp', d: ARROW[m[1]], beat: m[2] || '1' };
  if ((m = /^@([1-4])$/.exec(s))) return { k: 'pad', high, n: +m[1] };
  if ((m = /^~([<>^v]?)$/.exec(s))) return { k: 'track', d: ARROW[m[1]] };
  throw Error(`unknown sign "${text}"`);
}

/* def: { id, name, echoes, map }, where map is rows of signs with spaces between them */
function parse(def) {
  const rows = def.map
    .trim()
    .split('\n')
    .map(r => r.trim().split(/\s+/));
  const w = rows[0].length,
    cells = rows.flat().map(readCell);
  const bad = rows.findIndex(r => r.length !== w);
  if (bad >= 0) throw Error(`row ${bad + 1} has ${rows[bad].length} cells, the first row has ${w}`);
  const all = k => cells.flatMap((c, i) => (c.k === k ? [{ ...c, at: i }] : []));
  const L = { ...def, w, h: rows.length, cells, plates: all('plate'), eyes: all('eye'), lamps: all('lamp'), clouds: [] };
  for (const k of ['start', 'exit']) {
    if (all(k).length !== 1) throw Error(`needs exactly one ${k === 'start' ? 'S' : 'E'}`);
    L[k] = all(k)[0].at;
  }
  const doors = [...all('gate'), ...all('bridge')],
    keys = [...L.plates, ...L.eyes];
  for (let c = 0; c < 4; c++)
    if (doors.some(d => d.c === c) !== keys.some(p => p.c === c))
      throw Error(`colour ${TINTS[c]} needs both something that opens and a plate or an eye`);
  for (const p of all('pad')) {
    const pair = all('pad').filter(q => q.n === p.n);
    if (pair.length !== 2) throw Error(`@${p.n} must appear exactly twice`);
    cells[p.at].to = pair.find(q => q.at !== p.at).at;
  }
  /* A cloud goes back and forth along the straight line of ~ cells it stands on. */
  const free = new Set(all('track').map(t => t.at));
  for (const t of all('track').filter(t => t.d)) {
    const line = [t.at],
      back = { U: 'D', D: 'U', L: 'R', R: 'L' }[t.d];
    for (let c = t.at; (c = next(L, c, t.d)) >= 0 && cells[c].k === 'track'; ) line.push(c);
    for (let c = t.at; (c = next(L, c, back)) >= 0 && cells[c].k === 'track'; ) line.unshift(c);
    if (line.length < 2) throw Error('a cloud needs at least 2 cells of ~');
    if (!line.every(c => free.delete(c))) throw Error('two clouds share a line of ~');
    L.clouds.push({ line, from: line.indexOf(t.at), lap: 2 * line.length - 2 });
  }
  if (free.size) throw Error('a line of ~ without a cloud on it');
  /* After this many turns the clouds and the blinking beams repeat. */
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  L.period = [...L.clouds.map(c => c.lap), ...L.lamps.map(l => l.beat.length)].reduce((a, b) => (a * b) / gcd(a, b), 1);
  return L;
}

function next(L, c, d) {
  const x = (c % L.w) + GO[d][0],
    y = Math.floor(c / L.w) + GO[d][1];
  return x < 0 || y < 0 || x >= L.w || y >= L.h ? -1 : y * L.w + x;
}
function cloudCell({ line, from, lap }, t) {
  const i = (from + t) % lap;
  return line[i < line.length ? i : lap - i];
}
/* The cell of a place at turn t, and of whoever walked this path: a finished path stays where it ended. */
const cellOf = (L, place, t) => (place < L.cells.length ? place : cloudCell(L.clouds[place - L.cells.length], t));
const whereIs = (L, path, t) => cellOf(L, path[Math.min(t, path.length - 1)], t);
const shines = (lamp, t) => lamp.beat[t % lamp.beat.length] === '1';

/* The cells a beam crosses, up to the one that stops it: a body, a closed gate, or something solid (end is -1 when it leaves the map) */
function beamWay(L, lamp, bodies, closed) {
  const way = [];
  for (let c = lamp.at, d = lamp.d; ; ) {
    c = next(L, c, d);
    if (c < 0) return { way, end: -1, body: false };
    way.push(c);
    const cell = L.cells[c];
    if (cell.turn) d = cell.turn[d];
    else if (cell.high || SOLID.has(cell.k)) return { way, end: c, body: false };
    else if (bodies.includes(c)) return { way, end: c, body: true };
    else if (cell.k === 'gate' && closed(cell.c)) return { way, end: c, body: false };
  }
}

/* What the paths make of the island at turn t: who stands where, which colours are on, and where the beams go */
function view(L, paths, t) {
  const at = paths.map(p => whereIs(L, p, t)),
    on = [true, true, true, true];
  for (const p of L.plates) {
    let u = t;
    while (u >= 0 && u >= t - p.hold && paths.filter(q => whereIs(L, q, u) === p.at).length < p.need) u--;
    if (u < 0 || u < t - p.hold) on[p.c] = false;
  }
  for (const e of L.eyes) if (L.lamps.some(l => shines(l, t) && beamWay(L, l, at, () => false).end === e.at)) on[e.c] = false;
  const beams = L.lamps.map(l => (shines(l, t) ? beamWay(L, l, at, c => !on[c]) : null));
  return { at, on, beams };
}

/* One turn of whoever is walking now. The echoes move first and never fail, because all they needed is still there.
   Gives { why } when the turn cannot be made, and then no time passes; or { to, hit, win }. */
function step(L, echoes, path, move) {
  const t = path.length,
    here = whereIs(L, path, t - 1),
    others = echoes.map(e => whereIs(L, e, t));
  let to = path[t - 1];
  if (move !== 'W') {
    const c = next(L, here, move),
      from = L.cells[here],
      cell = L.cells[c];
    if (!cell || (from.k === 'arrow' && from.d !== move) || (cell.k === 'arrow' && cell.d !== move)) return { why: 'wall' };
    to = cell.k === 'track' ? L.cells.length + L.clouds.findIndex(k => cloudCell(k, t) === c) : FLOOR.has(cell.k) ? c : -1;
    if (to < 0 || (cell.k === 'track' && to < L.cells.length)) return { why: 'wall' };
    if (cell.high && !from.high && !others.includes(here)) return { why: 'high' };
    if ((cell.k === 'gate' || cell.k === 'bridge') && !others.includes(c) && !view(L, [...echoes, [...path, c]], t).on[cell.c])
      return { why: 'shut' };
    if (cell.k === 'pad') to = cell.to;
  }
  const mine = cellOf(L, to, t),
    { beams } = view(L, [...echoes, [...path, to]], t);
  const hit = !others.includes(mine) && beams.some(b => b && b.body && b.end === mine);
  return { to, hit, win: !hit && mine === L.exit };
}

/* Plays a whole answer, "RRD|RRU": | is the loop button. A beam ends a walk, so the next one starts after it. */
function replay(L, answer) {
  const paths = [];
  for (const moves of answer.split('|')) {
    const path = [L.start];
    let last = {};
    for (const move of moves) {
      last = last.hit ? { why: 'over' } : step(L, paths, path, move);
      if (last.why) return { won: false, paths, why: `${last.why} at walk ${paths.length + 1}, turn ${path.length}` };
      path.push(last.to);
    }
    paths.push(path);
    if (last.win) return { won: paths.length <= L.echoes + 1 && paths.length === answer.split('|').length, paths };
    if (path.length < 2) return { won: false, paths, why: 'an empty walk' };
  }
  return { won: false, paths, why: 'never reached the exit' };
}
