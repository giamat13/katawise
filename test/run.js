/* npm test               every test, in the Chrome that is installed on this computer
   npm test -- months     only the ones that are named
   npm test -- shots he   pictures of the main screens, in Hebrew, into shots/ */
const fs = require('fs'),
  path = require('path'),
  { pathToFileURL } = require('url'),
  { chromium } = require('playwright-core');

const root = path.join(__dirname, '..'),
  shots = path.join(root, 'shots');
const ALL = ['words', 'teach', 'months', 'days', 'controls', 'slow', 'lost', 'sound'];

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

async function open(browser, { width = 500, height = 400, touch = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, locale: 'he-IL' });
  const p = await context.newPage(),
    errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.route('**/fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: fontCss() }));
  await p.goto(pathToFileURL(path.join(root, 'index.html')).href);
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
    names = args.filter(a => fs.existsSync(path.join(__dirname, a + '.js'))),
    rest = args.filter(a => !names.includes(a));
  const browser = await chromium.launch({
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
    args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  });
  let failed = 0;
  for (const name of names.length ? names : ALL) {
    const check = (what, ok, detail = '') => {
      if (!ok) failed++;
      console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${what}${detail !== '' ? '  (' + detail + ')' : ''}`);
    };
    console.log(name);
    const pages = [];
    try {
      await require(path.join(__dirname, name + '.js'))({
        check,
        args: rest,
        open: async o => {
          const page = await open(browser, o);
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
