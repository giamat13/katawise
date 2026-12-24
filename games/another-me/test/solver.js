/* The solver searches all bodies at once with tables of its own, so here it is held against plain trying with rules.js:
   every first walk of up to 5 moves, and after it the shortest second walk, on small random boards with every sign. */
const { parse, step, view, replay, solve } = require('../tools/solve');

let seed = 7;
const dice = n => (seed = (seed * 48271) % 2147483647) % n;
const SIGNS = '. . . . . . # - r b r2 r! b~2 R B R= B= > v *> *^ *v10 *<110 / \\ @1 @1 + + +. ~> ~ ~v r? b?'.split(' ');

function plain(L, most) {
  let best = most + 1;
  const second = (echoes, spent) => {
    let edge = [[L.start]];
    const seen = new Set();
    for (let n = spent + 1; n < best && edge.length; n++) {
      const later = [];
      for (const path of edge)
        for (const move of 'URDLW') {
          const r = step(L, echoes, path, move);
          if (r.why || r.hit) continue;
          if (r.win) return void (best = n);
          const longer = [...path, r.to],
            key =
              r.to +
              ':' +
              L.plates
                .filter(p => p.hold)
                .map(p =>
                  longer
                    .slice(-1 - Math.min(p.hold, 99))
                    .map(c => +(c === p.at))
                    .join(''),
                );
          if (!seen.has(n + key)) (seen.add(n + key), later.push(longer));
        }
      edge = later;
    }
  };
  if (L.echoes === 0) return (second([], 0), best > most ? 0 : best);
  const first = (path, over) => {
    if (path.length > 1) second([path], path.length - 1);
    if (over || path.length > 5) return;
    for (const move of 'URDLW') {
      const r = step(L, [], path, move);
      if (!r.why && !r.win) first([...path, r.to], r.hit);
    }
  };
  first([L.start], false);
  return best > most ? 0 : best;
}

module.exports = async ({ check }) => {
  let boards = 0,
    solved = 0,
    wrong = '';
  while (boards < 1500 && !wrong) {
    const w = 3 + dice(2),
      cells = Array.from({ length: w * 3 }, () => SIGNS[dice(SIGNS.length)]);
    cells[dice(3)] = 'S';
    cells[w * 3 - 1 - dice(3)] = 'E';
    const map = [0, 1, 2].map(y => cells.slice(y * w, y * w + w).join(' ')).join('\n');
    for (const echoes of [0, 1]) {
      let L;
      try {
        L = parse({ map, echoes });
      } catch {
        break; // not a board: a gate without a plate, half a pair of pads
      }
      // a door on the way of an eye's beam could hold itself open, so LEVELS.md forbids it and tools/check.js refuses it
      if (L.eyes.length && L.cells.some(c => c.k === 'gate' || c.k === 'bridge')) break;
      boards++;
      const want = plain(L, 10),
        got = solve(L, echoes + 1);
      if (got.par) solved++;
      // plain trying stops at 5 moves for the echo, so it may miss an answer or find a longer one, but never a shorter one
      const echo = got.answer?.split('|')[0].length || 0;
      const same = echoes && echo > 5 ? !want || want >= got.par : got.par > 10 ? !want : want === got.par;
      if (!same || (got.par && !replay(L, got.answer).won)) wrong = `${echoes} echoes, tried ${want}, solver ${got.par} ${got.answer}\n${map}`;
    }
  }
  check(`the solver agrees with plain trying on ${boards} random boards, ${solved} with an answer`, !wrong && solved > 200, wrong);
};
