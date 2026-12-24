/* Nobody listens to the music in a test, but it can be measured: heard in every season, never clipped, and the effects are not lost under it. */
module.exports = async ({ check, open }) => {
  const { ev } = await open();
  const music = await ev(async () => {
    const out = [];
    for (const w of [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
      [0.62, 1, 0.62, 0.34],
    ]) {
      const rate = 32000,
        sec = 20,
        C = new OfflineAudioContext(2, rate * sec, rate),
        old = window.AudioContext;
      window.AudioContext = function () {
        return C;
      };
      const s = new Sound();
      s.on = true;
      s.start();
      clearInterval(s.timer);
      window.AudioContext = old;
      s.mix(w, [0, 0.5, -0.5, 0.8], w[0] && w[1] ? 1 : 0, true);
      s.w = w;
      for (let k = 0; k < 95; k++) s.beat(k, 0.1 + k * 0.198);
      const a = (await C.startRendering()).getChannelData(0);
      let peak = 0,
        sum = 0;
      for (const v of a) {
        peak = Math.max(peak, Math.abs(v));
        sum += v * v;
      }
      out.push({ peak, rms: Math.sqrt(sum / a.length) });
    }
    return out;
  });
  check(
    'every season has music',
    music.every(m => m.rms > 0.02),
    'loudness ' + music.map(m => m.rms.toFixed(3)).join(' '),
  );
  check(
    'nothing is clipped',
    music.every(m => m.peak < 0.99),
    'peaks ' + music.map(m => m.peak.toFixed(2)).join(' '),
  );
  const effects = await ev(async () => {
    const out = {},
      all = {
        step: s => s.foot(0),
        wood: s => s.foot(1, 'wood'),
        bump: s => s.bump(),
        push: s => s.push(),
        splash: s => s.splash(),
        turn: s => s.turn(true),
        plate: s => s.plate(true),
        gate: s => s.gate(true),
        yarn: s => s.yarn(),
        win: s => s.win(),
        meow: s => s.meow(),
        purr: s => s.purr(2),
      };
    for (const [name, play] of Object.entries(all)) {
      const rate = 32000,
        C = new OfflineAudioContext(2, rate * 2, rate),
        old = window.AudioContext;
      window.AudioContext = function () {
        return C;
      };
      const s = new Sound();
      s.start();
      clearInterval(s.timer);
      window.AudioContext = old;
      s.music.gain.value = 0;
      s.ok = () => true;
      play(s);
      let peak = 0;
      for (const v of (await C.startRendering()).getChannelData(0)) peak = Math.max(peak, Math.abs(v));
      out[name] = peak;
    }
    return out;
  });
  const faint = Object.entries(effects)
    .filter(([, v]) => v < 0.03)
    .map(([k]) => k);
  check('every effect makes a sound', !faint.length, faint.join(' '));
};
