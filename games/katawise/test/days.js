/* Every daily puzzle has the answer it promises, and a sample of them is played through the keyboard. */
const KEYS = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Space'];
module.exports = async ({ check, open }) => {
  const { p, ev } = await open();
  const all = await ev(() => {
    let wrong = 0,
      slowest = 0;
    for (let no = 1; no <= BANK_N; no++) {
      const def = dayLevel(no),
        L = parseLevel(def),
        t = performance.now(),
        r = solve(L, startState(L));
      slowest = Math.max(slowest, performance.now() - t);
      if (!r.path || r.path.length !== def.par) wrong++;
    }
    return { n: BANK_N, wrong, slowest: Math.round(slowest) };
  });
  check('all ' + all.n + ' puzzles can be solved', !all.wrong, 'slowest took ' + all.slowest + ' ms');
  let played = 0,
    won = 0;
  for (let no = 5; no <= all.n; no += 17) {
    played++;
    const way = await ev(no => {
      game.open(dayLevel(no));
      game.intro = 1;
      game.introHop = false;
      game.V.float = 0;
      return solve(game.L, game.s).path;
    }, no);
    for (const a of way) {
      await p.keyboard.press(KEYS[a]);
      await ev(() => {
        for (let t = 0; t < 2.2 && (game.anim || game.fall); t += 0.02) game.update(0.02);
      });
    }
    await ev(() => {
      for (let t = 0; t < 4; t += 0.02) game.update(0.02);
    });
    if (await ev(n => game.mode === 'won' && game.steps === n && game.result.par, way.length)) won++;
  }
  check('a sample, through the keyboard', won === played, won + ' of ' + played);
};
