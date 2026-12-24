/* Not a test: pictures of the main screens, for looking at.  npm test -- shots [he] [phone] [wide] */
module.exports = async ({ open, args }) => {
  const lang = args.includes('he') ? 'he' : 'en',
    phone = args.includes('phone'),
    wide = args.includes('sideways');
  const size = phone ? { width: 390, height: 780, touch: true } : wide ? { width: 844, height: 390, touch: true } : { width: 1280, height: 720 };
  const { p, ev, adv, shot } = await open(size),
    name = n => [n, lang, phone ? 'phone' : wide ? 'sideways' : 'wide'].join('-');
  if (lang !== 'en') await p.click('#lang');
  await adv(3);
  await shot(name('1-title'));
  await adv(4.6);
  await shot(name('2-title-turned'));
  await p.click('#go');
  await adv(7);
  await shot(name('3-first'));
  await p.keyboard.press('ArrowRight');
  await adv(1.4);
  await p.keyboard.press('Space');
  await adv(1.5);
  await shot(name('4-turned'));
  for (const k of ['ArrowRight', 'Space', 'ArrowRight', 'ArrowRight', 'ArrowRight']) {
    await p.keyboard.press(k);
    await adv(1.4);
  }
  await shot(name('5-ghost'));
  for (const k of ['Space', 'ArrowLeft']) {
    await p.keyboard.press(k);
    await adv(1.4);
  }
  await adv(4);
  await shot(name('6-end'));
  await ev(() => {
    game.title();
    game.year.show();
  });
  await shot(name('7-calendar'));
};
