/* The first month has to explain the game by itself, in both languages. */
module.exports = async ({ check, open }) => {
  for (const lang of ['en', 'he']) await teach(lang);
  async function teach(lang) {
    const { p, ev, adv } = await open();
    /* somebody new, who does as told */
    await ev(() => {
      try {
        localStorage.clear();
      } catch (e) {}
    });
    await ev(lang => game.speak(lang), lang);
    await p.click('#go');
    await adv(8);
    const said = () => ev(() => ($('say').classList.contains('on') ? $('say').textContent : ''));
    let silent = 0,
      n = 0;
    while (n < 20 && (await ev(() => game.mode === 'play' && game.cat.mode === 'sit'))) {
      if (!(await said())) silent++;
      const a = await ev(() => game.way(game.s)[0]);
      await p.keyboard.press(['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Space'][a]);
      await adv(1.4);
      n++;
    }
    await adv(4);
    check(lang + ': a newcomer who follows the words reaches Kata', await ev(() => game.mode === 'won'), n + ' steps');
    check(lang + ': there is an instruction before every step', !silent);
    /* somebody who wanders off first */
    const r = await ev(() => {
      const L = parseLevel(LEVELS[0]),
        first = startState(L),
        seen = new Set([stateKey(L, first)]),
        S = [first];
      for (let q = 0; q < S.length; q++)
        for (let a = 0; a < 5; a++) {
          const e = act(L, S[q], a),
            k = stateKey(L, e.s);
          if (e.ev.type !== 'bump' && e.s.c !== L.cat && !seen.has(k)) {
            seen.add(k);
            S.push(e.s);
          }
        }
      game.open(0);
      game.intro = 1;
      let mute = 0,
        clash = 0,
        lost = 0,
        longest = 0;
      for (const s0 of S) {
        game.s = s0;
        const way = game.way(s0),
          line = game.teach(way),
          text = line && (line.keys || line);
        if (!text) mute++;
        else if ((way[0] === 4) !== text.includes('[' + TXT.space + ']')) clash++;
        let s = s0,
          n = 0;
        while (s.c !== L.cat && n < 40) {
          s = act(L, s, game.way(s)[0]).s;
          n++;
        }
        if (s.c !== L.cat) lost++;
        longest = Math.max(longest, n);
      }
      return { places: S.length, mute, clash, lost, longest };
    });
    check(lang + ': something is said in every place one can wander to', !r.mute, r.places + ' places');
    check(lang + ': the words and the next step agree', !r.clash);
    check(lang + ': following them always arrives', !r.lost, 'at most ' + r.longest + ' steps');
  }
};
