/* node tools/grow.js seeds.txt [id ...] [--sec 40] [--want 2] [--steps 45] [--more 2]
   Takes rough islands and looks for tighter ones close to them: moves things around, keeps what makes the answer richer,
   and throws out everything that is not needed. Prints the finds. Every kind of sign in the seed stays, and at most
   --more things are added. --steps: longer answers than this count against an island. Two seeds run at a time. */
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { readIslands, judge, without, tidy, alike, ALIKE, grid, text } = require('./check');

const roll = n => Math.floor(Math.random() * n),
  pick = a => a[roll(a.length)],
  odds = p => Math.random() < p;
const GROUND = /^[-#.]$/;
const kind = s => {
  const c = s.replace(/^\+(?=.)/, '');
  return GROUND.test(c) || /^[SE]$/.test(c)
    ? ''
    : /^[RBYG]/.test(c)
      ? 'door' + c.slice(1)
      : /^[rbyg]/.test(c)
        ? 'key' + c.slice(1, 2)
        : /^\*/.test(c)
          ? c.length > 2
            ? '*k'
            : '*'
          : /^[<>^v]$/.test(c)
            ? '>'
            : c[0].replace('\\', '/');
};
const kinds = g =>
  new Set(
    g
      .flat()
      .flatMap(s => [kind(s), s[0] === '+' ? '+' : ''])
      .filter(Boolean),
  );

function mutate(g, signs, colours) {
  g = g.map(r => [...r]);
  const h = g.length,
    w = g[0].length;
  const spots = g.flatMap((r, y) => r.map((_, x) => [x, y])),
    special = spots.filter(([x, y]) => !GROUND.test(g[y][x]) && g[y][x] !== '+');
  const get = ([x, y]) => g[y][x],
    put = ([x, y], s) => (g[y][x] = s);
  const land = spots.filter(p => GROUND.test(get(p)));
  const used = [...new Set(g.flat().flatMap(s => (/^\+?[rbyg]/.test(s) ? [s.replace('+', '')[0]] : [])))];
  const r = Math.random();
  if (r < 0.32) {
    const a = pick(special.length ? special : spots),
      b = odds(0.5) ? pick(spots) : [Math.min(w - 1, Math.max(0, a[0] + roll(3) - 1)), Math.min(h - 1, Math.max(0, a[1] + roll(3) - 1))],
      s = get(a);
    if (!/~/.test(s + get(b)) || /[rbyg]~/.test(s)) (put(a, get(b)), put(b, s));
  } else if (r < 0.62) put(pick(land), pick(['.', '.', '#', '#', '-']));
  else if (r < 0.8 && special.length) {
    const a = pick(special),
      s = get(a),
      up = s[0] === '+' ? '+' : '',
      c = s.slice(up.length);
    if (/^[rbyg]/.test(c)) put(a, up + pick(used.length ? used : ['r']) + c.slice(1));
    else if (/^[RBYG]/.test(c))
      put(
        a,
        up +
          pick(used.length ? used : ['r']).toUpperCase() +
          (signs.some(q => /^[RBYG]=/.test(q)) && signs.some(q => /^[RBYG]$/.test(q)) && odds(0.4) ? (c[1] ? '' : '=') : c.slice(1)),
      );
    else if (c[0] === '*')
      put(
        a,
        '*' +
          (odds(0.5) ? pick([...'<>^v']) : c[1]) +
          (c.length > 2 ? (odds(0.6) ? pick(['10', '110', '100', '1100', '1110', '1000', '11100', '11000', '0110', '011']) : c.slice(2)) : ''),
      );
    else if (/^[<>^v]$/.test(c)) put(a, up + pick([...'<>^v']));
    else if (c === '/' || c === '\\') put(a, c === '/' ? '\\' : '/');
    else if (/^~[<>^v]$/.test(c)) put(a, '~' + { '>': '<', '<': '>', '^': 'v', v: '^' }[c[1]]);
  } else if (r < 0.92 && land.length > 2) {
    const s = pick(signs);
    if (/^@/.test(s)) {
      const n = [1, 2, 3].find(n => !g.flat().some(q => q.endsWith('@' + n)));
      if (n) for (let i = 0; i < 2; i++) put(pick(spots.filter(p => GROUND.test(get(p)))), '@' + n);
    } else if (/^\+?[rbygRBYG]/.test(s)) {
      const fresh = used.length < colours && [...'rbyg'].find(c => !used.includes(c)),
        c = fresh && odds(0.4) ? fresh : pick(used.length ? used : ['r']);
      const door = pick(signs.filter(q => /^[RBYG]/.test(q)).concat(['R'])),
        key = pick(signs.filter(q => /^[rbyg]/.test(q)).concat(['r']));
      const fit = q => (/^[RBYG]/.test(q) ? c.toUpperCase() : c) + q.slice(1);
      if (c === fresh) (put(pick(land), fit(door)), put(pick(spots.filter(p => GROUND.test(get(p)))), fit(key)));
      else put(pick(land), fit(odds(0.5) ? door : key));
    } else if (!/~/.test(s)) put(pick(land), s);
  } else if (special.length) {
    const a = pick(special),
      s = get(a);
    if (/@/.test(s)) for (const p of spots) if (get(p).endsWith(s.slice(-2))) put(p, '.');
    if (!/[SE~@]/.test(s)) put(a, pick(['.', '#']));
  }
  if (signs.includes('+') && odds(0.15)) {
    const a = pick(spots),
      s = get(a);
    if (!/^(\+?[-#/\\*~]|[rbyg]\?)/.test(s) && s !== 'S') put(a, s[0] === '+' ? s.slice(1) || '.' : s === '.' ? '+' : '+' + s);
  }
  return g;
}

const count = g => g.flat().filter(s => kind(s)).length;

function grow({ seed, sec, want, steps, more }) {
  const end = Date.now() + sec * 1000,
    start = grid(seed.map),
    must = kinds(start),
    most = Math.min(14, count(start) + more),
    colours = new Set(start.flat().flatMap(s => /^\+?([rbyg])/.exec(s)?.[1] || [])).size + (more > 3),
    echoes = seed.echoes;
  const signs = [
    ...new Set(
      start
        .flat()
        .filter(s => kind(s))
        .map(s => s.replace(/^\+(?=.)/, '')),
    ),
  ].filter(s => !/^~/.test(s));
  if (must.has('+')) signs.push('+');
  const value = (g, r) => {
    const all = g.flat(),
      things = count(g),
      ragged = g.reduce((n, r, y) => n + r.filter((s, x) => s !== '-' && [g[y - 1]?.[x], g[y + 1]?.[x], r[x - 1], r[x + 1]].includes('-')).length, 0);
    const waits = (r.answer.match(/W{6,}/g) || []).join('').length;
    // echoes that do things on their way are worth more than echoes that only stand
    const busy = r.story
      .split(' | ')
      .slice(0, -1)
      .filter(e => e !== '-').length;
    return (
      r.hard +
      2 * busy -
      1 * things -
      0.05 * all.filter(s => s !== '#' && s !== '-').length -
      0.05 * ragged -
      0.3 * waits -
      Math.max(0, r.par - steps) * 0.5
    );
  };
  const fits = g => {
    const has = kinds(g);
    return [...must].every(k => has.has(k)) && count(g) <= most && g.flat().filter(s => s === 'S').length === 1;
  };
  const found = [];
  let g = start,
    r = judge({ map: text(g), echoes }, false),
    now = r.why ? -99 : value(g, r),
    tries = 0,
    since = 0;
  const first = r;
  while (Date.now() < end) {
    let c = g;
    for (let n = 1 + roll(r.why ? 6 : 3); n > 0; n--) c = mutate(c, signs, colours);
    if (!fits(c)) continue;
    tries++;
    const q = judge({ map: text(c), echoes }, false);
    if (q.why) continue;
    const v = value(c, q),
      heat = 2.5 * ((end - Date.now()) / sec / 1000);
    if (v < now - heat * Math.random()) {
      if (++since > 400 && found.length) ((since = 0), ({ g, r, now } = pick(found)));
      continue;
    }
    if (v > now) since = 0;
    ((g = c), (r = q), (now = v));
    const same = found.findIndex(f => f.r.story === r.story);
    if (same < 0) found.push({ g, r, now });
    else if (found[same].now < now) found[same] = { g, r, now };
  }
  found.sort((a, b) => b.now - a.now);
  const out = [];
  const late = Date.now() + sec * 500; // half as long again, to clean the finds
  for (const f of found) {
    if (out.length === want || Date.now() > late) break;
    let map = text(f.g),
      q = judge({ map, echoes }, true);
    for (let n = 0; n < 8 && q.spare; n++) {
      map = without(map).find(([what]) => what === q.spare[0])[1];
      q = judge({ map, echoes }, true);
    }
    if (!q.why) q = judge({ map: (map = tidy(map)), echoes }, true);
    if (q.why || !fits(grid(map)) || out.some(o => o.story === q.story || alike(o, { map }) > ALIKE)) continue;
    out.push({ ...q, map, echoes });
  }
  return { id: seed.id, why: first.why, tries, out: out.map(({ map, par, hard, story, echoes }) => ({ map, par, hard, story, echoes })) };
}

if (!isMainThread) parentPort.postMessage(grow(workerData));
else if (require.main === module) {
  const args = process.argv.slice(2),
    opt = { sec: 40, want: 2, steps: 45, more: 2 };
  for (let i; (i = args.findIndex(a => a.startsWith('--'))) >= 0; ) opt[args[i].slice(2)] = +args.splice(i, 2)[1];
  const [file, ...ids] = args;
  const seeds = readIslands(file).filter(s => !ids.length || ids.includes(s.id));
  const run = () => {
    const seed = seeds.shift();
    if (!seed) return;
    const w = new Worker(__filename, { workerData: { seed, ...opt } });
    w.on('message', r => {
      console.log(`=== ${r.id}: ${r.out.length} finds in ${r.tries} tries${r.why ? `   (the seed itself: ${r.why})` : ''}`);
      for (const o of r.out) console.log(`echoes ${o.echoes}  steps ${o.par}  hard ${o.hard}  ${o.story}\n${o.map}\n`);
    });
    w.on('error', e => console.log(`=== ${seed.id}: ${e.message}`));
    w.on('exit', run);
  };
  for (let i = 0; i < 2; i++) run();
}
