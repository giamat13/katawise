/* npm test               every test of every game, and of the list of games, in the Chrome that is installed on this computer
   npm test -- months     only the ones that are named
   npm test -- shots he   pictures of the main screens, in Hebrew, into shots/ */
const fs = require('fs'),
  path = require('path'),
  { pathToFileURL } = require('url'),
  { chromium } = require('playwright-core');

const root = path.join(__dirname, '..'),
  shots = path.join(root, 'shots');
const { GAMES, MAIN } = require('../tools/source');

// [game, name, file] for test/*.js (the list of games) and games/<game>/test/*.js. shots only runs when named.
const testsIn = (game, dir) =>
  fs
    .readdirSync(dir)
    .filter(f => f.endsWith('.js') && f !== 'run.js')
    .map(f => [game, f.slice(0, -3), path.join(dir, f)]);
const ALL = [...testsIn('', __dirname), ...GAMES.flatMap(id => testsIn(id, path.join(root, 'games', id, 'test')))];

/* The two typefaces, from node_modules, so that the tests also work without a network. */
const FONTS = [
  ['Handjet', 'handjet'],
  ['Frank Ruhl Libre', 'frank-ruhl-libre'],
];
const RANGE = { hebrew: 'U+0590-05FF,U+200C-2010,U+20AA', latin: 'U+0000-00FF,U+2000-206F' };
const fontCss = () =>
  FONTS.flatMap(([family, name]) =>
    [500, 700].flatMap(weight =>
      Object.keys(RANGE).map(set => {
        const file = path.join(root, 'node_modules/@fontsource', name, 'files', `${name}-${set}-${weight}-normal.woff2`);
        const data = fs.readFileSync(file).toString('base64');
        return `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${data});unicode-range:${RANGE[set]}}`;
      }),
    ),
  ).join('');

async function open(browser, game, { width = 500, height = 400, touch = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, locale: 'he-IL' });
  const p = await context.newPage(),
    errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.route('**/fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: fontCss() }));
  await p.goto(pathToFileURL(path.join(root, 'public', game === MAIN ? '' : game, 'index.html')).href);
  if (!game) return { p, errors, close: () => context.close() };
  await p.waitForFunction(() => typeof game !== 'undefined' && !!game);
  /* The clock is stepped by hand, so that a slow renderer still sees every moment. */
  await p.evaluate(() => {
    game.noAdapt = true;
    game.raf = () => {};
    window.advance = sec => {
      for (let t = 0; t < sec; t += 1 / 40) game.update(1 / 40);
      game.draw();
    };
  });
  return {
    p,
    errors,
    close: () => context.close(),
    ev: (fn, arg) => p.evaluate(fn, arg),
    adv: sec => p.evaluate(s => window.advance(s), sec),
    shot: async name => {
      fs.mkdirSync(shots, { recursive: true });
      await p.waitForTimeout(350);
      await p.screenshot({ path: path.join(shots, name + '.jpg'), type: 'jpeg', quality: 90 });
    },
  };
}

(async () => {
  const args = process.argv.slice(2),
    names = args.filter(a => ALL.some(t => t[1] === a)),
    rest = args.filter(a => !names.includes(a));
  const browser = await chromium.launch({
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
    args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  });
  let failed = 0;
  for (const [game, name, file] of ALL.filter(t => (names.length ? names.includes(t[1]) : t[1] !== 'shots'))) {
    const check = (what, ok, detail = '') => {
      if (!ok) failed++;
      console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${what}${detail !== '' ? '  (' + detail + ')' : ''}`);
    };
    console.log(game ? game + ': ' + name : name);
    const pages = [];
    try {
      await require(file)({
        check,
        args: rest,
        open: async o => {
          const page = await open(browser, game, o);
          pages.push(page);
          return page;
        },
      });
    } catch (e) {
      check('ran to the end', false, e.message.split('\n')[0]);
    }
    for (const page of pages) {
      if (page.errors.length) check('no errors on the page', false, page.errors[0]);
      await page.close();
    }
  }
  await browser.close();
  console.log(failed ? failed + ' failed' : 'all passed');
  process.exitCode = failed ? 1 : 0;
})();
