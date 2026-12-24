/* Mouse, dial and buttons. */
module.exports = async ({ check, open }) => {
  const { p, ev, adv } = await open({ width: 1100, height: 700 });
  const at = () => ev(() => ({ r: game.s.r, x: game.V.x, z: game.V.z, steps: game.steps }));
  await ev(() => {
    game.open(0);
    game.intro = 1;
    game.introHop = false;
    game.V.float = 0;
  });
  await adv(1.5);
  const b = await p.locator('#dial').boundingBox(),
    cx = b.x + b.width / 2,
    cy = b.y + b.height / 2,
    R = 60;
  const drag = async to => {
    await p.mouse.move(cx + R, cy);
    await p.mouse.down();
    for (let a = 0; a <= to; a += 0.1) await p.mouse.move(cx + R * Math.cos(a), cy + R * Math.sin(a));
  };
  await drag(0.7);
  const peek = await ev(() => game.theta);
  await p.mouse.up();
  await adv(1.2);
  check('dragging the dial a little only peeks', peek > 0.4 && (await at()).r === 0 && (await at()).steps === 0);
  await drag(1.2);
  await p.mouse.up();
  await adv(1.2);
  check('dragging it past the middle turns', (await at()).r === 1);
  await p.mouse.click(cx, cy);
  await adv(1.3);
  check('pressing it turns back', (await at()).r === 0);
  const spot = await ev(() => {
    const q = M4.pt(game.lastF.vp, 2 - game.V.x, 1, 4),
      c = $('view').getBoundingClientRect();
    return [((q[0] + 1) / 2) * c.width, ((1 - q[1]) / 2) * c.height];
  });
  await p.mouse.click(spot[0], spot[1]);
  await adv(1.6);
  let s = await at();
  check('clicking a square walks there', s.x === 2 && s.z === 4);
  await p.click('#b-undo');
  await adv(0.6);
  check('undo takes back one step', (await at()).steps === s.steps - 1);
  await p.click('#b-hint');
  await adv(0.5);
  check('a hint shows the way', await ev(() => game.trail.length > 0 || game.dialWake > 0));
  s = await at();
  await p.keyboard.press('Space');
  await adv(1.3);
  check('the space bar still turns after a button was pressed', (await at()).r !== s.r);
  await p.click('#b-again');
  await adv(0.9);
  s = await at();
  check('starting over goes back to the first square', s.r === 0 && s.steps === 0 && s.x === 1 && s.z === 2);
};
