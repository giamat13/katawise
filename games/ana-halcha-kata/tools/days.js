/* npm run days: puts the daily puzzles into src/daily.js.
   The puzzles are found by tools/mine/bank.cpp. One line of its output is one puzzle:
     level  width  depth  squares  start  cat  crates  button  gate  shortest answer  pushes  places visited
   Every character of "squares" is a line of squares.txt: what that square is in winter, spring, summer and autumn.

   To look for more:  g++ -O3 -march=native -o bank tools/mine/bank.cpp
                      ./bank LEVEL HOW_MANY SECONDS SEED > tools/mine/bank_LEVEL.txt     (levels 0 to 6) */
const fs = require('fs'),
  path = require('path'),
  { load, read, write } = require('../../../tools/source')('ana-halcha-kata');
const { parseLevel, startState, solve, act } = load(['rules'], ['parseLevel', 'startState', 'solve', 'act']);

const PER_LEVEL = +(process.argv[2] || 53),
  here = path.join(__dirname, 'mine');
const lines = name => fs.readFileSync(path.join(here, name), 'utf8').trim().split('\n').filter(Boolean);
const SQUARES = lines('squares.txt'),
  found = fs
    .readdirSync(here)
    .filter(f => /^bank_\d/.test(f))
    .sort();
const code = ch => {
  const k = ch.charCodeAt(0);
  return k >= 97 ? k - 97 : k >= 65 ? k - 65 + 26 : k - 48 + 52;
};

function maps(X, Z, squares, put) {
  return [0, 1, 2, 3].map(w =>
    Array.from({ length: Z }, (_, z) =>
      Array.from({ length: X }, (_, x) => {
        const i = x + X * z;
        return SQUARES[code(squares[i])].split(' ')[w] + (put[i + X * Z * w] || '');
      }).join(' '),
    ).join('\n'),
  );
}
/* how many times the shortest answer stands where it already stood: the fewer, the better the puzzle */
function repeats(L, start, way) {
  const seen = new Set();
  let s = start,
    n = 0;
  for (const a of way) {
    s = act(L, s, a).s;
    const k = s.c * 2 + s.r;
    if (seen.has(k)) n++;
    seen.add(k);
  }
  return n;
}

let wrong = 0;
const levels = [0, 1, 2, 3, 4, 5, 6].map(level => {
  const mined = found.filter(f => f[5] === String(level)).flatMap(lines),
    kept = [];
  for (const line of mined) {
    const [, X, Z, squares, hero, cat, crates, plate, gate, len] = line.split(' '),
      put = {},
      n = X * Z;
    const add = (c, ch) => {
      if (c !== '-') put[c] = (put[c] || '') + ch;
    };
    add(hero, 'H');
    add(cat, 'K');
    if (crates !== '-') crates.split(',').forEach(c => add(c, 'o'));
    add(plate, 'a');
    add(gate, 'A');
    if (squares.length !== n) continue;
    let L, start, way;
    try {
      L = parseLevel({ id: 'day', maps: maps(+X, +Z, squares, put) });
      start = startState(L);
      way = solve(L, start).path;
    } catch (e) {}
    if (!way || way.length !== +len) {
      wrong++;
      continue;
    }
    if (kept.some(o => o.X === X && o.Z === Z && o.hero === hero && [...o.squares].filter((ch, i) => ch === squares[i]).length > n - 2)) continue; // nearly the same
    kept.push({ X, Z, squares, hero, line: [len, X, Z, squares, hero, cat, crates, plate, gate].join(' '), dull: repeats(L, start, way) });
  }
  const pick = kept.sort((a, b) => a.dull - b.dull).slice(0, PER_LEVEL);
  /* shuffled, always in the same way */
  let h = 7 + level;
  const random = () => {
    h = (Math.imul(h ^ (h >>> 13), 0x5bd1e995) + 0x3c6ef372) | 0;
    return (h >>> 0) / 4294967296;
  };
  for (let i = pick.length - 1; i > 0; i--) {
    const j = (random() * (i + 1)) | 0;
    [pick[i], pick[j]] = [pick[j], pick[i]];
  }
  const size = pick.map(p => +p.line.split(' ')[0]);
  console.log('level', level, 'found', mined.length, 'used', pick.length, 'answers of', Math.min(...size), 'to', Math.max(...size));
  return pick.map(p => p.line);
});
console.log(levels.flat().length, 'puzzles,', wrong, 'thrown away because the solver disagreed');
const data = `/*DATA*/\nconst SQUARES = [${SQUARES.map(s => `'${s.trim()}'`).join(', ')}];\nconst DAYS = [\n${levels.map(l => '`\n' + l.join('\n') + '`').join(',\n')}];\n/*END*/`;
write(
  'daily',
  read('daily').replace(/\/\*DATA\*\/[\s\S]*\/\*END\*\//, () => data),
);
