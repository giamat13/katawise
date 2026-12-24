/* ---------------------------------------------------------------
   Game. Input, animation, the camera, hints, the menus and the save.
   --------------------------------------------------------------- */
const $ = id => document.getElementById(id);
const lerp = (a, b, t) => a + (b - a) * t,
  smooth = t => t * t * (3 - 2 * t),
  easeOut = t => 1 - Math.pow(1 - t, 3);
const easeTurn = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)),
  mod4 = w => ((w % 4) + 4) % 4;
const near4 = d => {
  d = ((d % 4) + 4) % 4;
  return d > 2 ? d - 4 : d;
}; // shortest way round the year
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches,
  FACE = [Math.PI / 2, -Math.PI / 2, 0, Math.PI];
const KID = 1.12,
  CAT = 1.22;

const Save = {
  key: 'ana-halcha-kata',
  d: { done: {}, days: {}, bank: {}, sound: true, last: 0, met: {}, lang: 'en' },
  load() {
    try {
      const t = JSON.parse(localStorage.getItem(this.key));
      if (t && t.done) Object.assign(this.d, t);
    } catch (e) {}
  },
  put() {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.d));
    } catch (e) {}
  },
};

class Game {
  constructor() {
    this.stage = new Stage($('view'));
    this.snd = new Sound();
    this.snd.on = Save.d.sound;
    this.cast = new Cast(this.stage.models, this.stage.R);
    this.time = 0;
    this.theta = 0;
    this.cam = { u: 0, y: 1, z: 2, yaw: 0.36, pitch: 0.72, dist: 22 };
    this.orbit = { yaw: 0, pitch: 0, zoom: 1 };
    this.anim = null;
    this.queue = [];
    this.held = [];
    this.sparks = [];
    this.trail = [];
    this.prints = [];
    this.caps = [];
    this.intro = 1;
    this.warp = 0;
    this.hover = -1;
    this.lastAn = 0;
    this.V = null;
    this.frames = [];
    this.mode = 'title';
    this.cat = { mode: 'sit', look: 0, blinkAt: 2 };
    if (touchy()) document.body.classList.add('touch');
    this.home = parseLevel(HOME);
    this.bind();
    this.year = new YearWheel(this);
    this.sound(Save.d.sound);
    this.title();
    this.raf = t => {
      this.loop(t);
      requestAnimationFrame(this.raf);
    };
    requestAnimationFrame(this.raf);
  }

  /* ---------------- where we are ---------------- */
  setMode(m) {
    this.mode = m;
    document.body.dataset.mode = m;
    if (m === 'won') this.say('');
  }
  title() {
    this.setMode('title');
    $('won').hidden = true;
    $('year').hidden = true;
    this.L = this.home;
    this.idx = -1;
    this.day = false;
    this.def = HOME;
    this.s = startState(this.L);
    this.stage.setWorld(this.L, 77);
    this.place(this.s);
    const m = new Date().getMonth();
    this.V.w = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0][m];
    this.theta = 0;
    this.titleT = 0;
    this.trail = [];
    this.sparks = [];
    this.anim = null;
    this.queue = [];
    this.cat = { mode: 'sit', look: 0, blinkAt: 2 };
    this.intro = CALM ? 1 : 0;
    this.caps = [];
    this.say('');
    this.any = LEVELS.slice(0, 12).filter(d => Save.d.done[d.id]).length;
    this.finished = this.any >= 12;
    this.goto = this.finished ? 0 : clamp(Save.d.last, 0, 11);
    this.labels();
    this.camSnap();
  }
  /* the words that depend on where you are */
  labels() {
    if (this.mode === 'title') {
      const d = todayLevel();
      $('todayn').textContent = (Save.d.days || {})[d.date] ? TXT.solved(d.name) : d.name;
      $('go').textContent = this.finished ? TXT.go.again : this.any ? TXT.go.more : TXT.go.first;
      return;
    }
    $('month').textContent = this.day ? this.def.name : TXT.months[this.def.id];
    this.count();
  }
  /* the other language, without losing your place */
  speak(lang) {
    speak(lang);
    Save.d.lang = LANG;
    Save.put();
    this.labels();
    this.say('');
    this.caps = [];
    this.coachAt = '';
    if (!$('year').hidden) this.year.show();
    $('lang').focus({ preventScroll: true });
  }
  /* i: a month (0..12), or a daily puzzle made by dayLevel() */
  open(i, opt) {
    const o = opt || {},
      day = typeof i === 'object',
      def = (this.def = day ? i : LEVELS[i]),
      fresh = this.mode === 'title';
    this.idx = day ? -1 : i;
    this.day = day;
    if (!day) {
      Save.d.last = i;
      Save.put();
    }
    this.L = parseLevel(def);
    this.s = o.state || startState(this.L);
    this.hist = o.hist || [];
    this.steps = o.steps || 0;
    this.stage.setWorld(this.L, day ? def.no + 40 : i + 1);
    this.place(this.s);
    this.theta = (this.s.r * Math.PI) / 2;
    this.setMode('play');
    $('won').hidden = true;
    $('year').hidden = true;
    this.anim = null;
    this.fall = null;
    this.queue = [];
    this.walk = null;
    this.trail = [];
    this.sparks = [];
    this.prints = [];
    this.said = {};
    this.nudged = false;
    this.idle = 0;
    this.cat = { mode: 'sit', look: 0, blinkAt: this.time + 2 };
    this.orbit = { yaw: 0, pitch: 0, zoom: 1 };
    this.labels();
    this.intro = CALM || o.state ? 1 : 0;
    this.camSnap(!fresh);
    if (!CALM && !o.state) this.cam.dist *= 1.35;
    this.introHop = this.intro < 1;
    this.caps = [];
    this.say('');
    this.coachAt = '';
    this.opening = true;
    const lost = day && !Save.d.done.tishrei ? [TXT.newcomer] : [];
    if (!o.state) lost.concat(this.words().start || []).forEach((t, k) => this.say(t, k ? 'later' : 'now'));
    $('view').focus({ preventScroll: true });
    this.keepHot();
  }
  words() {
    return this.def.words || TXT.words[this.def.id] || {};
  }
  place(s) {
    const L = this.L,
      V = (this.V = {
        x: cellX(L, s.c),
        z: cellZ(L, s.c),
        w: cellW(L, s.c),
        y: L.top[s.c] + countAt(s, s.c),
        ry: this.V && this.mode === 'play' ? this.V.ry : 0.4,
        base: 0,
      });
    V.base = V.y;
    V.crates = s.crates.map((c, i) => ({ x: cellX(L, c), z: cellZ(L, c), w: cellW(L, c), y: s.cy[i] }));
    V.gates = {};
    V.plates = {};
    for (let c = 0; c < L.n; c++) {
      if (L.gate[c] >= 0) V.gates[c] = gateShut(L, s, c) ? 0 : 1;
      if (L.plate[c] >= 0) V.plates[c] = 0;
    }
  }
  count() {
    $('steps').textContent = TXT.steps(this.steps);
    $('b-undo').disabled = !this.hist.length;
  }

  /* ---------------- captions ---------------- */
  say(t, how) {
    if (t && t.keys) t = touchy() ? t.touch : t.keys;
    if (!t) {
      this.capT = 0;
      $('say').classList.remove('on');
      return;
    }
    if (how === 'later' && (this.capT > 0 || this.caps.length)) {
      this.caps.push(t);
      return;
    }
    if (how !== 'later') this.caps = [];
    this.showCap(t);
    if (how === 'hold') this.capT = 1e9;
  }
  showCap(t) {
    const p = $('say');
    keyed(p, t);
    p.style.width = '';
    const q = document.createRange();
    q.selectNodeContents(p);
    let a = 1e9,
      b = -1e9;
    for (const o of q.getClientRects()) {
      a = Math.min(a, o.left);
      b = Math.max(b, o.right);
    }
    const cs = getComputedStyle(p);
    if (b > a) p.style.width = Math.ceil(b - a + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + 2) + 'px';
    p.classList.add('on');
    this.capT = clamp(1.7 + t.length * 0.062, 2.4, 7.5);
  }
  once(key) {
    const W = this.words(),
      t = W[key] || (TXT.common[key] && !Save.d.met[key] ? TXT.common[key] : null);
    if (!t || this.said[key]) return;
    this.said[key] = 1;
    if (key === 'wall') this.wakeDial(6);
    if (!W[key]) {
      Save.d.met[key] = 1;
      Save.put();
    }
    (Array.isArray(t) ? t : [t]).forEach((q, i) => this.say(q, i ? 'later' : 'now'));
  }

  /* ---------------- moves ---------------- */
  press(a) {
    if (this.mode !== 'play' || this.intro < 0.55) return;
    this.stopWalk = true;
    if (this.anim) {
      if (this.queue.length < 2) this.queue.push(a);
    } else this.go(a);
  }
  go(a) {
    if (a === 4) {
      this.turnTo(1 - this.s.r);
      return;
    }
    const before = this.s,
      { s, ev } = step(this.L, this.s, a),
      V = this.V;
    V.ryTo = FACE[a];
    if (ev.type === 'bump') {
      this.bump(ev, a);
      return;
    }
    this.commit(s, before);
    const x0 = V.x,
      z0 = V.z,
      w0 = V.w,
      y0 = V.y,
      x1 = x0 + (a < 2 && before.r === 0 ? (a ? -1 : 1) : 0),
      w1 = w0 + (a < 2 && before.r === 1 ? (a ? -1 : 1) : 0),
      z1 = z0 + (a === 2 ? 1 : a === 3 ? -1 : 0),
      y1 = ev.h1,
      up = y1 - y0;
    const push = ev.type === 'push',
      dur = push ? 0.26 : up > 0 ? 0.25 : up < 0 ? 0.2 + 0.05 * Math.min(4, -up) : 0.185,
      hop = push ? 0.02 : up > 0 ? 0.3 : up < 0 ? 0.22 : 0.13;
    let cr = null;
    if (push) {
      const k = V.crates[ev.crate];
      cr = { k, x: k.x, z: k.z, w: k.w, y: k.y, dx: x1 - x0, dz: z1 - z0, dw: w1 - w0, fall: ev.cy0 - ev.cy1 };
      this.snd.push();
      if (ev.splash) this.once('splash');
      else if (before.r) this.once('pushw');
    }
    const toCat = s.c === this.L.cat;
    if (toCat) this.catLeap();
    this.anim = {
      t: 0,
      dur,
      up: k => {
        const e = push ? smooth(k) : k;
        V.x = lerp(x0, x1, e);
        V.z = lerp(z0, z1, e);
        V.w = lerp(w0, w1, e);
        const q = up < 0 ? k * k : up > 0 ? easeOut(k) : k;
        V.y = lerp(y0, y1, q) + hop * 4 * k * (1 - k);
        V.phase = (this.foot ? 1 : -1) * Math.sin(k * Math.PI) * 1.0;
        V.swing = 1;
        V.air = 4 * k * (1 - k);
        V.push = push ? Math.min(1, Math.sin(Math.min(1, k * 1.2) * Math.PI) * 1.3) : 0;
        if (cr) {
          cr.k.x = cr.x + cr.dx * e;
          cr.k.z = cr.z + cr.dz * e;
          cr.k.w = cr.w + cr.dw * e;
        }
      },
      end: () => {
        this.foot = !this.foot;
        V.phase = 0;
        V.swing = 0;
        V.air = 0;
        V.push = 0;
        V.x = x1;
        V.z = z1;
        V.w = w1;
        V.y = V.base = y1;
        V.squash = up < 0 ? 0.3 : 0.12;
        const k = this.L.kind[s.c];
        this.snd.foot(mod4(w1), countAt(s, s.c) || k === K.FLOOR ? 'wood' : k === K.ICE ? 'ice' : '');
        if (up < -1) this.snd.thud();
        this.dust(up < 0 ? 7 : 3);
        if (mod4(w1) === 0 && k === K.GROUND && !countAt(s, s.c)) {
          this.prints.push({ x: x1, z: z1, y: y1, a, n: this.steps });
          if (this.prints.length > 60) this.prints.shift();
        }
        if (cr) this.dropCrate(cr, ev);
        else if (countAt(s, s.c)) this.once('climb');
        if (this.idx === 11 && k === K.FLOOR && mod4(w1) === 1) this.once('door');
        this.after(s, before, ev);
      },
    };
  }
  dropCrate(cr, ev) {
    const k = cr.k;
    k.w = mod4(Math.round(k.w));
    if (cr.fall > 0) {
      const y0 = k.y;
      this.fall = { k, t: 0, y0, y1: ev.cy1, splash: ev.splash };
    }
  }
  bump(ev, a) {
    const V = this.V,
      x0 = V.x,
      z0 = V.z,
      w0 = V.w,
      d = a < 2 ? (a ? -1 : 1) : 0,
      dz = a === 2 ? 1 : a === 3 ? -1 : 0,
      r = this.s.r;
    this.snd.bump();
    this.once(ev.why === 'edge' ? 'edge' : ev.why === 'water' ? 'water' : ev.why === 'gate' ? 'gate' : ev.why === 'crate' ? 'stuck' : 'wall');
    this.anim = {
      t: 0,
      dur: 0.17,
      up: k => {
        const q = Math.sin(k * Math.PI) * 0.13;
        if (r) V.w = w0 + d * q;
        else V.x = x0 + d * q;
        V.z = z0 + dz * q;
        V.lean = Math.sin(k * Math.PI) * 0.22;
      },
      end: () => {
        V.x = x0;
        V.z = z0;
        V.w = w0;
        V.lean = 0;
      },
    };
  }
  turnTo(r, from) {
    const V = this.V,
      before = this.s,
      t0 = this.theta,
      t1 = (r * Math.PI) / 2,
      changed = r !== this.s.r;
    if (changed) {
      this.commit(turn(this.s), before);
      this.snd.turn(r === 1);
    }
    const span = Math.abs(t1 - t0) / (Math.PI / 2);
    this.anim = {
      t: 0,
      dur: CALM ? 0.45 : Math.max(0.25, (from ? 0.7 : 1.05) * span),
      up: k => {
        const e = easeTurn(k);
        this.theta = lerp(t0, t1, e);
        this.warp = CALM ? 0 : Math.sin(k * Math.PI) * span;
        V.float = Math.sin(k * Math.PI) * 0.3 * span;
        V.cheer = Math.sin(k * Math.PI) * 0.22;
      },
      end: () => {
        this.theta = t1;
        this.warp = 0;
        V.float = 0;
        V.cheer = 0;
        V.squash = 0.1;
        if (changed) {
          this.once(r ? 'turned' : 'back');
          this.after(this.s, before, { type: 'turn' });
        }
      },
    };
  }
  commit(s, before) {
    this.hist.push(before);
    this.s = s;
    this.steps++;
    this.count();
    this.idle = 0;
  }
  after(s, before, ev) {
    const L = this.L;
    if (s.yarn && !before.yarn) {
      this.snd.yarn();
      this.burst(14, YARN_COL[Math.max(0, this.idx)]);
      this.once('yarn');
    }
    for (let k = 0; k < 3; k++)
      if (L.plates[k].length) {
        const a = pressed(L, before, k),
          b = pressed(L, s, k);
        if (a !== b) {
          this.snd.gate(b);
          if (b) this.once('open');
        }
        for (const c of L.plates[k]) {
          const p = before.c === c || before.crates.includes(c),
            q = s.c === c || s.crates.includes(c);
          if (p !== q) {
            this.snd.plate(q);
            if (q) this.once('plate');
          }
        }
      }
    if (!s.r && L.cat >= 0 && this.idx !== 0 && s.c !== L.cat && cellX(L, s.c) === cellX(L, L.cat) && cellZ(L, s.c) === cellZ(L, L.cat))
      this.once('here');
    if (this.trail.length) this.checkTrail();
    this.keepHot();
  }
  undo() {
    if (this.mode !== 'play' || !this.hist.length || this.cat.mode !== 'sit') return;
    if (this.anim) {
      this.anim.up(1);
      this.anim.end();
      this.anim = null;
    }
    this.queue = [];
    this.walk = null;
    this.trail = [];
    const s = this.hist.pop();
    this.steps = Math.max(0, this.steps - 1);
    this.snd.back();
    this.glide(s, 0.16);
    this.count();
  }
  again() {
    if (this.mode !== 'play' || this.cat.mode !== 'sit') return;
    if (this.anim) {
      this.anim.up(1);
      this.anim.end();
      this.anim = null;
    }
    this.queue = [];
    this.walk = null;
    this.trail = [];
    this.hist = [];
    this.steps = 0;
    this.snd.back();
    this.glide(startState(this.L), 0.45);
    this.count();
  }
  glide(s, dur) {
    // move everything to a given state
    this.prints = this.prints.filter(p => p.n <= this.steps);
    const V = this.V,
      L = this.L,
      t0 = this.theta,
      t1 = (s.r * Math.PI) / 2,
      a = { x: V.x, z: V.z, w: V.w, y: V.y },
      b = { x: cellX(L, s.c), z: cellZ(L, s.c), y: L.top[s.c] + countAt(s, s.c) },
      dw = near4(cellW(L, s.c) - V.w),
      cr = V.crates.map((k, i) => ({
        k,
        x: k.x,
        z: k.z,
        w: k.w,
        y: k.y,
        X: cellX(L, s.crates[i]),
        Z: cellZ(L, s.crates[i]),
        dw: near4(cellW(L, s.crates[i]) - k.w),
        Y: s.cy[i],
      }));
    this.s = s;
    this.fall = null;
    this.anim = {
      t: 0,
      dur: CALM ? 0.05 : t0 === t1 ? dur : Math.max(dur, 0.45),
      up: k => {
        const e = smooth(k);
        V.x = lerp(a.x, b.x, e);
        V.z = lerp(a.z, b.z, e);
        V.w = a.w + dw * e;
        V.y = lerp(a.y, b.y, e) + Math.sin(k * Math.PI) * 0.12;
        this.theta = lerp(t0, t1, e);
        for (const c of cr) {
          c.k.x = lerp(c.x, c.X, e);
          c.k.z = lerp(c.z, c.Z, e);
          c.k.w = c.w + c.dw * e;
          c.k.y = lerp(c.y, c.Y, e);
        }
      },
      end: () => {
        this.theta = t1;
        V.base = V.y = b.y;
        V.w = Math.round(V.w);
        for (const c of cr) c.k.w = mod4(Math.round(c.k.w));
        this.keepHot();
      },
    };
  }

  /* ---------------- finding the cat ---------------- */
  catLeap() {
    const c = this.cat,
      last = this.idx === 11;
    c.mode = 'leap';
    c.t = 0;
    this.queue = [];
    this.held = [];
    this.walk = null;
    this.trail = [];
    this.snd.mrrp();
    this.say('');
    this.caps = [];
    const def = this.def,
      seen = [mod4(cellW(this.L, this.hist[0] ? this.hist[0].c : this.s.c))];
    for (const q of this.hist.concat(this.s)) {
      const w = cellW(this.L, q.c);
      if (w !== seen[seen.length - 1]) seen.push(w);
    }
    const [goal, goalY] = this.day ? [def.par, def.par] : PARS[def.id];
    this.result = { steps: this.steps, yarn: this.s.yarn, goal, goalY, par: this.steps <= (this.s.yarn ? goalY : goal), last, seen };
    if (this.day) {
      if (def.date) {
        const d = Save.d.days || (Save.d.days = {});
        d[def.date] = Math.min(d[def.date] || 1e9, this.steps);
      }
      (Save.d.bank || (Save.d.bank = {}))[def.no] = 1;
    } else {
      const old = Save.d.done[def.id] || {};
      Save.d.done[def.id] = { best: Math.min(old.best || 1e9, this.steps), yarn: !!old.yarn || this.s.yarn };
      const nxt = this.after12();
      if (nxt >= 0) Save.d.last = nxt;
    }
    Save.put();
  }
  after12() {
    const i = this.idx;
    if (i < 11) return i + 1;
    return -1;
  }
  yarns() {
    let n = 0;
    for (let i = 0; i < 12; i++) if ((Save.d.done[LEVELS[i].id] || {}).yarn) n++;
    return n;
  }
  catStep(dt) {
    const c = this.cat,
      V = this.V;
    c.t += dt;
    const t = c.t;
    if (c.mode === 'leap') {
      if (t > 0.42 && !c.a) {
        c.a = 1;
        V.squash = 0.28;
        this.snd.purr(2.1);
        this.snd.win();
      }
      if (t > 0.55) V.cheer = clamp((t - 0.55) * 4, 0, 1) * (1 - clamp((t - 1.7) * 4, 0, 1));
      if (t > 0.5 && t < 1.9 && Math.random() < dt * 7) this.heart();
      if (this.result.last) {
        if (t > 2.4 && !c.b) {
          c.b = 1;
          this.finale();
        }
        return;
      }
      if (t > 2.05 && !c.b) {
        c.b = 1;
        this.snd.meow();
      }
      if (t > 2.25 && !c.c) {
        c.c = 1;
        this.snd.turn(true);
        this.burst(18, [255, 206, 92], 1.3);
      }
      c.gone = clamp((t - 2.2) / 0.45, 0, 1);
      if (t > 2.75) V.lookTo = Math.sin((t - 2.75) * 3.6) * 0.85;
      if (t > 3.1 && !c.d) {
        c.d = 1;
        this.card();
      }
      if (t > 5) {
        V.lookTo = 0;
      }
    }
  }
  card() {
    const r = this.result;
    this.setMode('won');
    $('won').hidden = false;
    $('wonline').textContent = this.words().end || '';
    $('m-yarn').hidden = this.L.yarn < 0;
    $('m-cat').className = 'got';
    $('m-yarn').className = r.yarn ? 'got' : '';
    $('m-par').className = r.par ? 'got' : '';
    const goal = r.yarn ? r.goalY : r.goal;
    $('wonsteps').textContent = r.par ? TXT.best(r.steps, r.yarn) : TXT.could(r.steps, goal, r.yarn);
    $('route').innerHTML = r.seen
      .slice(0, 40)
      .map(w => `<i class="s${w}" title="${TXT.season[w]}"></i>`)
      .join('');
    $('copy').hidden = !this.day;
    $('copy').textContent = TXT.page.copy;
    $('next').textContent = this.day ? TXT.next.day : this.idx < 11 ? TXT.next.month(TXT.months[LEVELS[this.idx + 1].id]) : TXT.next.year;
    $('home').hidden = !this.day;
    $('next').focus({ preventScroll: true });
  }
  nextLevel() {
    $('won').hidden = true;
    this.snd.click();
    if (this.day) this.leave(() => this.open(anotherDay()));
    else if (this.idx < 11) this.leave(() => this.open(this.idx + 1));
    else {
      this.title();
      this.year.show();
    }
  }
  /* the result as text, with the road you took through the seasons */
  copy() {
    const r = this.result,
      t = [
        ...TXT.result(this.def.name, r.steps, r.goal),
        r.seen
          .slice(0, 40)
          .map(w => ['⬜', '🟩', '🟨', '🟧'][w])
          .join(''),
      ].join('\n'),
      ok = v => {
        $('copy').textContent = v ? TXT.copy.done : TXT.copy.blocked;
      };
    try {
      navigator.clipboard.writeText(t).then(
        () => ok(true),
        () => ok(false),
      );
    } catch (e) {
      ok(false);
    }
  }
  leave(then) {
    if (CALM) {
      then();
      return;
    }
    this.setMode('move');
    this.outro = { t: 0, then };
  }
  finale() {
    const n = this.yarns(),
      all = n >= 12;
    this.setMode('end');
    this.say('');
    [...TXT.finale, all ? TXT.allYarn : TXT.moreYarn(12 - n)].forEach((q, i) => this.say(q, i ? 'later' : 'now'));
    this.endT = 0;
    this.snd.purr(9);
  }

  /* ---------------- hints: the real solver, from wherever you are ---------------- */
  hint() {
    if (this.mode !== 'play' || this.anim || this.cat.mode !== 'sit') return;
    $('b-hint').classList.remove('wake');
    const r = solve(this.L, this.s, { limit: 300000 });
    if (!r.path) {
      this.say(r.gaveUp ? TXT.tooDeep : TXT.noWay);
      $('b-undo').classList.add('wake');
      setTimeout(() => $('b-undo').classList.remove('wake'), 2600);
      this.snd.bump();
      return;
    }
    this.snd.click();
    if (r.path[0] === 4) {
      this.trail = [];
      this.wakeDial(4);
      this.say(TXT.turnNext);
      return;
    }
    this.track(r.path);
  }
  /* paw prints along the way, as far as the next turn */
  track(path) {
    this.trail = [];
    let s = this.s,
      n = 0;
    for (const a of path) {
      if (a === 4 || n >= 7) break;
      const e = act(this.L, s, a);
      s = e.s;
      n++;
      this.trail.push({
        c: s.c,
        a,
        x: cellX(this.L, s.c),
        z: cellZ(this.L, s.c),
        w: cellW(this.L, s.c),
        y: this.L.top[s.c] + countAt(this.s, s.c) * (e.ev.type === 'push' ? 0 : 1),
        t: this.time + n * 0.09,
      });
    }
    this.trailTurn = path[n] === 4;
  }
  checkTrail() {
    if (this.trail.length && this.trail[0].c === this.s.c) {
      this.trail.shift();
      if (!this.trail.length && this.trailTurn) this.wakeDial(4);
    } else this.trail = [];
  }
  /* The first month explains itself, one instruction at a time (see coach in words.js). */
  coach() {
    if (this.idx !== 0 || this.mode !== 'play' || this.anim || this.intro < 1 || this.cat.mode !== 'sit' || this.peek !== undefined) return;
    const L = this.L,
      s = this.s,
      at = s.c + ' ' + s.r;
    if (at !== this.coachAt) {
      this.coachAt = at;
      const p = this.way(s);
      this.coachTurn = p[0] === 4;
      this.coachLine = this.teach(p);
      this.coachNew = true;
      if (this.coachTurn) this.trail = [];
      else if (!this.trail.length || this.trail[0].c !== act(L, s, p[0]).s.c) this.track(p);
    }
    if (this.coachTurn && !(this.dialWake > 0.3)) this.wakeDial(1);
    if (this.capT > 0 && this.capT < 1e8 && !(this.opening && this.steps)) return; // something else is being said
    if (this.coachNew || this.capT <= 0) {
      this.coachNew = this.opening = false;
      this.say(this.coachLine, 'hold');
    }
  }
  /* The solver's way to her. Where a turn is as short as a step, and it is the turn that has to be learned, turn. */
  way(s) {
    const L = this.L,
      p = solve(L, s, {}).path || [4],
      x = cellX(L, s.c),
      w = cellW(L, s.c);
    if (p[0] === 4 || !(s.r ? (w === 0 && x < 3) || (w === 3 && x > 3) : w === 3 ? x === 2 : w > 0 && x < 3)) return p;
    const q = solve(L, act(L, s, 4).s, {}).path;
    return q && q.length < p.length ? [4].concat(q) : p;
  }
  teach(p) {
    const L = this.L,
      s = this.s,
      x = cellX(L, s.c),
      w = cellW(L, s.c),
      there = x === cellX(L, L.cat) && cellZ(L, s.c) === cellZ(L, L.cat),
      past = x > 3,
      turn = p[0] === 4,
      C = TXT.coach;
    if (there) Save.d.met.here = 1;
    if (!s.r) {
      if (!turn) return w === 3 ? (past ? C.past : C.toWall) : w === 0 ? (x < 3 ? C.gap : C.ghost) : C.follow;
      return there ? C.here : w === 3 ? C.shut : C.other[w] ? K2(C.other[w] + ' ' + C.turn.keys, C.other[w] + ' ' + C.turn.touch) : C.turn;
    }
    if (turn) return w === 0 && !past ? C.enter : C.back;
    if (!p.includes(4)) return p.length === 1 && p[0] < 2 ? C.last(p[0] ? '←' : '→') : C.cat;
    return past ? C.toAutumn : w === 3 ? (p[0] === 0 ? C.stripes : C.follow) : w === 0 ? C.follow : C.toWinter;
  }
  wakeDial(sec) {
    $('dial').classList.add('wake');
    this.dialWake = sec;
  }

  /* ---------------- pointing and walking ---------------- */
  pickCell(cx, cy) {
    const b = $('view').getBoundingClientRect(),
      nx = ((cx - b.left) / b.width) * 2 - 1,
      ny = 1 - ((cy - b.top) / b.height) * 2,
      F = this.lastF;
    if (!F) return -1;
    const iv = M4.inv(F.vp),
      a = M4.pt(iv, nx, ny, -1),
      e = M4.pt(iv, nx, ny, 1),
      d = [e[0] - a[0], e[1] - a[1], e[2] - a[2]],
      L = this.L,
      V = this.V,
      r = this.s.r;
    let best = 1e9,
      hit = -1;
    const test = (u, z, c) => {
      if (L.top[c] === VOID) return;
      const H = (L.top[c] > 6 ? looks(L, c) : L.top[c]) + countAt(this.s, c) + (gateShut(L, this.s, c) ? 2 : 0),
        lo = [u - 0.5, -3, z - 0.5],
        hi = [u + 0.5, H, z + 0.5];
      let t0 = 0,
        t1 = 1e9;
      for (let i = 0; i < 3; i++) {
        const p = (lo[i] - a[i]) / d[i],
          q = (hi[i] - a[i]) / d[i];
        t0 = Math.max(t0, Math.min(p, q));
        t1 = Math.min(t1, Math.max(p, q));
      }
      if (t0 < t1 && t0 < best) {
        best = t0;
        hit = c;
        this.hitU = u;
      }
    };
    for (let z = 0; z < L.Z; z++) {
      if (r === 0) for (let x = 0; x < L.X; x++) test(x - V.x, z, cellAt(L, x, z, Math.round(V.w)));
      else for (let k = -9; k <= 9; k++) test(k, z, cellAt(L, Math.round(V.x), z, Math.round(V.w) + k));
    }
    return hit;
  }
  /* shortest stroll to a cell without pushing anything; a crate or a wall counts as "next to it, then try" */
  route(to) {
    const L = this.L,
      key = s => s.c,
      S = [this.s],
      P = [-1],
      A = [-1],
      seen = new Set([key(this.s)]);
    let near = -1;
    const back = i => {
      const p = [];
      for (; P[i] >= 0; i = P[i]) p.push(A[i]);
      return p.reverse();
    };
    for (let q = 0; q < S.length; q++) {
      if (S[q].c === to) return back(q);
      for (let a = 0; a < 4; a++) {
        const e = step(L, S[q], a);
        if (e.ev.type === 'push' || e.ev.type === 'bump') {
          if (near < 0 && neighbour(L, S[q].c, S[q].r, a) === to) near = [q, a];
          continue;
        }
        if (seen.has(e.s.c)) continue;
        seen.add(e.s.c);
        if (e.s.c === L.cat && to !== L.cat) continue;
        S.push(e.s);
        P.push(q);
        A.push(a);
      }
    }
    return near === -1 ? null : back(near[0]).concat(near[1]);
  }
  tap(x, y) {
    if (this.mode !== 'play' || this.intro < 0.55 || this.cat.mode !== 'sit') return;
    const c = this.pickCell(x, y);
    if (c < 0 || c === this.s.c) return;
    const p = this.route(c);
    if (!p || !p.length) {
      this.snd.bump();
      return;
    }
    this.walk = p;
    this.stopWalk = false;
    if (!this.anim) this.nextWalk();
  }
  nextWalk() {
    if (this.walk && this.walk.length && !this.stopWalk) {
      this.go(this.walk.shift());
      return true;
    }
    this.walk = null;
    return false;
  }
  dirFromDrag(dx, dy) {
    const F = this.lastF,
      h = F.hero,
      o = M4.pt(F.vp, h[0], h[1], h[2]),
      u = M4.pt(F.vp, h[0] + 1, h[1], h[2]),
      z = M4.pt(F.vp, h[0], h[1], h[2] + 1),
      as = $('view').clientWidth / $('view').clientHeight,
      U = [(u[0] - o[0]) * as, -(u[1] - o[1])],
      Z = [(z[0] - o[0]) * as, -(z[1] - o[1])],
      n = v => {
        const l = Math.hypot(...v);
        return [v[0] / l, v[1] / l];
      },
      a = n(U),
      b = n(Z),
      pu = dx * a[0] + dy * a[1],
      pz = dx * b[0] + dy * b[1];
    return Math.abs(pu) > Math.abs(pz) ? (pu > 0 ? 0 : 1) : pz > 0 ? 2 : 3;
  }

  bind() {
    const KEY = { ArrowRight: 0, KeyD: 0, ArrowLeft: 1, KeyA: 1, ArrowDown: 2, KeyS: 2, ArrowUp: 3, KeyW: 3 };
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      this.snd.start();
      const k = e.code,
        btn = document.activeElement && document.activeElement.closest('button,[role=button]');
      if (k === 'Escape') {
        e.preventDefault();
        if (!$('year').hidden) this.year.hide();
        else if (this.mode === 'play' || this.mode === 'title') this.year.show();
        return;
      }
      if (!$('year').hidden) return;
      if (this.mode === 'end') {
        if (this.endT > 4) {
          this.title();
          this.year.show();
        }
        return;
      }
      if (this.mode !== 'play') return;
      if (k in KEY) {
        e.preventDefault();
        if (!this.held.includes(KEY[k])) this.held.push(KEY[k]);
        if (!e.repeat) this.press(KEY[k]);
        return;
      }
      if ((k === 'Space' || k === 'Enter') && btn && btn.id !== 'dial') return;
      if (k === 'Space' || k === 'KeyE' || k === 'Enter') {
        e.preventDefault();
        if (!e.repeat) this.press(4);
      } else if (k === 'KeyZ' || k === 'Backspace' || k === 'KeyU') {
        e.preventDefault();
        this.undo();
      } else if (k === 'KeyR') this.again();
      else if (k === 'KeyH') this.hint();
      else if (k === 'KeyM') this.sound(!Save.d.sound);
    });
    addEventListener('keyup', e => {
      if (e.code in KEY) this.held = this.held.filter(d => d !== KEY[e.code]);
    });
    addEventListener('blur', () => {
      this.held = [];
    });
    const v = $('view'),
      P = new Map();
    let mode = '',
      sx = 0,
      sy = 0,
      pinch = 0,
      rep = 0,
      moved = false;
    v.addEventListener('pointerdown', e => {
      this.snd.start();
      if (e.pointerType === 'touch') document.body.classList.add('touch');
      P.set(e.pointerId, [e.clientX, e.clientY]);
      try {
        v.setPointerCapture(e.pointerId);
      } catch (x) {}
      sx = e.clientX;
      sy = e.clientY;
      moved = false;
      mode = P.size > 1 ? 'orbit' : e.pointerType === 'touch' ? 'swipe' : 'press';
      if (P.size === 2) {
        const [a, b] = [...P.values()];
        pinch = Math.hypot(a[0] - b[0], a[1] - b[1]);
      }
    });
    v.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId);
      if (!p) {
        if (e.pointerType === 'mouse' && this.mode === 'play') {
          this.mouse = [e.clientX, e.clientY];
        }
        return;
      }
      const dx = e.clientX - p[0],
        dy = e.clientY - p[1];
      p[0] = e.clientX;
      p[1] = e.clientY;
      if (mode === 'press' && Math.hypot(e.clientX - sx, e.clientY - sy) > 7) {
        mode = 'orbit';
        v.classList.add('drag');
      }
      if (mode === 'orbit') {
        const f = P.size > 1 ? 0.5 : 1;
        this.orbit.yaw = clamp(this.orbit.yaw - dx * 0.005 * f, -0.95, 0.55);
        this.orbit.pitch = clamp(this.orbit.pitch + dy * 0.004 * f, -0.38, 0.6);
        if (P.size === 2) {
          const [a, b] = [...P.values()],
            q = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (pinch) this.orbit.zoom = clamp((this.orbit.zoom * pinch) / q, 0.55, 1.45);
          pinch = q;
        }
        moved = true;
      }
      if (mode === 'swipe') {
        const X = e.clientX - sx,
          Y = e.clientY - sy,
          l = Math.hypot(X, Y);
        if (l > 26) {
          const d = this.lastF ? this.dirFromDrag(X, Y) : 0;
          if (!moved) this.press(d);
          moved = true;
          this.held = [d];
          if (l > 70) {
            sx = e.clientX - (X / l) * 40;
            sy = e.clientY - (Y / l) * 40;
          }
        }
      }
    });
    const up = e => {
      const p = P.get(e.pointerId);
      if (!p) return;
      P.delete(e.pointerId);
      v.classList.remove('drag');
      if (!moved && (mode === 'press' || mode === 'swipe') && e.type === 'pointerup') {
        if (this.mode === 'end') {
          if (this.endT > 4) {
            this.title();
            this.year.show();
          }
        } else this.tap(e.clientX, e.clientY);
      }
      if (mode === 'swipe') this.held = [];
      if (!P.size) mode = '';
      pinch = 0;
    };
    v.addEventListener('pointerup', up);
    v.addEventListener('pointercancel', up);
    v.addEventListener('pointerleave', () => {
      this.mouse = null;
    });
    v.addEventListener(
      'wheel',
      e => {
        e.preventDefault();
        this.orbit.zoom = clamp(this.orbit.zoom * Math.exp(e.deltaY * 0.001), 0.55, 1.45);
      },
      { passive: false },
    );
    v.addEventListener('contextmenu', e => e.preventDefault());
    /* the dial: press to turn, or drag to look through the fourth dimension by hand */
    const d = $('dial');
    let drag = null;
    const ang = e => {
      const b = d.getBoundingClientRect();
      return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2);
    };
    d.addEventListener('pointerdown', e => {
      this.snd.start();
      if (this.mode !== 'play' || this.anim || this.intro < 1) return;
      drag = { a: ang(e), t: this.theta, moved: false };
      d.setPointerCapture(e.pointerId);
    });
    d.addEventListener('pointermove', e => {
      if (!drag) return;
      let k = ang(e) - drag.a;
      k = Math.atan2(Math.sin(k), Math.cos(k));
      if (!drag.moved && Math.abs(k) < 0.09) return;
      drag.moved = true;
      this.peek = clamp(drag.t + k, 0, Math.PI / 2);
      this.theta = this.peek;
    });
    const dup = () => {
      if (!drag) return;
      const g = drag;
      drag = null;
      if (g.moved) {
        this.dialMoved = true;
        this.peek = undefined;
        this.turnTo(this.theta > Math.PI / 4 ? 1 : 0, true);
      }
    };
    d.addEventListener('pointerup', dup);
    d.addEventListener('pointercancel', dup);
    d.addEventListener('click', () => {
      if (this.dialMoved) {
        this.dialMoved = false;
        return;
      }
      this.press(4);
      $('view').focus({ preventScroll: true });
    });
    const on = (id, f) =>
      $(id).addEventListener('click', e => {
        this.snd.start();
        f();
        if (e.detail && id.startsWith('b-') && this.mode === 'play' && $('year').hidden) $('view').focus({ preventScroll: true });
      });
    on('b-hint', () => this.hint());
    on('b-undo', () => this.undo());
    on('b-again', () => this.again());
    on('b-sound', () => this.sound(!Save.d.sound));
    on('b-year', () => this.year.show());
    on('go', () => {
      this.snd.click();
      this.leave(() => this.open(this.goto));
    });
    on('lang', () => {
      this.snd.click();
      this.speak(TXT.other.lang);
    });
    on('toyear', () => {
      this.snd.click();
      this.year.show();
    });
    on('next', () => this.nextLevel());
    on('retry', () => {
      this.snd.click();
      this.open(this.day ? this.def : this.idx);
    });
    on('copy', () => this.copy());
    on('home', () => {
      this.snd.click();
      this.title();
    });
    on('today', () => {
      this.snd.click();
      this.leave(() => this.open(todayLevel()));
    });
    on('yback', () => {
      this.snd.click();
      this.year.hide();
    });
    on('yhome', () => {
      this.snd.click();
      this.title();
    });
    document.addEventListener('visibilitychange', () => {
      this.held = [];
      this.last = 0;
      const C = this.snd.C;
      if (C) document.hidden ? C.suspend() : C.resume();
    });
  }
  sound(v) {
    Save.d.sound = v;
    Save.put();
    this.snd.toggle(v);
    $('u-sound').setAttribute('href', v ? '#i-sound' : '#i-mute');
    $('b-sound').setAttribute('aria-pressed', v);
  }

  /* ---------------- little effects ---------------- */
  get U() {
    return this.V.x * Math.cos(this.theta) + this.V.w * Math.sin(this.theta);
  }
  dust(n) {
    const V = this.V,
      w = mod4(Math.round(V.w)),
      c = [
        [250, 252, 255],
        [150, 205, 100],
        [240, 205, 120],
        [215, 120, 50],
      ][w];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.3;
      this.sparks.push({
        k: 'puff',
        u: this.U + Math.cos(a) * 0.2,
        y: V.base + 0.05,
        z: V.z + Math.sin(a) * 0.2,
        vu: Math.cos(a) * 0.9,
        vy: 0.5 + Math.random() * 0.5,
        vz: Math.sin(a) * 0.9,
        g: 2.4,
        s: 0.07 + Math.random() * 0.05,
        t: 0,
        d: 0.35 + Math.random() * 0.2,
        c,
      });
    }
  }
  burst(n, c, y) {
    const V = this.V;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.3,
        e = Math.random() * 1.2;
      this.sparks.push({
        k: 'spark',
        u: this.U,
        y: V.base + (y || 0.5),
        z: V.z,
        vu: Math.cos(a) * 2.4 * Math.cos(e),
        vy: 1 + Math.sin(e) * 3,
        vz: Math.sin(a) * 2.4 * Math.cos(e),
        g: 6,
        s: 0.06 + Math.random() * 0.05,
        t: 0,
        d: 0.6 + Math.random() * 0.5,
        c,
      });
    }
  }
  heart() {
    const V = this.V;
    this.sparks.push({
      k: 'heart',
      u: this.U + (Math.random() - 0.5) * 0.7,
      y: V.base + 1.7,
      z: V.z + (Math.random() - 0.5) * 0.3,
      vu: (Math.random() - 0.5) * 0.3,
      vy: 0.9,
      vz: 0,
      g: -0.2,
      s: 0.16 + Math.random() * 0.1,
      t: 0,
      d: 1.2,
      spin: 1,
    });
  }
  splash(k) {
    const c = Math.cos(this.theta),
      s = Math.sin(this.theta),
      u = k.x * c + (k.w + 4 * Math.round((this.V.w - k.w) / 4)) * s;
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * 6.3;
      this.sparks.push({
        k: 'puff',
        u: u + Math.cos(a) * 0.4,
        y: k.y + 0.6,
        z: k.z + Math.sin(a) * 0.4,
        vu: Math.cos(a) * 1.3,
        vy: 2 + Math.random() * 2,
        vz: Math.sin(a) * 1.3,
        g: 8,
        s: 0.07 + Math.random() * 0.06,
        t: 0,
        d: 0.7,
        c: [150, 225, 235],
      });
    }
  }

  /* ---------------- camera ---------------- */
  shot() {
    // the framing this moment wants
    const L = this.L,
      v = $('view'),
      asp = v.clientWidth / Math.max(1, v.clientHeight),
      tall = asp < 0.8,
      k = 0.5107,
      V = this.V,
      c2 = Math.cos(this.theta) ** 2,
      t = this.L === this.home;
    if (t) {
      const f = clamp(($('titlebox').offsetHeight + 20) / Math.max(1, v.clientHeight), 0.15, 0.62);
      return { u: 0, y: 2.85, z: 1.4, dist: Math.max(7.6 / (k * asp), 6.1 / (k * (1 - f))), yaw: 0.3, pitch: 0.34, sy: f };
    }
    const yaw = 0.34,
      pitch = 0.84,
      F = this.fit(yaw, pitch),
      close = this.mode === 'end' || this.cat.mode === 'leap',
      head = tall ? 0.7 : 0.8,
      full = Math.max(F.w / (k * asp * 0.94), F.h / (k * head)),
      dist = tall ? Math.min(full, Math.max(7.9 / (k * asp), 15)) : full,
      b = close ? 0 : tall ? clamp(Math.pow(dist / full, 3), 0, 1) : 1;
    return {
      u: (F.x - V.x) * b * c2,
      y: lerp(V.base + 0.35, F.y, b),
      z: lerp(V.z, F.z, b),
      dist: dist * (this.mode === 'end' ? 0.86 : this.cat.mode === 'leap' ? 0.7 : 1),
      yaw,
      pitch,
      sy: tall ? 0.1 : this.mode === 'won' || this.cat.mode === 'leap' ? 0.16 : 0.02,
    };
  }
  /* the smallest frame that holds the whole island, all four seasons of it */
  fit(yaw, pitch) {
    const L = this.L;
    if (L.fit) return L.fit;
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    let a = 1e9,
      b = -1e9,
      c = 1e9,
      d = -1e9;
    for (let z = 0; z < L.Z; z++)
      for (let x = 0; x < L.X; x++) {
        let h = -9,
          tree = false;
        for (let w = 0; w < 4; w++) {
          const q = cellAt(L, x, z, w);
          if (L.ground[q] !== VOID) {
            h = Math.max(h, L.kind[q] === K.TREE ? L.ground[q] + 0.8 : L.top[q] > 6 ? looks(L, q) : L.top[q]);
          }
        }
        if (h < -5) continue;
        for (const X of [x - 0.5, x + 0.5])
          for (const Z of [z - 0.5, z + 0.5])
            for (const Y of [-0.7, h + (z ? 0.3 : 0.3)]) {
              const r = X * cy - Z * sy,
                u = -X * sy * sp + Y * cp - Z * cy * sp;
              a = Math.min(a, r);
              b = Math.max(b, r);
              c = Math.min(c, u);
              d = Math.max(d, u);
            }
      }
    const y = 1,
      R = (a + b) / 2,
      U = (c + d) / 2 - y * cp,
      S = -U / sp;
    /* S = x·sin + z·cos */ return (L.fit = { w: b - a, h: d - c, x: R * cy + S * sy, z: S * cy - R * sy, y });
  }
  camSnap(keep) {
    const s = this.shot();
    if (!keep) Object.assign(this.cam, s);
    else {
      this.cam.u = s.u;
      this.cam.z = s.z;
      this.cam.y = s.y;
    }
    this.lastAn = this.U;
    this.lastTh = this.theta;
  }
  camMove(dt) {
    const s = this.shot(),
      c = this.cam,
      an = this.U;
    if (this.theta === this.lastTh) c.u -= an - this.lastAn;
    this.lastAn = an;
    this.lastTh = this.theta;
    const o = this.mode === 'title' ? { yaw: 0, pitch: 0, zoom: 1 } : this.orbit,
      sway = CALM ? 0 : 1;
    c.u = damp(c.u, s.u, 5, dt);
    c.y = damp(c.y, s.y, 5, dt);
    c.z = damp(c.z, s.z, 5, dt);
    c.dist = damp(c.dist, s.dist * o.zoom, 3.2, dt);
    c.yaw = damp(c.yaw, s.yaw + o.yaw + Math.sin(this.time * 0.23) * 0.022 * sway, 6, dt);
    c.pitch = damp(c.pitch, s.pitch + o.pitch + Math.sin(this.time * 0.31) * 0.01 * sway, 6, dt);
    c.sy = -(s.sy || 0) * 1 + ((c.sy === undefined ? -(s.sy || 0) : c.sy) + (s.sy || 0)) * Math.exp(-3 * dt);
  }

  /* ---------------- every frame ---------------- */
  loop(now) {
    if (document.hidden) {
      this.last = 0;
      return;
    }
    const raw = this.last ? (now - this.last) / 1000 : 0.016;
    this.last = now;
    this.adapt(raw);
    this.update(Math.min(raw, 0.05));
    this.draw();
  }
  /* Keep it smooth: draw fewer pixels on a slow machine, and undo that if it did not help.
     A screen shows whole frames only, so one small step may change nothing: three are tried before giving up. */
  adapt(raw) {
    const f = this.frames,
      E = this.stage.E,
      least = 0.42;
    if (raw < 0.001 || this.noAdapt || this.time < 1.5) return;
    f.push(raw);
    this.span = (this.span || 0) + raw;
    if (f.length < 50 && !(f.length > 7 && this.span > 2)) return;
    const m = f.slice().sort((a, b) => a - b)[f.length >> 1];
    f.length = 0;
    this.span = 0;
    const less = k => {
        E.scale = Math.max(least, E.scale * k);
      },
      t = this.tried;
    if (t && m >= t.m * 0.93) {
      if (t.n++ < 2 && E.scale > least) less(0.8);
      else {
        E.scale = t.scale;
        this.noAdapt = true;
      }
      return;
    }
    this.tried = null;
    if (m > 0.024 && E.scale > least) {
      this.tried = { m, scale: E.scale, n: 0 };
      less(m > 0.04 ? 0.7 : 0.84);
    }
  }
  update(dt) {
    this.time += dt;
    const V = this.V;
    this.idle = (this.idle || 0) + dt;
    if (this.outro) {
      const o = this.outro;
      o.t += dt;
      this.intro = 1 - smooth(clamp(o.t / 0.85, 0, 1));
      V.float = damp(V.float || 0, 0.45, 6, dt);
      if (o.t > 0.9) {
        this.outro = null;
        const y = V.float;
        o.then();
        this.V.float = y;
      }
    } else if (this.intro < 1) {
      this.intro = Math.min(1, this.intro + dt / 1.5);
      V.float = damp(V.float || 0, this.intro > 0.5 ? 0 : 0.45, this.intro > 0.5 ? 9 : 5, dt);
      if (this.introHop && this.intro > 0.72) {
        this.introHop = false;
        V.float = 0;
        V.squash = 0.22;
        if (this.mode === 'play') {
          this.snd.thud();
          this.dust(8);
        }
      }
    }
    if (this.mode === 'title') {
      this.titleT += dt;
      const p = 7.6,
        k = this.titleT % (p * 2),
        e = k < 3.2 ? 0 : k < 5.6 ? easeTurn((k - 3.2) / 2.4) : k < p + 3.2 ? 1 : k < p + 5.6 ? 1 - easeTurn((k - p - 3.2) / 2.4) : 0;
      this.theta = CALM ? 0 : (e * Math.PI) / 2;
      this.warp = 0;
    }
    if (this.anim) {
      const a = this.anim;
      a.t += dt;
      const k = Math.min(1, a.t / a.dur);
      a.up(k);
      if (k >= 1) {
        this.anim = null;
        a.end();
        if (!this.anim && this.mode === 'play' && this.cat.mode === 'sit') {
          if (this.queue.length) this.go(this.queue.shift());
          else if (this.held.length) this.go(this.held[this.held.length - 1]);
          else this.nextWalk();
        }
      }
    }
    if (this.fall) {
      const f = this.fall;
      f.t += dt;
      const h = f.y0 - f.y1,
        T = Math.sqrt(h) * 0.22,
        k = Math.min(1, f.t / T);
      f.k.y = f.y0 - h * k * k;
      if (k >= 1) {
        this.fall = null;
        if (f.splash) {
          this.snd.splash();
          this.splash(f.k);
        } else {
          this.snd.thud();
        }
      }
    }
    if (V.ryTo !== undefined) {
      let d = V.ryTo - V.ry;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      V.ry += d * (1 - Math.exp(-18 * dt));
    }
    V.squash = damp(V.squash || 0, 0, 13, dt);
    V.look = damp(V.look || 0, V.lookTo || 0, 9, dt);
    for (const c in V.gates) {
      const t = gateShut(this.L, this.s, +c) ? 0 : 1;
      V.gates[c] = V.gates[c] < t ? Math.min(t, V.gates[c] + dt * 2.2) : Math.max(t, V.gates[c] - dt * 2.8);
    }
    for (const c in V.plates) V.plates[c] = damp(V.plates[c], this.s.c === +c || this.s.crates.includes(+c) ? 1 : 0, 14, dt);
    if (this.cat.mode === 'leap') this.catStep(dt);
    if (this.time > this.cat.blinkAt + 0.13) this.cat.blinkAt = this.time + 1.5 + Math.random() * 4;
    this.sparks = this.sparks.filter(p => {
      p.t += dt;
      p.vy -= p.g * dt;
      p.u += p.vu * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      return p.t < p.d;
    });
    if (this.capT > 0) {
      this.capT -= dt;
      if (this.capT <= 0) {
        if (this.caps.length) this.showCap(this.caps.shift());
        else $('say').classList.remove('on');
      }
    }
    if (this.dialWake > 0) {
      this.dialWake -= dt;
      if (this.dialWake <= 0) $('dial').classList.remove('wake');
    }
    this.coach();
    if (this.mode === 'play' && this.idx !== 0 && this.idle > 45 && !this.nudged) {
      this.nudged = true;
      $('b-hint').classList.add('wake');
      this.say(TXT.stuck, 'later');
    }
    if (this.mode === 'end') this.years(dt);
    this.camMove(dt);
    this.listen();
  }
  /* the ending: the two of them stay put and the year goes round */
  years(dt) {
    const V = this.V,
      L = this.L;
    this.endT += dt;
    if (this.endT < 3.4) {
      this.endW = V.w;
      return;
    }
    const t = this.endT - 3.4,
      n = Math.floor(t / 8.5),
      k = t % 8.5,
      a = k < 2.4 ? easeTurn(k / 2.4) : k < 4.2 ? 1 : k < 6.6 ? 1 - easeTurn((k - 4.2) / 2.4) : 0;
    this.theta = CALM ? 0 : (a * Math.PI) / 2;
    V.w = this.endW + n + (CALM ? (k > 4 ? 1 : 0) : smooth(clamp((k - 2.6) / 1.4, 0, 1)));
    const y = L.top[cellAt(L, V.x, V.z, Math.round(V.w))];
    V.base = damp(V.base, y > 6 ? 1 : y, 6, dt);
    V.y = V.base;
    V.lookTo = Math.sin(this.time * 0.5) * 0.4;
  }
  listen() {
    if (this.time - (this.heard || -1) < 0.07) return;
    this.heard = this.time;
    const sn = Math.sin(this.theta) ** 2,
      w = [],
      p = [];
    for (let i = 0; i < 4; i++) {
      const d = near4(i - this.V.w),
        a = Math.max(0, 1 - Math.abs(d)),
        b = [1, 0.62, 0.34][Math.min(2, Math.round(Math.abs(d)))];
      w.push(lerp(a, b, sn) * (this.mode === 'title' ? 0.8 : 1));
      p.push(clamp(d * 0.55, -0.9, 0.9) * sn);
    }
    this.snd.mix(w, p, sn);
  }

  /* Draw a figure that lives at (x, z, w): every copy of it that touches the slice. */
  spots(x, z, w, fn) {
    const V = this.V,
      c = Math.cos(this.theta),
      s = Math.sin(this.theta),
      b = Math.round((V.w - w) / 4);
    for (let k = -4; k <= 4; k++) {
      const dx = x - V.x,
        dw = w + (b + k) * 4 - V.w,
        d = (-dx * s + dw * c) / 0.47,
        f = 1 - d * d;
      if (f <= 0.0025) continue;
      const u = dx * c + dw * s;
      if (Math.abs(u) < (this.stage.reach || 12) - 0.8) fn(u, Math.sqrt(f), dw);
    }
  }
  draw() {
    const V = this.V,
      C = this.cast,
      T = M4.trs,
      t = this.time,
      L = this.L;
    C.list = [];
    const things = [],
      c = Math.cos(this.theta),
      sn = Math.sin(this.theta),
      title = this.L === this.home,
      an = this.U;
    C.put('clouds', T(-(an * 0.55) % 40, 0, 0, 0, 0, 0, 1, 1, 1), null, true);
    if (title) {
      const [gx, gw] = titleGap(LANG),
        k = sn * sn;
      things.push({
        name: 'letters-' + LANG,
        x: V.x - gx * k,
        y: 3.15 + Math.sin(t * 0.8) * 0.07 - (1 - this.intro) * 9,
        z: 1.0,
        w: Math.round(V.w) - gw * (1 - k),
        once: true,
      });
    }
    /* the kid, and the kid a year away, and the kid two years away */
    const sq = V.squash || 0,
      br = Math.sin(t * 2.6) * 0.012,
      pose = {
        phase: V.phase || 0,
        swing: V.swing || 0,
        push: V.push || 0,
        lean: V.lean || 0,
        cheer: V.cheer || 0,
        look: V.look || 0,
        fly: (V.air || 0) * 0.8 + (V.float || 0) * 1.6 + (V.push || 0) * 0.4,
        nod: Math.sin(t * 2.6),
        t,
      };
    const kid = (u, f, dw) => {
      const one = () =>
        C.kid(
          T(u, V.y + (V.float || 0) + 0.001, V.z, V.ry, 0, 0, KID * f * (1 + sq * 0.55), KID * f * (1 - sq + br), KID * f * (1 + sq * 0.55)),
          Object.assign({ aw: dw }, pose),
        );
      if (Math.abs(dw) > 2 && this.mode !== 'end') C.half(one);
      else one();
    };
    if (!title) this.spots(V.x, V.z, V.w, kid);
    /* Kata */
    const cat = this.cat,
      blink = t > cat.blinkAt && t < cat.blinkAt + 0.13;
    if (title) {
      C.cat(T(0, V.base, 3.05, -0.15 + Math.sin(t * 0.2) * 0.2, 0, 0, 1.75, 1.75 * (1 + br), 1.75), {
        sit: 1,
        t,
        look: Math.sin(t * 0.45) * 0.55,
        pitch: -0.1 + Math.sin(t * 0.3) * 0.12,
        blink,
      });
    } else if (L.cat >= 0) {
      const x = cellX(L, L.cat),
        z = cellZ(L, L.cat),
        w = cellW(L, L.cat),
        y = L.top[L.cat];
      if (cat.mode === 'sit')
        this.spots(x, z, w, (u, f, dw) => {
          const a = Math.atan2(-u, V.z - z),
            far = Math.hypot(u, V.z - z),
            ry = 0.15,
            lk = clamp(near(a - ry), -1.0, 1.0) * clamp(1.6 - far * 0.12, 0.2, 1);
          C.cat(T(u, y, z, ry, 0, 0, CAT * f, CAT * f * (1 + br), CAT * f), { sit: 1, t, look: lk, blink, pitch: 0, aw: dw });
          if (f > 0.9 && Math.random() < 0.02)
            this.sparks.push({
              k: 'spark',
              u: an + u + (Math.random() - 0.5) * 0.8,
              y: y + 0.1,
              z: z + (Math.random() - 0.5) * 0.6,
              vu: 0,
              vy: 0.5,
              vz: 0,
              g: 0,
              s: 0.035,
              t: 0,
              d: 1.4,
              c: [255, 206, 92],
            });
        });
      else {
        const k = clamp(cat.t / 0.42, 0, 1),
          e = smooth(k),
          gone = cat.gone || 0,
          f = Math.sqrt(Math.max(0, 1 - gone * gone)),
          top = V.base + 1.02 * KID * (1 - sq) + (V.float || 0),
          u = lerp((x - V.x) * c + near4(w - V.w) * sn, 0, e),
          yy = lerp(y, top, e) + Math.sin(k * Math.PI) * 0.75;
        if (f > 0.02)
          this.spots(V.x, V.z, V.w, (du, ff) => {
            if (ff < 0.5) return;
            if (k < 1)
              C.cat(T(u + du, yy, lerp(z, V.z, e), V.ry + Math.PI * (1 - e), -0.5 + k, 0, CAT * 0.9, CAT * 0.9, CAT * 0.9), {
                sit: 0,
                t,
                stretch: Math.sin(k * Math.PI),
              });
            else
              C.cat(
                T(du, top, V.z, lerp(V.ry, 0.2, 0.8) + gone * 3, 0, 0, CAT * 0.9 * f, CAT * 0.9 * f * (1 + Math.sin(t * 22) * 0.008), CAT * 0.9 * f),
                {
                  sit: 1,
                  t,
                  look: Math.sin(t * 0.8) * 0.25,
                  blink: blink || (cat.t > 0.8 && cat.t < 1.9) || (this.mode === 'end' && Math.sin(t * 0.7) > -0.2),
                },
              );
          });
      }
      /* From any other season you see her half there: the place is right and the time is not. */
      const face = cat.mode === 'sit' ? clamp((c * c - 0.8) * 5, 0, 1) : 0;
      if (face > 0) {
        const d = (near4(w - V.w) * c) / 0.47,
          real = d * d < 1 ? Math.sqrt(1 - d * d) : 0,
          u = (x - V.x) * c,
          q = cellAt(L, x, z, Math.round(V.w)),
          over = L.ground[q] === VOID ? -9 : (L.top[q] > 6 ? looks(L, q) : L.top[q]) + countAt(this.s, q) + (gateShut(L, this.s, q) ? 2 : 0),
          far = Math.hypot(u, V.z - z),
          g = CAT * face * (1 - real) * clamp((far - 0.45) * 2.2, 0, 1);
        if (g > 0.02)
          C.half(() =>
            C.cat(T(u, Math.max(y, over) + 0.04 + Math.sin(t * 1.7) * 0.035, z, 0.15, 0, 0, g, g, g), {
              sit: 1,
              t,
              look: clamp(near(Math.atan2(-u, V.z - z) - 0.15), -1, 1) * clamp(1.6 - far * 0.12, 0.2, 1),
              blink,
              pitch: 0,
              aw: 0,
            }),
          );
      }
    }
    if (L.yarn >= 0 && !this.s.yarn && !title)
      this.spots(cellX(L, L.yarn), cellZ(L, L.yarn), cellW(L, L.yarn), (u, f) =>
        C.put(
          'yarn' + Math.max(0, this.idx),
          T(u, L.top[L.yarn] + 0.34 + Math.sin(t * 2.2) * 0.06, cellZ(L, L.yarn), t * 1.1, 0.35, 0, 1.25 * f, 1.25 * f, 1.25 * f),
        ),
      );
    if (this.mode === 'end')
      LEVELS.slice(0, 12).forEach((d, i) => {
        if (!(Save.d.done[d.id] || {}).yarn) return;
        const a = (i / 12) * Math.PI * 2 + t * 0.35,
          k = clamp((this.endT - 1 - i * 0.12) * 2, 0, 1);
        if (k > 0)
          C.put(
            'yarn' + i,
            T(Math.sin(a) * 1.55, V.base + 0.75 + Math.sin(t * 1.6 + i * 1.7) * 0.16, V.z + Math.cos(a) * 1.55, t + i, 0.4, 0, k, k, k),
          );
      });
    for (const p of this.prints)
      if (this.L !== this.home)
        this.spots(p.x, p.z, 0, (u, f) => {
          if (f > 0.5) C.put('print', T(u, p.y, p.z, FACE[p.a], 0, 0, 1, 1, 1), null, true);
        });
    let pw = V.w; // the year repeats across the slice, but the trail is drawn once, walking on from the kid
    this.trail.forEach((p, i) => {
      const k = clamp((t - p.t) * 5, 0, 1),
        at = (pw += near4(p.w - pw)) - V.w;
      if (k > 0)
        this.spots(p.x, p.z, p.w, (u, f, dw) => {
          if (Math.abs(dw - at) < 1)
            C.put(
            'paw',
            T(
              u,
              p.y + 0.01,
              p.z,
              FACE[p.a] + Math.PI,
              0,
              0,
              1.35 * f * k * (1 + 0.06 * Math.sin(t * 5 - i)),
              1,
              1.35 * f * k * (1 + 0.06 * Math.sin(t * 5 - i)),
            ),
              null,
              true,
            );
        });
    });
    if (this.mouse && this.mode === 'play' && !this.anim && this.intro >= 1) {
      const h = this.pickCell(...this.mouse),
        ok = h >= 0 && h !== this.s.c;
      $('view').classList.toggle('can', ok);
      if (ok) {
        const y = (L.top[h] > 6 ? looks(L, h) : L.top[h]) + countAt(this.s, h) + (gateShut(L, this.s, h) ? 2 : 0);
        C.put('cursor', T(this.hitU, y + 0.01, cellZ(L, h), 0, 0, 0, 1, 1, 1), null, true);
      }
    }
    for (const p of this.sparks) {
      const k = 1 - p.t / p.d,
        s = p.s * (p.k === 'heart' ? Math.min(1, p.t * 6) * Math.min(1, k * 3) : k);
      const col = p.c ? [Math.pow(p.c[0] / 255, 2.2), Math.pow(p.c[1] / 255, 2.2), Math.pow(p.c[2] / 255, 2.2), 0.85] : null;
      C.put(p.k, T(p.u - an, p.y, p.z, p.spin ? Math.sin(t * 3 + p.u) * 0.5 : p.t * 5, p.spin ? 0 : p.t * 4, 0, s, s, s), col, true);
    }
    V.crates.forEach(k => things.push({ name: 'crate', x: k.x, y: k.y, z: k.z, w: k.w }));
    for (const g in V.gates) {
      const e = smooth(V.gates[g]);
      things.push({ name: 'gate' + L.gate[g], x: cellX(L, +g), y: L.top[g] - 1.985 * e, z: cellZ(L, +g), w: cellW(L, +g) });
    }
    for (const g in V.plates) {
      const q = V.plates[g];
      things.push({
        name: 'plate' + L.plate[g],
        x: cellX(L, +g),
        y: L.top[g] - q * 0.035,
        z: cellZ(L, +g),
        w: cellW(L, +g),
        tint: q > 0.02 ? [1.2, 1.15, 1, q * 0.28] : null,
      });
    }
    const s = {
      px: V.x,
      pw: V.w,
      y: V.base + (V.float || 0) * 0.5,
      z: V.z,
      theta: this.theta,
      time: t,
      cam: this.cam,
      things,
      cast: C,
      intro: this.intro,
      warp: this.warp,
      win: title ? 0 : 1,
      flakeA: clamp(this.intro * 1.4, 0, 1),
      still: CALM,
      flakes: CALM ? 60 : 230,
      tilt: title ? 0.3 : 0.8,
      reach: this.idx === 0 ? 3.7 : 0,
    };
    this.lastF = this.stage.frame(s);
    this.stage.E.render(this.lastF);
    if (this.mode === 'play' || this.mode === 'move') this.dial();
    this.names();
  }
  /* The names of the seasons, on the stripes, while the year stands side by side. A cat marks the one she sits in. */
  names() {
    const box = $('names'),
      on = this.mode === 'play' && Math.sin(this.theta) ** 2 > 0.9;
    if (on !== this.named) {
      this.named = on;
      box.classList.toggle('on', on);
    }
    if (!on) return;
    const L = this.L,
      V = this.V,
      F = this.lastF,
      v = $('view'),
      W = v.clientWidth,
      H = v.clientHeight,
      base = Math.round(V.w),
      x = Math.round(V.x),
      cat = this.cat.mode === 'sit' && L.cat >= 0 ? cellW(L, L.cat) : -1;
    while (box.children.length < 9) {
      const e = document.createElement('span');
      e.innerHTML = '<svg><use href="#i-cat"/></svg><b></b>';
      box.append(e);
    }
    for (let i = 0; i < 9; i++) {
      const e = box.children[i],
        k = i - 4,
        w = mod4(base + k),
        u = base + k - V.w;
      let z = L.Z - 1;
      while (z >= 0 && L.ground[cellAt(L, x, z, w)] === VOID) z--;
      const show = z >= 0 && Math.abs(u) < Math.min(3.5, this.stage.reach - 1.1);
      e.hidden = !show;
      if (!show) continue;
      const p = M4.pt(F.vp, u, L.ground[cellAt(L, x, z, w)] - 0.6, z + 0.5),
        b = e.lastChild,
        c = (k ? '' : 'me ') + (w === cat ? 'cat' : '');
      if (b.textContent !== TXT.season[w]) b.textContent = TXT.season[w];
      if (e.className !== c) e.className = c;
      e.style.transform = 'translate(' + (((p[0] + 1) / 2) * W).toFixed(1) + 'px,' + (((1 - p[1]) / 2) * H).toFixed(1) + 'px) translate(-50%,-50%)';
    }
  }

  /* The dial is a map of the two directions you can trade: x, and w. The line across it is what you see. */
  dial() {
    const cv = $('dialc'),
      S = $('dial').clientWidth || 164,
      d = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(S * d)) cv.width = cv.height = Math.round(S * d);
    const g = cv.getContext('2d'),
      V = this.V,
      L = this.L,
      c = Math.cos(this.theta),
      s = Math.sin(this.theta),
      R = S * 0.385,
      q = R / 2.55;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, S, S);
    g.translate(S / 2, S / 2);
    g.beginPath();
    g.arc(0, 0, S * 0.485, 0, 7);
    g.fillStyle = 'rgba(7,34,43,.80)';
    g.fill();
    g.save();
    g.beginPath();
    g.arc(0, 0, R, 0, 7);
    g.fillStyle = '#04161d';
    g.fill();
    g.clip();
    g.save();
    g.rotate(this.theta); /* map: x to the right, w up; it turns with the finger, and the line across it stays level */
    const cx = Math.round(V.x),
      cw = Math.round(V.w),
      z = Math.round(V.z),
      H = V.base;
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        const x = cx + i,
          w = cw + j;
        if (x < 0 || x >= L.X || z < 0 || z >= L.Z) continue;
        const k = cellAt(L, x, z, w),
          top = L.top[k];
        if (top === VOID) continue;
        const n = countAt(this.s, k),
          shut = gateShut(L, this.s, k),
          h = top + n + (shut ? 2 : 0),
          X = (x - V.x) * q,
          Y = -(w - V.w) * q,
          p = PAL[mod4(w)];
        let col = p.top[0],
          wet = L.kind[k] === K.WATER && !n;
        if (wet) col = p.water;
        else if (L.kind[k] === K.ICE) col = [176, 214, 234];
        const no = wet || h - H > 1;
        g.fillStyle = 'rgb(' + shade(col, no ? 0.42 : h > H ? 1.06 : h < H ? 0.84 : 1).map(v => v | 0) + ')';
        g.fillRect(X - q / 2 + 0.6, Y - q / 2 + 0.6, q - 1.2, q - 1.2);
        if (no && !wet) {
          g.fillStyle = 'rgba(4,22,29,.55)';
          g.fillRect(X - q * 0.28, Y - q * 0.28, q * 0.56, q * 0.56);
        }
        if (n) {
          g.fillStyle = '#c98a4b';
          g.fillRect(X - q * 0.3, Y - q * 0.3, q * 0.6, q * 0.6);
          g.strokeStyle = '#5e3a1e';
          g.lineWidth = 1.5;
          g.strokeRect(X - q * 0.3, Y - q * 0.3, q * 0.6, q * 0.6);
        }
        if (L.plate[k] >= 0 && !n) {
          g.fillStyle = 'rgb(' + GATE_COL[L.plate[k]] + ')';
          g.fillRect(X - q * 0.2, Y - q * 0.2, q * 0.4, q * 0.4);
        }
        if (shut) {
          g.fillStyle = 'rgb(' + GATE_COL[L.gate[k]] + ')';
          g.fillRect(X - q * 0.2, Y - q * 0.2, q * 0.4, q * 0.4);
        }
        if (k === L.yarn && !this.s.yarn) {
          g.fillStyle = 'rgb(' + YARN_COL[Math.max(0, this.idx)] + ')';
          g.beginPath();
          g.arc(X, Y, q * 0.24, 0, 7);
          g.fill();
        }
      }
    if (L.cat >= 0 && this.cat.mode === 'sit') {
      const row = cellZ(L, L.cat) === z,
        r = near4(cellW(L, L.cat) - cw);
      for (const j of [r - 4, r, r + 4]) {
        g.save();
        g.globalAlpha = row ? 1 : 0.55;
        g.translate((cellX(L, L.cat) - V.x) * q, -(cw + j - V.w) * q);
        g.rotate(-this.theta);
        g.fillStyle = '#07222b';
        g.beginPath();
        g.moveTo(-6, 5);
        g.lineTo(-6, -7);
        g.lineTo(-2, -3);
        g.lineTo(2, -3);
        g.lineTo(6, -7);
        g.lineTo(6, 5);
        g.closePath();
        g.fill();
        g.fillStyle = '#ffbe4d';
        g.fillRect(-4, -1, 3, 3);
        g.fillRect(1, -1, 3, 3);
        g.restore();
      }
    }
    g.restore();
    g.fillStyle = 'rgba(251,253,252,.20)';
    g.fillRect(-R, -q / 2, 2 * R, q);
    g.fillStyle = '#fbfdfc';
    g.fillRect(-R, -q / 2 - 1, 2 * R, 2);
    g.fillRect(-R, q / 2 - 1, 2 * R, 2);
    g.fillStyle = '#fbfdfc';
    g.beginPath();
    g.arc(0, 0, q * 0.33, 0, 7);
    g.fill();
    g.fillStyle = '#ff5747';
    g.beginPath();
    g.arc(0, 0, q * 0.22, 0, 7);
    g.fill();
    g.restore();
    g.font = '700 ' + Math.round(S * 0.105) + 'px Handjet, Arial';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fbfdfc';
    const rr = S * 0.432;
    for (const [name, k] of [
      [TXT.ana, 1],
      [TXT.kata, -1],
    ]) {
      const a = -this.theta - 0,
        X = Math.sin(this.theta) * rr * k,
        Y = -Math.cos(this.theta) * rr * k;
      g.save();
      g.translate(X, Y);
      let r = Math.atan2(X, -Y);
      if (k < 0 && Math.abs(r) > 1.6) r += Math.PI;
      if (Math.abs(r) > 1.6) r -= Math.sign(r) * Math.PI;
      g.rotate(r);
      g.fillText(name, 0, 0);
      g.restore();
    }
  }

  /* survive a republish of the page while somebody is playing */
  keepHot() {
    const h = window.claude && window.claude.hot;
    if (h && h.snapshot && !this.hot) {
      this.hot = true;
      h.snapshot(() =>
        this.mode === 'play' && this.L !== this.home
          ? { i: this.idx, no: this.day ? this.def.no : 0, date: this.def.date || '', s: this.s, h: this.hist.slice(-200), n: this.steps }
          : {},
      );
    }
  }
}
const near = a => Math.atan2(Math.sin(a), Math.cos(a));

/* a sentence with keys in it */
function keyed(p, text) {
  p.textContent = '';
  for (const s of text.split(/(\[[^\]]+\])/)) {
    if (s[0] === '[') {
      const k = document.createElement('kbd');
      k.textContent = s.slice(1, -1);
      p.append(k);
    } else p.append(s);
  }
}

/* ---------------- the year: twelve months, and sometimes one more ---------------- */
class YearWheel {
  constructor(g) {
    this.g = g;
  }
  openUpTo() {
    let n = 0;
    for (let i = 0; i < 12; i++) if (Save.d.done[LEVELS[i].id]) n = i + 1;
    return Math.min(11, n + 1);
  }
  show() {
    const g = this.g;
    g.held = [];
    const pt = (r, a) => [(Math.sin(a) * r).toFixed(1), (-Math.cos(a) * r).toFixed(1)],
      arc = (r0, r1, a, b) => {
        const p = pt(r1, a),
          q = pt(r1, b),
          s = pt(r0, b),
          t = pt(r0, a);
        return `M${p}A${r1} ${r1} 0 0 1 ${q}L${s}A${r0} ${r0} 0 0 0 ${t}Z`;
      },
      D = Math.PI / 6,
      lim = this.openUpTo(),
      all = g.yarns() >= 12;
    const col = [
      ['#f0a04a', '#e58c39', '#d97a30'],
      ['#e4eef9', '#d3e3f4', '#c2d7ee'],
      ['#b5de7c', '#a0d267', '#8bc655'],
      ['#f7d679', '#f0c75f', '#e8b84a'],
    ];
    let h = '';
    const today = hebrewDay(new Date()) || {};
    LEVELS.slice(0, 12).forEach((d, i) => {
      const a = i * D,
        m = a + D / 2,
        done = Save.d.done[d.id],
        ok = i <= lim,
        [x, y] = pt(214, m),
        [mx, my] = pt(150, m),
        [nx, ny] = pt(292, m),
        here = today.month === d.id || (today.month === 'adara' && d.id === 'adar');
      h +=
        `<g ${ok ? `role="button" tabindex="0" data-i="${i}"` : 'class="shut"'} aria-label="${TXT.months[d.id]}${done ? TXT.found : ''}"><path class="s" d="${arc(112, 270, a + 0.008, m + D / 2 - 0.008)}" fill="${col[(i / 3) | 0][i % 3]}"/><text x="${x}" y="${y}">${TXT.months[d.id]}</text>` +
        (done
          ? `<svg x="${mx - (done.yarn ? 25 : 13)}" y="${my - 13}" width="26" height="26" fill="#07222b"><use href="#i-paw"/></svg>` +
            (done.yarn
              ? `<svg x="${mx - -1}" y="${my - 13}" width="26" height="26" fill="rgb(${YARN_COL[i]})" color="rgb(${YARN_COL[i]})"><use href="#i-yarn"/></svg>`
              : '')
          : '') +
        (here ? `<circle cx="${nx}" cy="${ny}" r="7" fill="#ff5747"><title>${TXT.now}</title></circle>` : '') +
        '</g>';
    });
    const s = 6 * D;
    if (all) {
      const [x, y] = pt(318, s);
      h += `<g role="button" tabindex="0" data-i="12" aria-label="${TXT.months.adarb}"><path class="s" d="${arc(112, 296, s - 0.055, s + 0.055)}" fill="#07222b" stroke="#ffbe4d" stroke-width="4"/><text x="${x}" y="${y}" style="fill:#ffbe4d">${TXT.months.adarb}</text></g>`;
    } else
      h += `<path d="M${pt(112, s)}L${pt(140, s + 0.02)}L${pt(168, s - 0.018)}L${pt(200, s + 0.02)}L${pt(236, s - 0.012)}L${pt(270, s + 0.006)}" fill="none" stroke="#07222b" stroke-width="5" stroke-linejoin="round"/>`;
    const n = g.yarns();
    h += `<circle r="100" fill="#0f4a57"/><svg x="-34" y="-62" width="68" height="68" fill="#ffbe4d" color="#ffbe4d"><use href="#i-yarn"/></svg><text y="36" style="fill:#fbfdfc;font-size:40px">${TXT.yarnCount(n)}</text>`;
    $('wheelbox').innerHTML = `<svg viewBox="-330 -330 660 660" role="group" aria-label="${TXT.wheel}">${h}</svg>`;
    $('year').hidden = false;
    $('yhome').hidden = g.mode === 'title';
    $('rule').textContent = TXT.rule;
    $('fact').textContent = TXT.fact;
    keyed($('keys'), TXT.keys);
    $('yback').textContent = g.mode === 'title' ? TXT.back.title : TXT.back.game;
    $('wheelbox')
      .querySelectorAll('[data-i]')
      .forEach(e => {
        const f = () => {
          g.snd.start();
          g.snd.click();
          this.hide();
          g.open(+e.dataset.i);
        };
        e.addEventListener('click', f);
        e.addEventListener('keydown', k => {
          if (k.key === 'Enter' || k.key === ' ') {
            k.preventDefault();
            k.stopPropagation();
            f();
          }
        });
      });
    const cur = $('wheelbox').querySelector(`[data-i="${clamp(g.idx < 0 ? g.goto : g.idx, 0, 12)}"]`);
    if (cur) cur.focus({ preventScroll: true });
  }
  hide() {
    $('year').hidden = true;
    $('view').focus({ preventScroll: true });
  }
}

let game;
{
  Save.load();
  speak(Save.d.lang);
  const start = d => {
    try {
      game = new Game();
      if (d && d.s && (d.no || LEVELS[d.i])) game.open(d.no ? dayLevel(d.no, d.date) : d.i, { state: d.s, hist: d.h, steps: d.n });
    } catch (e) {
      console.error(e);
      $('fail').hidden = false;
      $('title').hidden = true;
    }
  };
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start);
  else start(hot && hot.data);
}
