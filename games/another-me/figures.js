/* ---------------------------------------------------------------
   Figures. You and your echoes: one little round body, drawn from the paths alone, so the clock may
   run forward, backward, or stop between two turns.
   --------------------------------------------------------------- */
const TALL = 0.52; // from the feet of a body to the feet of whoever stands on its head
const ME = hex('#fff1dc'),
  BULB = hex('#ff5747'),
  ECHO = ['#a987ff', '#ff9a45', '#37d3d6', '#ff7fc2'].map(hex);

const glide = f => f * f * (3 - 2 * f);
const heading = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

/* Where everybody is at a moment between two turns. Bodies on one cell stand on each other's heads, the earliest one at the bottom. */
function poses(L, paths, clock) {
  const t = Math.floor(clock + 1e-6),
    f = Math.max(0, clock - t);
  const spots = u => {
    const n = {};
    return paths.map(p => {
      const c = whereIs(L, p, u),
        up = (n[c] = (n[c] ?? -1) + 1);
      return { c, up, x: cellX(L, c), z: cellZ(L, c), y: (L.cells[c].high ? HIGH : 0) + up * TALL };
    });
  };
  const from = spots(t),
    to = spots(t + 1);
  return paths.map((p, j) => {
    const a = from[j],
      b = to[j],
      moves = t + 1 < p.length && p[t + 1] !== p[t];
    const o = { x: a.x, y: a.y, z: a.z, size: 1, stride: moves && f ? f : 0, asleep: t >= p.length - 1, head: null };
    // on two pads: into the near one, out of the far one
    const via = moves && L.cells[p[t + 1]]?.k === 'pad' ? L.cells[p[t + 1]].to : -1;
    if (f) {
      const goal = via < 0 ? b : { x: cellX(L, via), z: cellZ(L, via), y: L.cells[via].high ? HIGH : 0 },
        e = glide(via < 0 ? f : Math.min(1, f * 2));
      o.x += (goal.x - a.x) * e;
      o.z += (goal.z - a.z) * e;
      o.y +=
        (goal.y - a.y) * e +
        (moves || a.y !== b.y ? Math.sin(Math.PI * Math.min(1, via < 0 ? f : f * 2)) * (0.1 + Math.abs(goal.y - a.y) * 0.35) : 0);
      if (via >= 0) {
        o.size = f < 0.5 ? 1 - glide(clamp((f - 0.3) / 0.2, 0, 1)) : glide(clamp((f - 0.5) / 0.3, 0, 1));
        if (f >= 0.5) Object.assign(o, { x: b.x, y: b.y, z: b.z });
      }
    }
    o.up = (f < 0.5 ? a : b).up;
    o.under = (f < 0.5 ? from : to).some(q => q.c === (f < 0.5 ? a : b).c && q.up === (f < 0.5 ? a : b).up + 1);
    // looking where the last step went
    for (let u = Math.min(moves && f ? t + 1 : t, p.length - 1); u > 0; u--)
      if (p[u] !== p[u - 1]) {
        const pad = L.cells[p[u]]?.k === 'pad' ? L.cells[p[u]].to : -1,
          q = whereIs(L, p, u - 1),
          g = pad < 0 ? cellOf(L, p[u], u) : pad;
        o.head = heading({ x: cellX(L, q), z: cellZ(L, q) }, { x: cellX(L, g), z: cellZ(L, g) });
        break;
      }
    return o;
  });
}

/* One body. o: a pose, with ry (where it looks), skin, bulb, ghost, flash, time and n, its number. put(name, matrix, how) draws a model. */
function drawBody(put, o) {
  const step = Math.sin(o.stride * Math.PI),
    breath = Math.sin(o.time * 2.6 + o.n * 1.3) * 0.012,
    s = Math.max(0.001, o.size),
    tall = (1 + breath + step * 0.07) * (o.under ? 0.95 : 1) * (o.asleep ? 0.97 : 1),
    M = M4.trs(o.x, o.y, o.z, o.ry, step * 0.1, 0, s * (2 - tall), s * tall, s * (2 - tall)),
    how = { ghost: o.ghost, flash: o.flash },
    on = (name, x, y, z, rx, more) => put(name, M4.mul(M, M4.trs(x, y, z, 0, rx, 0, 1, 1, 1)), { ...how, ...more });
  put('body', M, { ...how, tint: o.skin });
  const blinks = o.asleep || (o.time * 0.9 + o.n * 1.7) % 3.7 < 0.13;
  put(blinks ? 'lids' : 'eyes', M, { flash: o.flash }); // the face of an echo is not see-through, or nobody would see it
  for (const side of [-1, 1]) {
    const swing = Math.sin(o.stride * Math.PI * 2) * side;
    on('foot', side * 0.125, 0.056 + Math.max(0, swing) * 0.05, swing * 0.09 + 0.01, 0, { tint: shade(o.skin, 0.82) });
  }
  if (!o.under)
    on('stem', 0, 0.62, 0, (o.asleep ? 0.5 : 0) - step * 0.7 + Math.sin(o.time * 2.1 + o.n * 2) * 0.09, {
      ghost: 0,
      tint: o.bulb,
      glow: o.asleep ? 0.05 : 0.45,
    });
}
