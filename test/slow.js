/* The picture gets coarser on slow machines, and only when that helps. The machines here are pretend ones:
   a frame costs a fixed time and a time per pixel, and is shown on a whole refresh of the screen. */
module.exports = async ({ check, open }) => {
  const { ev } = await open();
  const run = (fixed, pixels, hz, cap) =>
    ev(
      ([fixed, pixels, hz, cap]) => {
        const E = game.stage.E;
        Object.assign(game, { noAdapt: false, tried: null, span: 0, time: 10 });
        game.frames.length = 0;
        E.scale = 1;
        let last = 0;
        for (let T = 0; T < 40; T += last) {
          last = Math.max(cap || 0, Math.ceil((fixed + pixels * E.scale ** 2) * hz - 1e-6) / hz);
          game.adapt(last);
        }
        game.noAdapt = true;
        return { scale: E.scale, fps: Math.round(1 / last) };
      },
      [fixed, pixels, hz, cap],
    );
  let r = await run(0.002, 0.006, 60);
  check('a fast machine is left alone', r.scale === 1, r.fps + ' fps');
  r = await run(0.003, 0.027, 60);
  check('30 ms a frame becomes smooth', r.fps === 60, 'at ' + r.scale.toFixed(2) + ' of the resolution');
  r = await run(0.005, 0.055, 60);
  check('60 ms a frame becomes smooth', r.fps === 60, 'at ' + r.scale.toFixed(2) + ' of the resolution');
  r = await run(0.002, 0.006, 60, 1 / 30);
  check('a screen that is held at 30 fps keeps its sharpness', r.scale === 1);
  r = await run(0.04, 0.002, 60);
  check('so does a machine that is slow for another reason', r.scale === 1);
};
