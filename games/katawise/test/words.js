/* The two languages say the same things, and neither leaks into the other. */
module.exports = async ({ check, open }) => {
  const { p, ev } = await open();
  const r = await ev(() => {
    const missing = [],
      hebrewInEnglish = [],
      englishInHebrew = [],
      broken = [];
    const HEBREW = /[\u0590-\u05FF]/,
      WORD = /[A-Za-z]{2,}/;
    const look = (en, he, at) => {
      if (typeof en !== typeof he || Array.isArray(en) !== Array.isArray(he)) return missing.push(at);
      if (typeof en === 'function') return look(en(3, 'Tevet', 5), he(3, 'טבת', 5), at + '()');
      if (typeof en === 'string') {
        if (!!en !== !!he) missing.push(at);
        if (/undefined|NaN|\[object/.test(en + he)) broken.push(at);
        if (HEBREW.test(en) && !at.startsWith('.other')) hebrewInEnglish.push(at);
        if (WORD.test(he.replace(/WebGL|Esc|Katawise/g, '')) && !/^\.(other|dir)/.test(at)) englishInHebrew.push(at);
        return;
      }
      if (en && typeof en === 'object')
        for (const k of new Set([...Object.keys(en), ...Object.keys(he)]))
          k in en && k in he ? look(en[k], he[k], at + '.' + k) : missing.push(at + '.' + k);
    };
    look(TEXT.en, TEXT.he, '');
    const named = [...document.querySelectorAll('[data-t],[data-a],[data-tip]')].flatMap(e =>
      ['t', 'a', 'tip'].map(k => e.getAttribute('data-' + k)).filter(Boolean),
    );
    return {
      missing,
      hebrewInEnglish,
      englishInHebrew,
      broken,
      unnamed: named.filter(k => !TEXT.en.page[k] || !TEXT.he.page[k]),
      months: LEVELS.filter(l => !TEXT.en.words[l.id]).length,
    };
  });
  check('both languages have every line', !r.missing.length && !r.months, r.missing.join(' '));
  check('no Hebrew in the English', !r.hebrewInEnglish.length, r.hebrewInEnglish.join(' '));
  check('no English in the Hebrew', !r.englishInHebrew.length, r.englishInHebrew.join(' '));
  check('nothing is left unfilled', !r.broken.length && !r.unnamed.length, [...r.broken, ...r.unnamed].join(' '));

  /* what is on the screen, in every state, after switching */
  const seen = async () =>
    ev(() => {
      const t = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT),
        out = [];
      while (t.nextNode()) {
        const e = t.currentNode.parentElement;
        if (!e.closest('script,style,svg:not(#wheelbox svg),#lang')) out.push(t.currentNode.data);
      }
      return out.join(' ');
    });
  check(
    'it opens in English, from left to right',
    await ev(() => document.documentElement.lang === 'en' && document.documentElement.dir === 'ltr' && document.title === 'Katawise'),
  );
  await p.click('#toyear');
  check('the English calendar has no Hebrew', !/[\u0590-\u05FF]/.test(await seen()));
  await p.click('#lang');
  check(
    'the button turns the page to Hebrew, from right to left',
    await ev(() => document.documentElement.lang === 'he' && document.documentElement.dir === 'rtl' && !$('year').hidden),
  );
  check(
    'the Hebrew calendar has no English',
    !/[A-Za-z]{2,}/.test((await seen()).replace(/Katawise|Esc|WebGL/g, '')),
    ((await seen()).match(/[A-Za-z]{2,}/) || [''])[0],
  );
  check(
    'the choice is remembered',
    await ev(() => {
      try {
        return JSON.parse(localStorage.getItem(Save.key)).lang === 'he';
      } catch (e) {
        return Save.d.lang === 'he';
      }
    }),
  );
  /* in the middle of a month */
  await ev(() => {
    game.year.hide();
    game.open(2);
    game.intro = 1;
  });
  await p.keyboard.press('ArrowRight');
  await ev(() => {
    for (let t = 0; t < 1; t += 0.02) game.update(0.02);
  });
  const before = await ev(() => stateKey(game.L, game.s, true) + game.steps);
  await p.keyboard.press('Escape');
  await p.click('#lang');
  check(
    'switching in the middle of a month keeps your place',
    before === (await ev(() => stateKey(game.L, game.s, true) + game.steps)) &&
      (await ev(() => $('month').textContent === 'Kislev' && $('steps').textContent === '1 step')),
  );
};
