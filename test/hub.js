/* The front page is the main game; "More games" leads to the list, which leads into every game and back, and the language goes along. */
module.exports = async ({ check, open }) => {
  const { p } = await open({ width: 700, height: 700 });
  await p.waitForFunction(() => typeof game !== 'undefined' && !!game);
  await p.click('#lang');
  /* the recommendations come from outside: here a list of our own stands in for them */
  const picks = ['one', 'giamat13.github.io', 'two'].map(name => ({ name, title: name, url: 'https://giamat13.com/go?to=' + name, image: 'data:,' }));
  await p.route('**/giamat13.com/api/more**', r =>
    r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify([...picks, { ...picks[0], image: null }]) }),
  );
  await p.click('#games');
  await p.waitForSelector('#more:not([hidden])');
  check('the list recommends more games', (await p.locator('#more a').allTextContents()).join() === 'one,two');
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
