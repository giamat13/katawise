/* Plays the shortest answer of every month through the real keyboard, once to Kata and once with the yarn. */
const KEYS = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Space'];
module.exports = async ({ check, open }) => {
  const { p, ev } = await open();
  const settle = () =>
    ev(() => {
      for (let t = 0; t < 2.2 && (game.anim || game.fall); t += 0.02) game.update(0.02);
    });
  const months = await ev(() => LEVELS.map(l => l.id));
  for (const [i, id] of months.entries())
    for (const yarn of id === 'adarb' ? [false] : [false, true]) {
      const way = await ev(
        ([i, yarn]) => {
          game.open(i);
          game.intro = 1;
          game.introHop = false;
          game.V.float = 0;
          return solve(game.L, game.s, { yarn }).path;
        },
        [i, yarn],
      );
      let strayed = '';
      for (const a of way) {
        const want = await ev(a => stateKey(game.L, act(game.L, game.s, a).s, true), a);
        await p.keyboard.press(KEYS[a]);
        await settle();
        if (want !== (await ev(() => stateKey(game.L, game.s, true)))) {
          strayed = 'left the solver at ' + KEYS[a];
          break;
        }
      }
      await ev(() => {
        for (let t = 0; t < 4; t += 0.02) game.update(0.02);
      });
      const r = await ev(() => ({ mode: game.mode, steps: game.steps, par: game.result && game.result.par }));
      const won = !strayed && (r.mode === 'won' || r.mode === 'end') && r.steps === way.length;
      check(id + (yarn ? ' with the yarn' : ''), won, strayed || r.steps + ' steps');
    }
};
