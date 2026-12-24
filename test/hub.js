/* The front page is the main game; "More games" leads to the list, which leads into every game and back, and the language goes along. */
module.exports = async ({ check, open }) => {
  const { p } = await open({ width: 700, height: 700 });
  await p.waitForFunction(() => typeof game !== 'undefined' && !!game);
  await p.click('#lang');
  await p.click('#games');
  await p.waitForSelector('#sub');
  check('the front page leads to the list', await p.evaluate(() => document.documentElement.lang === 'he'));
  const ids = await p.evaluate(() => GAMES.map(g => g.id));
  for (const id of ids) {
    await p.click(`a[data-a="${id}"]`);
    await p.waitForFunction(() => typeof game !== 'undefined' && !!game);
    check(id + ' opens in the chosen language', await p.evaluate(() => document.documentElement.lang === 'he'));
    await p.click('#games');
    await p.waitForSelector('#sub');
    check(id + ' leads back to the list', await p.evaluate(() => document.documentElement.lang === 'he'));
  }
};
