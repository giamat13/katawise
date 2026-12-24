/* npm run months: solves every month, to Kata and to Kata with the yarn, and writes the lengths of the
   shortest answers into src/levels.js. Run it after changing a map. */
const { load, read, write } = require('../../../tools/source')('ana-halcha-kata');
const { parseLevel, startState, solve, LEVELS } = load(['rules', 'levels'], ['parseLevel', 'startState', 'solve', 'LEVELS']);

const lines = LEVELS.map(def => {
  const L = parseLevel(def),
    start = startState(L);
  const cat = solve(L, start),
    both = L.yarn >= 0 ? solve(L, start, { yarn: true }) : cat;
  if (!cat.path || !both.path) {
    console.log(def.id, 'CANNOT BE SOLVED', cat.path ? 'with the yarn' : '');
    process.exitCode = 1;
    return `${def.id}: [0, 0]`;
  }
  console.log(def.id.padEnd(9), cat.path.length, both.path.length);
  return `${def.id}: [${cat.path.length}, ${both.path.length}]`;
});
const head = '/* Shortest answers, found by the solver: [to Kata, to Kata with the yarn]. Written by tools/months.js. */';
write(
  'levels',
  read('levels')
    .replace(/\n\/\* Shortest answers[\s\S]*$/, '')
    .trimEnd() + `\n\n${head}\nconst PARS = { ${lines.join(', ')} };\n`,
);
