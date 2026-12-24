/* node tools/check.js islands/03-heavy.txt [id ...]   checks the islands of one world and says what is wrong with each
   npm run islands                                     checks every world and writes levels.js, with only the islands that passed

   An island passes when the solver finds an answer, rules.js plays that answer to the golden gate, no answer needs fewer
   echoes, nothing on the island can be taken away without changing the answer, no earlier island is like it, and at most
   4 islands of its world rest on the same idea. */
const fs = require('fs'),
  os = require('os'),
  path = require('path'),
  crypto = require('crypto'),
  { execFile } = require('child_process');
const { parse, next, whereIs, shines, beamWay, view, replay, solve } = require('./solve');

const folder = path.join(__dirname, '..', 'islands');
const digest = text => crypto.createHash('sha1').update(text).digest('hex').slice(0, 20);
const program = digest(['solve.js', 'check.js', '../rules.js'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join());
const store = path.join(os.tmpdir(), 'another-me');
fs.mkdirSync(store, { recursive: true });

/* An islands file: "@ id | name | echoes", then "// the idea", then the map, then an empty line. */
function readIslands(file) {
  return fs
    .readFileSync(file, 'utf8')
    .replace(/\r/g, '')
    .split(/^@ /m)
    .slice(1)
    .map(block => {
      const [head, ...lines] = block.trim().split('\n');
      const [id, name, echoes] = head.split('|').map(s => s.trim());
      const idea = lines.filter(l => l.startsWith('//')).map(l => l.slice(2).trim());
      return {
        id,
        name,
        echoes: +echoes,
        idea: idea.join(' '),
        map: lines
          .filter(l => l.trim() && !l.startsWith('//'))
          .map(l => l.trim().replace(/\s+/g, ' '))
          .join('\n'),
      };
    });
}

const grid = map => map.split('\n').map(r => r.split(' '));
const text = g => g.map(r => r.join(' ')).join('\n');

/* The island with one thing taken away or made plain, for everything on it: [what, map] */
function without(map) {
  const g = grid(map),
    out = [];
  const signs = g.flatMap((r, y) => r.map((s, x) => ({ s, x, y, core: s.replace(/^\+(?=.)/, '') })));
  const swap = (what, change) =>
    out.push([what, text(g.map((r, y) => r.map((s, x) => change(s.replace(/^\+(?=.)/, ''), x, y, s[0] === '+' ? '+' : '') ?? s)))]);
  for (const { core, x, y } of signs) {
    const here = (a, b) => a === x && b === y,
      at = `${core} at column ${x + 1}, row ${y + 1}`;
    const only = (what, instead) => swap(what, (s, a, b, up) => (here(a, b) ? up + instead : null));
    const c = core[0]?.toLowerCase();
    const door = /^[RBYG]=?$/.test(core),
      key = /^[rbyg]/.test(core);
    if (door) {
      const lone = signs.filter(o => o.core[0] === core[0]).length === 1;
      swap(at, (s, a, b, up) => (here(a, b) || (lone && s[0] === c && !s.endsWith('?')) ? up + '.' : lone && s === c + '?' ? '#' : null));
    }
    if (key && signs.filter(o => o.core[0] === c).length > 1) only(at, core.endsWith('?') ? '#' : '.');
    if (/^[rbyg][23]$/.test(core)) only(`the weight of ${at}`, core[1] === '3' ? c + 2 : c);
    if (/^[rbyg][!~]/.test(core)) only(`the memory of ${at}`, c);
    if (core[0] === '*') {
      only(at, '#');
      if (core.length > 2) only(`the blinking of ${at}`, core.slice(0, 2));
    }
    if (/^[<>^v]$/.test(core)) only(at, '.');
    if (core === '/' || core === '\\') only(at, '#');
    if (/^@/.test(core) && signs.find(o => o.core === core).x === x && signs.find(o => o.core === core).y === y)
      swap('the pair ' + core, (s, a, b, up) => (s === core ? up + '.' : null));
    if (/^~[<>^v]$/.test(core)) {
      const line = new Set([`${x},${y}`]),
        flat = '<>'.includes(core[1]);
      for (const d of [1, -1])
        for (let i = d; g[flat ? y : y + i]?.[flat ? x + i : x] === '~'; i += d) line.add(flat ? `${x + i},${y}` : `${x},${y + i}`);
      swap('the cloud at ' + at.slice(6), (s, a, b) => (line.has(`${a},${b}`) ? '-' : null));
    }
  }
  // high ground is lowered one whole plateau at a time
  const seen = new Set();
  for (const { s, x, y } of signs)
    if (s[0] === '+' && !seen.has(`${x},${y}`)) {
      const hill = [[x, y]];
      seen.add(`${x},${y}`);
      for (const [a, b] of hill)
        for (const [i, j] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          if (g[b + j]?.[a + i]?.[0] === '+' && !seen.has(`${a + i},${b + j}`)) (seen.add(`${a + i},${b + j}`), hill.push([a + i, b + j]));
      swap(`the high ground at column ${x + 1}, row ${y + 1}`, (core, a, b, up) => (up && hill.some(([i, j]) => i === a && j === b) ? core : null));
    }
  return out;
}

/* What happens in an answer, without the walking. For every body, in order, the things that got it further and which
   bodies helped: Ga(1) a gate of colour a held open by body 1, Ba a bridge, S1(2) past beam 1 in the shade of body 2,
   K1 past beam 1 while it was dark, X1 stopped by beam 1, U(1) up from the head of body 1, T pads, A arrow, C cloud.
   m after S, K or X: the beam came over a mirror.
   ! is a lever, ~ an hourglass, ? an eye. Two islands with one story are the same riddle in another place. */
function story(L, answer) {
  const { paths } = replay(L, answer),
    names = {},
    out = paths.map(() => []);
  const tag = (set, thing) => {
    const known = (names[set] ||= new Map());
    return known.get(thing) ?? (known.set(thing, known.size), known.size - 1);
  };
  const colour = c => 'abcd'[tag('colour', c)],
    lamp = at => tag('lamp', at) + 1;
  const end = paths.at(-1).length;
  for (let t = 1; t < end; t++)
    paths.forEach((p, j) => {
      if (t >= p.length) return;
      const c = whereIs(L, p, t),
        was = whereIs(L, p, t - 1),
        cell = L.cells[c],
        crew = paths.slice(0, j + 1),
        moved = p[t] !== p[t - 1];
      // a door may come twice in a story, when something else happened in between; everything else once
      const say = (s, times = 1) => out[j].at(-1) !== s && out[j].filter(e => e === s).length < times && out[j].push(s);
      const on = (q, u) => crew.flatMap((w, i) => (whereIs(L, w, u) === q ? [i + 1] : []));
      if (moved && (cell.k === 'gate' || cell.k === 'bridge')) {
        const holders = L.plates
          .filter(k => k.c === cell.c)
          .flatMap(k => {
            let u = t;
            while (u > 0 && on(k.at, u).length < k.need && u > t - k.hold) u--;
            return on(k.at, u).map(i => i + (k.hold === Infinity ? '!' : k.hold ? '~' : ''));
          });
        const eye = L.eyes.some(e => e.c === cell.c) ? '?' : '';
        say(`${cell.k === 'gate' ? 'G' : 'B'}${colour(cell.c)}(${[...new Set(holders)].sort().join('')}${eye})`, 2);
      }
      if (moved && cell.k === 'pad') say('T');
      if (moved && cell.k === 'arrow') say('A');
      if (moved && cell.k === 'track') say('C');
      if (moved && cell.high && !L.cells[was].high && cell.k !== 'pad')
        say(
          `U(${on(was, t)
            .filter(i => i !== j + 1)
            .join('')})`,
        );
      const now = view(L, crew, t);
      L.lamps.forEach((l, b) => {
        const way = beamWay(L, l, [], () => false).way.filter(q => !L.cells[q].high),
          i = way.indexOf(c);
        if (i < 0) return;
        const m = way.slice(0, i).some(q => L.cells[q].turn) ? 'm' : '';
        if (!shines(l, t)) return say('K' + lamp(l.at) + m);
        const { end, body } = now.beams[b];
        if (!body) return say('S' + lamp(l.at) + m); // behind a closed gate
        const first = paths.findIndex(w => whereIs(L, w, t) === end);
        say(first === j ? 'X' + lamp(l.at) + m : `S${lamp(l.at)}${m}(${first + 1})`);
      });
    });
  return out.map(e => e.join(' ') || '-').join(' | ');
}

/* The idea behind a story: who needs what from whom, without the colours, the order and what comes again */
const family = told =>
  told
    .split(' | ')
    .map(body => [...new Set(body.split(' ').map(e => e.replace(/^[GB][abcd]/, 'G').replace(/^([SKX])\d/, '$1')))].sort().join(' '))
    .join(' | ');

/* How much there is to think of: every different help from one body to another, most of all when one echo helps in
   several ways, then the things done alone, the number of echoes, and a little for the length. */
function hardness(told, par, echoes) {
  const helps = new Set(),
    alone = new Set(),
    jobs = {};
  told.split(' | ').forEach((events, j) => {
    for (const e of events.split(' ')) {
      const who = /\((.*)\)/.exec(e)?.[1].match(/\d/g);
      if (!who) e !== '-' && alone.add(j + e);
      for (const i of who || []) {
        helps.add(i + '>' + j + e.replace(/\(.*/, '').replace(/^B/, 'G'));
        (jobs[i] ||= new Set()).add(e.replace(/\(.*/, '').replace(/^B/, 'G'));
      }
    }
  });
  const extra = Object.values(jobs).reduce((n, s) => n + s.size - 1, 0);
  return Math.round(7 * Math.sqrt(helps.size) + 3 * Math.sqrt(extra) + 2.5 * Math.sqrt(alone.size) + 4 * echoes + par / 8);
}

/* Without the empty rows and columns around it, and with rock where nobody can ever get */
function tidy(map) {
  let g = grid(map);
  const L = parse({ map, echoes: 1 }),
    seen = new Set([L.start]);
  for (const c of seen)
    for (const d of 'URDL') {
      const q = next(L, c, d),
        cell = L.cells[q];
      if (cell && !['rock', 'sky', 'lamp', 'eye', 'mirror'].includes(cell.k)) (seen.add(q), cell.to >= 0 && seen.add(cell.to));
    }
  g = g.map((r, y) => r.map((s, x) => (/^\+?\.?$/.test(s) && !seen.has(y * L.w + x) ? '#' : s)));
  const empty = r => r.every(s => s === '-'),
    flip = m => m[0].map((_, x) => m.map(r => r[x]));
  for (let n = 0; n < 2; n++) {
    while (empty(g[0])) g.shift();
    while (empty(g.at(-1))) g.pop();
    g = flip(g);
  }
  return text(g);
}

/* The proof for one island, kept in the temp folder so that it is only made once. */
function prove({ map, echoes }, { useless = true } = {}) {
  const file = path.join(store, digest([program, echoes, useless, map].join('\n')));
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  const result = judge({ map, echoes }, useless);
  fs.writeFileSync(file, JSON.stringify(result));
  return result;
}
function judge({ map, echoes }, useless) {
  let L;
  try {
    L = parse({ map, echoes });
    if (!(echoes >= 1 && echoes <= 4)) return { why: 'the number of echoes must be 1 to 4' };
    if (L.w > 11 || L.h > 9) return { why: `${L.w} by ${L.h} cells, 11 by 9 at most` };
    const things = map.split(/\s/).filter(c => !/^\+?[-#.SE]?$/.test(c)).length;
    if (things > 14) return { why: `${things} things on the island, 14 at most` };
    if (/[^-#.SErbygRBYG23!~?=*<>^v01@/\\+\s4-6]/.test(map)) return { why: 'a sign that does not exist' };
    for (const l of L.lamps) {
      const { way, end } = beamWay(L, l, [], () => false);
      if (L.cells[end]?.k === 'eye' && way.some(c => ['gate', 'bridge'].includes(L.cells[c].k)))
        return { why: 'a gate or a bridge stands on the way of a beam to an eye' };
    }
    for (let bodies = 1; bodies <= echoes; bodies++) {
      const r = solve(L, bodies);
      if (r.big) return { why: 'too big for the solver: use fewer cells to stand on, or fewer echoes' };
      if (r.par) return { why: `${bodies - 1} echoes are enough: ${r.answer}` };
    }
    const best = solve(L, echoes + 1);
    if (best.big) return { why: 'too big for the solver: use fewer cells to stand on, or fewer echoes' };
    if (!best.par) return { why: 'no answer with this many echoes' };
    if (best.par > MOST) return { why: `${best.par} steps, ${MOST} at most` };
    const played = replay(L, best.answer);
    if (!played.won || best.answer.replaceAll('|', '').length !== best.par) return { why: 'THE RULES REFUSE THE ANSWER ' + played.why };
    const told = story(L, best.answer);
    const good = { par: best.par, answer: best.answer, story: told, hard: hardness(told, best.par, echoes) };
    if (!useless) return good;
    const spare = without(map).flatMap(([what, plain]) => {
      const M = parse({ map: plain, echoes });
      if (solve(M, echoes).par) return [];
      return solve(M, echoes + 1).par === best.par ? [what] : [];
    });
    return spare.length ? { ...good, why: 'not needed: ' + spare.join('; '), spare } : good;
  } catch (e) {
    return { why: e.message };
  }
}

/* How alike two maps are, 0 to 1, over every turning, mirroring, shifting and exchange of colours */
const TURNS = [g => g, g => g.map(r => [...r].reverse())].flatMap(f =>
  [0, 1, 2, 3].map(n => g => Array.from({ length: n }).reduce(h => h[0].map((_, x) => h.map(r => r[x]).reverse()), f(g))),
);
const weight = s => (/^[-#.]$/.test(s) ? 1 : 3);
const shape = s =>
  s
    .replace(/[rbyg]/g, 'c')
    .replace(/[RBYG]/g, 'C')
    .replace(/[<>^v]/g, 'd')
    .replace(/[/\\]/, 'm')
    .replace(/@\d/, '@')
    .replace(/[01]+$/, 'k');
const forms = map => {
  const g = grid(map).map(r => r.map(shape));
  return TURNS.map(f => f(g));
};
function alike(a, b) {
  const A = (a.forms ||= forms(a.map))[0],
    sum = m => m.flat().reduce((n, s) => n + weight(s), 0),
    full = Math.max(sum(A), sum((b.forms ||= forms(b.map))[0]));
  let best = 0;
  for (const B of b.forms)
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        let same = 0;
        for (let y = 0; y < A.length; y++) for (let x = 0; x < A[y].length; x++) if (B[y + dy]?.[x + dx] === A[y][x]) same += weight(A[y][x]);
        best = Math.max(best, same / full);
      }
  return best;
}
const ALIKE = 0.72,
  MOST = 40; // steps in the shortest answer

const worldFiles = () =>
  fs
    .readdirSync(folder)
    .filter(f => /^\d\d-.*\.txt$/.test(f))
    .sort();

/* All islands of one world with their proofs. before: the islands of earlier worlds that passed, to compare with as well */
function checkAll(islands, before = []) {
  const passed = [];
  return islands.map(is => {
    const r = prove(is);
    let why = r.why || (!is.name ? 'has no name' : '') || (islands.some(o => o !== is && o.id === is.id) ? 'the id is used twice' : '');
    if (!why) {
      const all = [...before, ...passed],
        twin = all.find(o => o.story === r.story),
        near = !twin && all.find(o => alike(is, o) > ALIKE),
        idea = family(r.story),
        same = passed.filter(o => family(o.story) === idea);
      if (twin) why = `the same story as ${twin.id}`;
      else if (near) why = `looks like ${near.id} (${alike(is, near).toFixed(2)})`;
      else if (same.length > 3) why = `the idea "${idea}" is already in ${same.map(o => o.id).join(', ')}`;
    }
    const out = { ...is, ...r, why };
    if (!why) passed.push(out);
    return out;
  });
}

/* Every world in turn, each compared with those before it. The proofs come from processes of their own, a few at a time. */
async function everyWorld(files = worldFiles()) {
  const waiting = [...files];
  const run = file => new Promise(done => execFile(process.execPath, [__filename, path.join(folder, file), '--prove'], done));
  await Promise.all(
    [1, 2, 3, 4, 5, 6].map(async () => {
      while (waiting.length) await run(waiting.shift());
    }),
  );
  const passed = [];
  return files.map(file => {
    const islands = checkAll(readIslands(path.join(folder, file)), passed);
    passed.push(...islands.filter(r => !r.why));
    return { world: /^\d\d-(.*)\.txt$/.exec(file)[1], islands };
  });
}

module.exports = {
  readIslands,
  prove,
  judge,
  without,
  tidy,
  story,
  family,
  hardness,
  alike,
  ALIKE,
  MOST,
  checkAll,
  everyWorld,
  worldFiles,
  folder,
  grid,
  text,
};
if (require.main === module)
  (async () => {
    const [file, ...ids] = process.argv.slice(2);
    if (ids[0] === '--prove') return readIslands(file).forEach(is => prove(is));
    if (file) {
      const name = path.basename(file),
        worlds = await everyWorld(worldFiles().filter(f => f < name));
      const done = checkAll(
        readIslands(file),
        worlds.flatMap(w => w.islands.filter(r => !r.why)),
      );
      for (const r of done.filter(r => !ids.length || ids.includes(r.id)))
        console.log(r.why ? `${r.id}  FAIL  ${r.why}` : `${r.id}  ok  echoes ${r.echoes}  steps ${r.par}  hard ${r.hard}  ${r.story}`);
      return console.log(`${done.filter(r => !r.why).length} of ${done.length} passed`);
    }
    const worlds = await everyWorld();
    for (const { world, islands } of worlds) {
      const out = islands.filter(r => r.why);
      console.log(`${world}: ${islands.length - out.length} passed${out.length ? `, ${out.length} left out` : ''}`);
      for (const r of out) console.log(`  ${r.id}  ${r.why}`);
    }
    const levels = worlds.map(({ world, islands }) => [
      world,
      islands.filter(r => !r.why).map(r => [r.id, r.name, r.echoes, tidy(r.map), r.par, r.answer]),
    ]);
    fs.writeFileSync(
      path.join(folder, '..', 'levels.js'),
      `/* Written by "npm run islands" from islands/*.txt: only islands that the checker passed.\n   Every world: its id, and its islands: id, name, echoes, map, steps in the shortest answer, that answer. */\nconst WORLDS = [\n${levels
        .map(([world, list]) => `  [\n    '${world}',\n    [\n${list.map(r => '      ' + JSON.stringify(r)).join(',\n')},\n    ],\n  ]`)
        .join(',\n')},\n];\n`,
    );
    console.log(`levels.js: ${levels.reduce((n, w) => n + w[1].length, 0)} islands in ${levels.length} worlds`);
  })();
