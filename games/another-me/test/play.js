/* One island from the first press to the last: keys, loop, undo, stars, the solution, and what is open afterwards. */
module.exports = async ({ check, open }) => {
  const { p, ev, adv } = await open({ width: 900, height: 600 });
  await p.click('#go');
  await adv(1);
  const now = () => ev(() => ({ echoes: game.echoes.length, steps: game.total, mode: game.mode, turn: Math.round(game.clock) }));
  const def = await ev(() => ({ answer: game.def.answer, par: game.def.par, id: game.def.id }));
  check('the first island opens', (await now()).mode === 'play' && def.id === 'gates-01', def.id);

  /* the solution, with the keys that point that way on the screen */
  const keyOf = d => ev(d => Object.keys(KEYS).find(k => game.stage.toward(...KEYS[k]) === d), d);
  for (const d of def.answer) {
    if (d === '|') await p.keyboard.press('Enter');
    else await p.keyboard.press(d === 'W' ? 'Space' : await keyOf(d));
    await adv(d === '|' ? 1.5 : 0.4);
    if (d !== '|') continue;
    check('the loop leaves an echo', (await now()).echoes === 1 && (await now()).turn === 0);
    await p.keyboard.press('KeyZ');
    await adv(1);
    check('undo takes the loop back', (await now()).echoes === 0 && (await now()).turn > 0);
    await p.keyboard.press('Enter');
    await adv(1.5);
  }
  await adv(1.5);
  check('the golden gate ends the island', (await now()).mode === 'won');
  check('the shortest way gives three stars', (await p.locator('#wonstars .on').count()) === 3 && (await now()).steps === def.par);

  await p.click('#next');
  await adv(1);
  check('the next island opens', await ev(id => game.mode === 'play' && game.def.id !== id, def.id));
  await p.keyboard.press('KeyH');
  await p.keyboard.press('KeyH');
  await ev(() => {
    for (let i = 0; i < 4000 && !game.path.win; i++) game.update(1 / 40);
  });
  check('the solution is played to the end', await ev(() => !!game.demo && game.path.win));
  await adv(3);
  check('and then it is your turn', await ev(id => game.mode === 'play' && !game.demo && !game.total && !Save.d.done[game.def.id]));

  await p.keyboard.press('Escape');
  check('the list opens', await p.isVisible('#map'));
  check('three unsolved islands are open', (await p.locator('#isles button:not([disabled])').count()) === 4);
};
