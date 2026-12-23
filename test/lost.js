/* A phone can take the graphics away when it switches apps. The picture has to come back by itself. */
module.exports = async ({ check, open }) => {
  const { p, ev, adv } = await open({ width: 700, height: 480 });
  await ev(() => {
    game.open(4);
    game.intro = 1;
    game.introHop = false;
    game.V.float = 0;
    window.ext = game.stage.E.gl.getExtension('WEBGL_lose_context');
  });
  await adv(1);
  const bright = async () => {
    const jpg = (await p.screenshot({ type: 'jpeg', quality: 40, clip: { x: 200, y: 100, width: 300, height: 260 } })).length;
    return jpg;
  };
  const before = await bright();
  await ev(() => window.ext.loseContext());
  await p.waitForTimeout(300);
  check('losing the graphics is noticed', await ev(() => game.stage.E.lost));
  await ev(() => game.stage.E.gl.getError()); // the loss itself is reported once
  await p.keyboard.press('ArrowDown');
  await adv(0.6);
  await ev(() => window.ext.restoreContext());
  await p.waitForTimeout(600);
  await adv(1);
  const after = await bright();
  check(
    'the picture comes back',
    !(await ev(() => game.stage.E.lost)) && after > before * 0.6,
    Math.round((after / before) * 100) + '% of the detail',
  );
  check('without errors', (await ev(() => game.stage.E.gl.getError())) === 0);
};
