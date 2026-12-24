/* ---------------------------------------------------------------
   Stage. The camera, the light from morning to night, and everything that moves. It gets the paths and
   a moment between two turns, and makes one picture of them.
   --------------------------------------------------------------- */
const SUN = (() => {
  const v = [-0.5, 0.8, 0.42],
    l = Math.hypot(...v);
  return new Float32Array(v.map(a => a / l));
})();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const VIEW = 0.5; // how wide the camera sees, in radians
const LOW = 0.3; // how high the beams fly

/* moment, sky above, sky below, glow of the sun, its light, light from the sky, light from the ground, stars */
const DAY = [
  [0, '#8fb2ec', '#ffdcc6', [1, 0.62, 0.42], [1.78, 1.45, 1.15], [0.44, 0.5, 0.7], [0.36, 0.3, 0.26], 0],
  [0.25, '#4fb4e0', '#dff5ee', [0.7, 0.66, 0.4], [1.95, 1.8, 1.5], [0.42, 0.58, 0.74], [0.28, 0.3, 0.22], 0],
  [0.5, '#2f9fdc', '#ffecc0', [1.05, 0.74, 0.3], [2.08, 1.78, 1.25], [0.44, 0.55, 0.68], [0.42, 0.33, 0.2], 0],
  [0.7, '#9a5a9c', '#ffb57e', [1.2, 0.5, 0.2], [2.05, 1.22, 0.74], [0.48, 0.42, 0.64], [0.42, 0.25, 0.2], 0],
  [0.85, '#27306e', '#b5648f', [0.7, 0.3, 0.3], [1.15, 0.78, 0.9], [0.4, 0.42, 0.78], [0.28, 0.22, 0.32], 0.45],
  [1, '#0b1238', '#23315e', [0.1, 0.1, 0.2], [0.78, 0.96, 1.45], [0.36, 0.46, 0.88], [0.18, 0.24, 0.42], 1],
].map(([t, a, b, ...rest]) => [t, lin(a), lin(b), ...rest]);
function daylight(t) {
  const i = Math.max(
      1,
      DAY.findIndex(d => d[0] >= Math.min(t, 1)),
    ),
    [a, b] = [DAY[i - 1], DAY[i]],
    k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1),
    at = n => mixc(a[n], b[n], k),
    four = c => new Float32Array([...c, ...c, ...c, ...c]); // the engine has one light for every season; here they are all alike
  return { sky: { t: at(1), b: at(2), g: at(3) }, light: { sun: four(at(4)), amb: four(at(5)), bnc: four(at(6)) }, night: a[7] + (b[7] - a[7]) * k };
}

class Stage {
  constructor(canvas) {
    this.E = new Engine(canvas);
    this.shapes = new Map();
    this.own = [];
    this.bits = [];
    this.turns = [];
    this.face = 0;
    this.room = { left: 12, right: 12, top: 70, bottom: 130 };
  }
  /* One model in one colour, made when it is first needed */
  shape(name, tint, glow) {
    const key = `${name} ${tint} ${glow}`;
    if (!this.shapes.has(key)) this.shapes.set(key, this.E.storeMesh(bake([[name, {}, { tint, glow }]])));
    return this.shapes.get(key);
  }
  setIsland(L, world, day) {
    for (const s of this.own) this.E.drop(s);
    Object.assign(this, { L, world, day });
    this.fit();
    const look = lookOf(world),
      { parts, doors } = buildIsland(L, look, this.face),
      { isles, mist } = buildAround(L, look);
    this.land = this.E.storeMesh(bake(parts, look));
    this.isles = this.E.storeMesh(bake(isles, look));
    this.doors = doors.map(d => ({ ...d, s: this.E.storeMesh(bake(d.parts, look)), open: 0 }));
    this.mist = mist;
    this.own = [this.land, this.isles, ...this.doors.map(d => d.s)];
    this.down = L.plates.map(() => 0);
    this.bits = [];
    this.turns = [];
    this.flakes = day > 0.8 ? 2 : ({ heavy: 3, clouds: 0 }[world] ?? 1); // fireflies, leaves, snow, petals
  }
  /* The camera: as near as it can be with the whole island in the free part of the screen, from the side that shows it larger */
  fit() {
    const { L, room } = this,
      c = this.E.canvas,
      W = Math.max(1, c.clientWidth),
      H = Math.max(1, c.clientHeight),
      tan = Math.tan(VIEW / 2),
      free = { l: (room.left / W) * 2 - 1, r: 1 - (room.right / W) * 2, b: (room.bottom / H) * 2 - 1, t: 1 - (room.top / H) * 2 };
    const points = L.cells.flatMap((cell, i) => {
      if (cell.k === 'sky') return [];
      const [x, z, y] = [cellX(L, i), cellZ(L, i), cell.high ? HIGH : 0];
      return [-0.5, 0.5].flatMap(a => [-0.5, 0.5].flatMap(b => [[x + a, y + (cell.k === 'exit' ? 1.2 : 0.55), z + b], [x + a, -0.5, z + b]])); // prettier-ignore
    });
    const tries = [0, Math.PI / 2].map(face => {
      const yaw = face + 0.3,
        pitch = 0.92,
        [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
      let dist = 20,
        box;
      for (let n = 0; n < 8; n++) {
        box = [9, -9, 9, -9];
        for (const [x, y, z] of points) {
          const far = Math.max(1, dist - (x * sy * cp + y * sp + z * cy * cp)) * tan,
            u = (x * cy - z * sy) / far / (W / H),
            v = (-x * sy * sp + y * cp - z * cy * sp) / far;
          box = [Math.min(box[0], u), Math.max(box[1], u), Math.min(box[2], v), Math.max(box[3], v)];
        }
        dist = Math.max(11, dist * Math.max((box[1] - box[0]) / (free.r - free.l), (box[3] - box[2]) / (free.t - free.b)));
      }
      return { face, yaw, pitch, dist, sx: (box[0] + box[1]) / 2 - (free.l + free.r) / 2, sy: (box[2] + box[3]) / 2 - (free.b + free.t) / 2 };
    });
    this.cam = tries[1].dist < tries[0].dist * 0.88 ? tries[1] : tries[0];
    this.face = this.cam.face;
  }
  /* After the size of the screen changed */
  refit() {
    const face = this.face;
    this.fit();
    if (this.face !== face) this.setIsland(this.L, this.world, this.day);
  }

  burst(x, y, z, colors, n, speed = 2.2) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        v = speed * (0.4 + Math.random() * 0.8);
      this.bits.push({
        x,
        y,
        z,
        vx: Math.cos(a) * v * 0.6,
        vy: v * (0.7 + Math.random() * 0.7),
        vz: Math.sin(a) * v * 0.6,
        age: 0,
        life: 0.6 + Math.random() * 0.8,
        tint: pick(Math.random, colors),
      });
    }
  }

  /* s: paths (the last one is yours), clock, time, dt, rise (the island is still coming up), zap (you were just hit),
     leave (you are going through the gate), idle (seconds without a step), nudge ([x, z], you walked into something) */
  frame(s) {
    const { L, E, cam, face } = this,
      { paths, clock, time, dt } = s,
      t = Math.round(clock),
      now = view(L, paths, t),
      soon = 1 - Math.exp(-dt * 14),
      list = (this.list = []);
    const put = (name, m, { tint, glow, ghost, flash, noShadow } = {}) =>
      list.push({ s: this.shape(name, tint, glow), m: m.length ? m : placed(m), ghost, tint: flash, noShadow });
    const still = placed({});
    list.push({ s: this.land, m: still }, { s: this.isles, m: placed({ y: Math.sin(time * 0.5) * 0.12 }), noShadow: true });
    for (const c of this.mist)
      put(
        'bank',
        { x: Math.sin(c.a + time * 0.006) * c.far * 1.3, y: c.y, z: Math.cos(c.a + time * 0.006) * c.far, ry: c.a, s: c.s },
        { noShadow: true },
      );

    for (const d of this.doors) {
      d.open += ((now.on[d.c] || now.at.includes(d.at) ? 1 : 0) - d.open) * soon;
      const o = d.open;
      if (!d.bridge) list.push({ s: d.s, m: placed({ x: d.x, y: d.y - 0.64 * o, z: d.z }) });
      else {
        if (o > 0.02) list.push({ s: d.s, m: placed({ x: d.x, y: d.y - (1 - o) * 0.9, z: d.z, s: 0.5 + 0.5 * o }) });
        if (o < 0.6) list.push({ s: d.s, m: placed({ x: d.x, y: d.y - 0.03, z: d.z, s: 0.98 }), ghost: 0.25 });
      }
    }
    const corner = (a, b) => ({ x: a * Math.cos(face) + b * Math.sin(face), z: b * Math.cos(face) - a * Math.sin(face) });
    const spots = (n, i) => corner((i - (n - 1) / 2) * 0.17, 0.4);
    L.plates.forEach((p, i) => {
      const x = cellX(L, p.at),
        z = cellZ(L, p.at),
        base = (L.cells[p.at].high ? HIGH : 0) + (p.need > 1 ? 0.085 : 0.045),
        tint = TINT[p.c],
        crowd = now.at.filter(c => c === p.at).length;
      let ago = 0;
      while (ago <= Math.min(p.hold, t) && paths.filter(q => whereIs(L, q, t - ago) === p.at).length < p.need) ago++;
      const on = ago <= Math.min(p.hold, t);
      this.down[i] += ((crowd >= p.need ? 1 : crowd ? 0.45 : 0) - this.down[i]) * soon;
      put(`knob${p.c}`, { x, y: base - 0.015 - this.down[i] * 0.085, z, ry: face }, { tint, glow: on ? 0.3 : undefined });
      put('frame', { x, y: base - 0.045, z }, { tint, glow: on ? 0.5 : undefined });
      const pips = p.need > 1 ? p.need : p.hold && p.hold < 99 ? p.hold : 0,
        lit = p.need > 1 ? crowd : on ? p.hold - ago : 0;
      for (let n = 0; n < pips; n++) {
        const q = spots(pips, n);
        put(
          'pip',
          { x: x + q.x, y: base + 0.03, z: z + q.z, s: 1.25 },
          { tint: n < lit ? [255, 250, 225] : [58, 66, 84], glow: n < lit ? 0.5 : undefined },
        );
      }
      const back = corner(0.33, -0.33);
      if (p.hold === Infinity)
        put('stick', { x: x + back.x, y: base + 0.02, z: z + back.z, ry: face, rz: on ? -0.65 : 0.65 }, { tint, glow: on ? 0.5 : undefined });
      else if (p.hold) put('glass', { x: x + back.x, y: base + 0.19, z: z + back.z, rx: on && ago ? time * 5 : 0 }, { tint });
    });
    for (const e of L.eyes) {
      const lit = now.beams.some(b => b && b.end === e.at);
      put(lit ? 'shut' : 'eye', { x: cellX(L, e.at), z: cellZ(L, e.at), ry: face + 0.2 }, { tint: TINT[e.c], glow: lit ? undefined : 0.3 });
    }

    /* the beams, and thin lines where a blinking one is going to be */
    L.lamps.forEach((lamp, i) => {
      const b = now.beams[i],
        { way, end, body } = b || beamWay(L, lamp, now.at, c => !now.on[c]);
      if (lamp.beat.length > 1)
        for (let n = 0; n < Math.min(6, lamp.beat.length); n++) {
          const q = corner((n - (Math.min(6, lamp.beat.length) - 1) / 2) * 0.13, 0.05),
            red = shines(lamp, t + n);
          put(
            'pip',
            { x: cellX(L, lamp.at) + q.x, y: 0.6, z: cellZ(L, lamp.at) + q.z, s: n ? 1 : 1.7 },
            { tint: red ? [255, 70, 85] : [52, 62, 84], glow: red ? (n ? 0.35 : 0.8) : undefined },
          );
        }
      let d = lamp.d,
        from = { x: cellX(L, lamp.at) + GO[d][0] * 0.42, z: cellZ(L, lamp.at) + GO[d][1] * 0.42 };
      const ray = (to, fade = 1) => {
        const len = Math.abs(to.x - from.x) + Math.abs(to.z - from.z),
          thick = b ? 1 + Math.sin(time * 30) * 0.12 : 0.4;
        if (len > 0.01) {
          put(
            'beam',
            { ...from, y: LOW, ry: ALONG[d], s: [len, thick, thick] },
            { noShadow: true, ghost: b ? fade % 1 : (shines(lamp, t + 1) ? 0.5 : 0.25) * fade },
          );
          if (b) put('haze', { ...from, y: LOW, ry: ALONG[d], s: [len, 1, 1] }, { ghost: 0.3 * fade });
        }
        from = to;
      };
      for (const c of way) {
        const cell = L.cells[c],
          x = cellX(L, c),
          z = cellZ(L, c);
        if (cell.turn) {
          ray({ x, z });
          d = cell.turn[d];
        } else if (c === end) {
          const stop = body ? 0.26 : cell.high ? 0.5 : cell.k === 'gate' ? 0.42 : 0.3;
          ray({ x: x - GO[d][0] * stop, z: z - GO[d][1] * stop });
          if (b) put('spark', { ...from, y: LOW, ry: time * 7, s: 0.55 + 0.25 * Math.sin(time * 37) }, { noShadow: true });
        }
      }
      if (end < 0) for (const fade of [1, 0.55, 0.25]) ray({ x: from.x + GO[d][0] * 1.7, z: from.z + GO[d][1] * 1.7 }, fade);
    });

    const whole = Math.floor(clock + 1e-6),
      part = glide(clamp(clock - whole, 0, 1));
    for (const cloud of L.clouds) {
      const a = cloudCell(cloud, whole),
        b = cloudCell(cloud, whole + 1),
        n = cloudCell(cloud, Math.ceil(clock) + 1),
        mid = (f, g) => f + (g - f) * part;
      put('cloud', { x: mid(cellX(L, a), cellX(L, b)), y: 0.01, z: mid(cellZ(L, a), cellZ(L, b)) });
      put('dot', { x: cellX(L, n), y: -0.1, z: cellZ(L, n), s: 1.8 + Math.sin(time * 6) * 0.4 });
    }

    poses(L, paths, clock).forEach((o, j) => {
      const me = j === paths.length - 1,
        want = o.head === null || (me && s.idle > 2.5) ? face + 0.3 : o.head,
        was = this.turns[j] ?? want,
        skin = me ? ME : ECHO[j];
      this.turns[j] = was + Math.atan2(Math.sin(want - was), Math.cos(want - was)) * (1 - Math.exp(-dt * 16));
      const body = { ...o, ry: this.turns[j], n: j, time, skin, bulb: me ? BULB : skin, ghost: me ? 0 : 0.74, asleep: o.asleep && !me };
      if (me && s.zap) Object.assign(body, { x: o.x + Math.sin(time * 70) * 0.04 * s.zap, flash: [1, 0.22, 0.3, 0.7 * s.zap] });
      if (me && s.nudge) Object.assign(body, { x: o.x + s.nudge[0], z: o.z + s.nudge[1] });
      if (me && s.leave) Object.assign(body, { y: o.y + s.leave * 0.35, ry: body.ry + s.leave * 9, size: 1 - s.leave });
      drawBody(put, body);
      if (me) return;
      if (!o.up) put('pip', { x: o.x, y: o.y + 0.012, z: o.z, s: [7, 0.12, 7] }, { tint: skin, glow: 0.4, ghost: 0.35 });
      const next = Math.ceil(clock) + 1,
        p = paths[j];
      if (next < p.length && p[next] !== p[next - 1]) {
        const c = whereIs(L, p, next);
        put('pip', { x: cellX(L, c), y: (L.cells[c].high ? HIGH : 0) + 0.06, z: cellZ(L, c), s: 1.9 }, { tint: skin, glow: 0.3, noShadow: true });
      }
    });

    this.bits = this.bits.filter(b => (b.age += dt) < b.life);
    for (const b of this.bits) {
      b.vy -= 5.5 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      put('pip', { x: b.x, y: b.y, z: b.z, s: 1.3 * (1 - b.age / b.life) }, { tint: b.tint, glow: 0.35, noShadow: true });
    }

    /* the picture */
    const asp = E.canvas.clientWidth / Math.max(1, E.canvas.clientHeight),
      up = s.rise || 0,
      cp = Math.cos(cam.pitch),
      yaw = cam.yaw + (s.sway || 0),
      eye = [cam.dist * Math.sin(yaw) * cp, up + cam.dist * Math.sin(cam.pitch), cam.dist * Math.cos(yaw) * cp],
      p = M4.persp(VIEW, asp, 4, 90),
      v = M4.look(eye, [0, up, 0], [0, 1, 0]);
    p[8] = cam.sx;
    p[9] = cam.sy;
    const vp = M4.mul(p, v),
      wide = Math.hypot(L.w, L.h) / 2 + 1.6,
      lvp = M4.mul(M4.ortho(wide, 4, 70), M4.look([SUN[0] * 34, SUN[1] * 34, SUN[2] * 34], [0, 0, 0], [0, 1, 0])),
      { sky, light, night } = daylight(this.day);
    return (this.last = {
      slice: [0, this.flakes, 1, 0],
      time,
      hyper: night,
      p,
      v,
      vp,
      ip: M4.inv(p),
      near: 4,
      dist: cam.dist,
      eye: new Float32Array(eye),
      hero: new Float32Array([0, 0, 0]),
      win: 0,
      L: SUN,
      lvp,
      light,
      sky,
      sliced: [],
      actors: [],
      meshes: list.sort((a, b) => (a.ghost || 0) - (b.ghost || 0)),
      intro: 1,
      wind: 1,
      far: 1e4,
      warp: s.warp || 0,
      fade: s.fade || 0,
      fadeC: [0.082, 0.106, 0.247],
      tilt: 0.4,
      flakes: 110,
      flakeA: 0.85,
      lines: null,
    });
  }
  draw(s) {
    this.E.render(this.frame(s));
  }

  /* a place in the world, in pixels of the page */
  toScreen(x, y, z) {
    const q = M4.pt(this.last.vp, x, y, z),
      c = this.E.canvas;
    return [((q[0] + 1) / 2) * c.clientWidth, ((1 - q[1]) / 2) * c.clientHeight];
  }
  /* the cell under a pixel, or -1 */
  cellAt(px, py) {
    const { L, last } = this,
      c = this.E.canvas,
      iv = M4.inv(last.vp),
      n = [(px / c.clientWidth) * 2 - 1, 1 - (py / c.clientHeight) * 2],
      a = M4.pt(iv, ...n, -1),
      b = M4.pt(iv, ...n, 1);
    for (const y of [HIGH, 0]) {
      const k = (y - a[1]) / (b[1] - a[1]),
        x = Math.round(a[0] + (b[0] - a[0]) * k + (L.w - 1) / 2),
        z = Math.round(a[2] + (b[2] - a[2]) * k + (L.h - 1) / 2),
        cell = x >= 0 && z >= 0 && x < L.w && z < L.h ? z * L.w + x : -1;
      if (cell >= 0 && !!L.cells[cell].high === y > 0) return cell;
    }
    return -1;
  }
  /* which of U R D L goes that way on the screen */
  toward(dx, dy) {
    const { yaw } = this.cam,
      way = ([x, z]) => (x * Math.cos(yaw) - z * Math.sin(yaw)) * dx + (x * Math.sin(yaw) + z * Math.cos(yaw)) * 0.8 * dy;
    return 'URDL'.split('').reduce((a, b) => (way(GO[b]) > way(GO[a]) ? b : a));
  }
}
