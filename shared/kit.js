/* Small things every game uses: colours and chance */
const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const lin = s => hex(s).map(v => Math.pow(v / 255, 2.2));
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (c, k) => [Math.max(0, Math.min(255, c[0] * k)), Math.max(0, Math.min(255, c[1] * k)), Math.max(0, Math.min(255, c[2] * k))];
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (R, a) => a[(R() * a.length) | 0];

/* Keep it smooth: draw fewer pixels on a slow machine, and undo that if it did not help.
   A screen shows whole frames only, so one small step may change nothing: three are tried before giving up. */
function adapt(g, raw) {
  const f = g.frames,
    E = g.stage.E,
    least = 0.42;
  if (raw < 0.001 || g.noAdapt || g.time < 1.5) return;
  f.push(raw);
  g.span = (g.span || 0) + raw;
  if (f.length < 50 && !(f.length > 7 && g.span > 2)) return;
  const m = f.slice().sort((a, b) => a - b)[f.length >> 1];
  f.length = 0;
  g.span = 0;
  const less = k => {
      E.scale = Math.max(least, E.scale * k);
    },
    t = g.tried;
  if (t && m >= t.m * 0.93) {
    if (t.n++ < 2 && E.scale > least) less(0.8);
    else {
      E.scale = t.scale;
      g.noAdapt = true;
    }
    return;
  }
  g.tried = null;
  if (m > 0.024 && E.scale > least) {
    g.tried = { m, scale: E.scale, n: 0 };
    less(m > 0.04 ? 0.7 : 0.84);
  }
}
