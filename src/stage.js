/* ---------------------------------------------------------------
   Stage. Knows where the camera and the sun are and builds one frame.
   --------------------------------------------------------------- */
const SUN = (() => {
  const v = [-0.5, 0.8, 0.42],
    l = Math.hypot(...v);
  return new Float32Array(v.map(a => a / l));
})();
const TESS = (() => {
  const v = [];
  for (let i = 0; i < 16; i++) v.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
  const e = [];
  for (let i = 0; i < 16; i++) for (let b = 0; b < 4; b++) if (!(i & (1 << b))) e.push([i, i | (1 << b)]);
  return { v, e };
})();

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

class Stage {
  constructor(canvas) {
    this.E = new Engine(canvas);
    const M = buildModels();
    this.models = this.E.store(M.boxes);
    this.R = M.R;
    this.world = null;
    this.lineData = new Float32Array(32 * 4);
  }
  setWorld(L, seed) {
    if (this.world) this.E.drop(this.world.store);
    const W = buildWorld(L, seed);
    this.world = { store: this.E.store(W.boxes), at: W.at, L };
  }
  sky(season) {
    return SKY[((season % 4) + 4) % 4];
  }
  /* s: px pw y z theta time cam{yaw pitch dist u y z} intro win warp fade things[] cast */
  frame(s) {
    const E = this.E,
      asp = E.canvas.clientWidth / Math.max(1, E.canvas.clientHeight),
      cos = Math.cos(s.theta),
      sin = Math.sin(s.theta),
      c = Math.abs(cos) < 1e-4 ? 0 : cos,
      n = Math.abs(sin) < 1e-4 ? 0 : sin;
    const cam = s.cam,
      near = 4,
      far = 90,
      tgt = [cam.u, cam.y, cam.z],
      cp = Math.cos(cam.pitch),
      eye = [tgt[0] + cam.dist * Math.sin(cam.yaw) * cp, tgt[1] + cam.dist * Math.sin(cam.pitch), tgt[2] + cam.dist * Math.cos(cam.yaw) * cp];
    const p = M4.persp(cam.fov || 0.5, asp, near, far);
    if (cam.sx) p[8] = cam.sx;
    if (cam.sy) p[9] = cam.sy;
    const v = M4.look(eye, tgt, [0, 1, 0]),
      vp = M4.mul(p, v);
    const px = s.px + 0.0137,
      pw = s.pw + 0.0113,
      an = px * c + pw * n;
    /* sun matrix, snapped so that shadows do not crawl */
    const sz = 15.5,
      lt = [0, s.y, s.z - 0.5],
      lv = M4.look([lt[0] + SUN[0] * 34, lt[1] + SUN[1] * 34, lt[2] + SUN[2] * 34], lt, [0, 1, 0]),
      lp = M4.ortho(sz, 4, 70);
    let lvp = M4.mul(lp, lv);
    const q = M4.pt(lvp, -an, 0, 0),
      k = E.shadowSize / 2;
    lvp[12] += (Math.round(q[0] * k) - q[0] * k) / k;
    lvp[13] += (Math.round(q[1] * k) - q[1] * k) / k;
    const hyper = s.hyper === undefined ? n * n * (3 - 2 * Math.abs(n)) : s.hyper,
      wide = clamp(3.4 + cam.dist * Math.tan((cam.fov || 0.5) / 2) * asp * 1.5, 7.5, 18),
      reach = (this.reach = s.reach ? wide + (s.reach - wide) * hyper : wide);
    const sliced = this.world && !s.noWorld ? worldDraws(this.world.store, this.world.at, this.world.L.X, px, pw, c, n, reach) : [];
    for (const t of s.things || []) {
      // sliced objects repeat every four seasons
      const r = this.R[t.name];
      if (t.once) {
        sliced.push({ s: this.models, first: r[0], count: r[1], x: t.x, y: t.y, z: t.z, w: t.w, intro: 1 });
        continue;
      }
      const span = Math.abs(n) < 1e-3 ? 0 : Math.ceil((reach * Math.abs(n)) / 4) + 1,
        b = Math.round((pw - t.w) / 4);
      for (let i = -span; i <= span; i++)
        sliced.push({ s: this.models, first: r[0], count: r[1], x: t.x, y: t.y, z: t.z, w: t.w + (b + i) * 4, tint: t.tint, noShadow: t.noShadow });
    }
    const S = s.skyMix || this.sky(Math.round(s.pw));
    if (hyper > 0.01) this.tesseract(s.time, asp, hyper);
    return {
      slice: [px, pw, c, n],
      time: s.time,
      hyper,
      p,
      v,
      vp,
      ip: M4.inv(p),
      near,
      dist: cam.dist,
      eye: new Float32Array(eye),
      hero: new Float32Array([0, s.y, s.z]),
      win: s.win === undefined ? 1 : s.win,
      L: SUN,
      lvp,
      light: LIGHT,
      sky: S,
      sliced,
      actors: s.cast ? s.cast.list : [],
      intro: s.intro === undefined ? 1 : s.intro,
      wind: s.still ? 0.15 : 1,
      far: reach - 0.4,
      warp: s.warp || 0,
      fade: s.fade || 0,
      fadeC: s.fadeC,
      tilt: s.tilt === undefined ? 0.85 : s.tilt,
      flakes: s.flakes === undefined ? 230 : s.flakes,
      flakeA: s.flakeA === undefined ? 1 : s.flakeA,
      lines: hyper > 0.01 ? { n: 32, data: this.lineData, wid: 1.5, col: [0.1, 0.42, 0.5, 0.55 * hyper] } : null,
    };
  }
  tesseract(t, asp, k) {
    const P = [];
    for (const q of TESS.v) {
      let [x, y, z, w] = q,
        a = t * 0.11,
        b = t * 0.07 + 0.5,
        d;
      d = x * Math.cos(a) - w * Math.sin(a);
      w = x * Math.sin(a) + w * Math.cos(a);
      x = d;
      d = y * Math.cos(b) - z * Math.sin(b);
      z = y * Math.sin(b) + z * Math.cos(b);
      y = d;
      d = x * Math.cos(0.6) - z * Math.sin(0.6);
      z = x * Math.sin(0.6) + z * Math.cos(0.6);
      x = d;
      const f = 1.9 / (3.1 - w),
        g = 2.6 / (4.6 - z * f),
        s = f * g * (0.55 + 0.5 * k);
      P.push([((x * s) / asp) * 0.95 + 0.02, y * s * 0.95 + 0.12]);
    }
    TESS.e.forEach(([a, b], i) => {
      this.lineData.set([P[a][0], P[a][1], P[b][0], P[b][1]], i * 4);
    });
  }
  draw(s) {
    this.E.render(this.frame(s));
  }
  /* where does a pointer hit the ground of the current slice? */
  ray(s, nx, ny) {
    const F = this.last || this.frame(s),
      iv = M4.inv(F.vp),
      a = M4.pt(iv, nx, ny, -1),
      b = M4.pt(iv, nx, ny, 1),
      d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = Math.hypot(...d);
    return { o: a, d: d.map(q => q / l) };
  }
}
