/* ---------------------------------------------------------------
   Game. Turns and loops, the music of the steps, the list of islands and the save.
   --------------------------------------------------------------- */
const $ = id => document.getElementById(id);
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = c => `rgb(${c.map(Math.round)})`;
const star = on => `<svg class="star${on ? ' on' : ''}"><use href="#i-star"/></svg>`;
const KEYS = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};
const PACE = 0.2; // seconds for one turn

const WORLD = WORLDS.map(([id, list]) => ({
  id,
  isles: list.map(([id2, name, echoes, map, par, answer], i) => ({
    id: id2,
    name,
    echoes,
    map,
    par,
    answer,
    world: id,
    i,
    day: i / Math.max(1, list.length - 1),
  })),
}));
const ISLES = WORLD.flatMap(w => w.isles);

/* done: island -> fewest steps so far. met: what was already explained */
const Save = {
  key: 'another-me',
  d: { done: {}, met: {}, sound: true, at: '' },
  load() {
    try {
      const t = JSON.parse(localStorage.getItem(this.key));
      if (t && t.done && t.met) Object.assign(this.d, t);
    } catch (e) {}
  },
  put() {
    try {
      localStorage.setItem(this.key, JSON.stringify(this.d));
    } catch (e) {}
  },
};
/* the most steps for three stars and for two */
const LIMITS = par => [Math.ceil(par * 1.2) + 1, Math.ceil(par * 1.6) + 2];
const starsFor = (def, n) => (n ? 3 - LIMITS(def.par).filter(m => n > m).length : 0);
const solved = w => w.isles.filter(d => Save.d.done[d.id]).length;
/* A world opens when half of the one before it is solved, and three unsolved islands of an open world are always open */
const missing = w => (w ? Math.max(0, Math.ceil(WORLD[w - 1].isles.length / 2) - solved(WORLD[w - 1])) : 0);
const isOpen = def => {
  const w = WORLD.findIndex(v => v.id === def.world);
  return !!Save.d.done[def.id] || (!missing(w) && def.i < solved(WORLD[w]) + 3);
};
/* the next island worth playing after this one */
function after(def) {
  const from = ISLES.indexOf(def) + 1,
    round = [...ISLES.slice(from), ...ISLES.slice(0, from)];
  return round.find(d => isOpen(d) && !Save.d.done[d.id]) || round[0];
}

/* The sound of the first game, but the tune is made of steps: every body is an instrument, every cell a note of the chord of the moment.
   So an echo plays your melody again, and a good plan sounds good. */
class Steps extends Sound {
  start() {
    const had = this.C;
    super.start();
    if (had || !this.C) return;
    const to = (v, node) => {
      const g = this.C.createGain();
      g.gain.value = v;
      g.connect(node);
      return g;
    };
    this.far = to(0.7, this.fx); // echoes sound from farther away
    this.far.connect(to(0.9, this.rev));
    this.near = to(1, this.fx);
    this.near.connect(to(0.25, this.rev));
    this.chord = CHORDS[0];
  }
  beat(k, t) {
    if (k & 31) return;
    const hz = n => 146.83 * Math.pow(2, n / 12);
    this.chord = CHORDS[(k >> 5) % 8];
    this.pad(this.chord.map(hz), t, 32 * 0.198);
    this.bass(hz(this.chord[0] - 12), t);
  }
  note(j, me, pitch) {
    if (!this.ok()) return;
    const [i, up, v] = me ? [2, 12, 0.42] : [[1, 12, 0.3], [0, 24, 0.14], [3, 0, 0.32], [1, 0, 0.3]][j]; // prettier-ignore
    this.play(i, 146.83 * Math.pow(2, (this.chord[pitch] + up) / 12), this.t + (me ? 0 : 0.02 + j * 0.015), v, me ? this.near : this.far);
  }
  zap() {
    if (!this.ok()) return;
    this.blip(this.t, 1400, 90, 0.3, 0.2, 'sawtooth');
    this.hiss(this.t, 0.25, 'highpass', 2500, 5000, 1, 0.3);
  }
}

class Game {
  constructor() {
    this.stage = new Stage($('view'));
    this.snd = new Steps();
    this.time = 0;
    this.since = 0;
    this.frames = [];
    this.lines = [];
    if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
    this.bind();
    this.sound(Save.d.sound);
    this.title();
    this.raf = t => {
      const raw = Math.min(0.5, (t - (this.last || t)) / 1000);
      this.last = t;
      adapt(this, raw);
      this.update(Math.min(raw, 0.05));
      this.draw();
      requestAnimationFrame(this.raf);
    };
    requestAnimationFrame(this.raf);
  }

  /* ---------------- where we are ---------------- */
  setMode(m) {
    this.mode = m;
    document.body.dataset.mode = m;
    $('won').hidden = m !== 'won';
  }
  title() {
    this.setMode('title');
    this.hush();
    $('go').textContent = Object.keys(Save.d.done).length ? TXT.goOn : TXT.play;
    const h = new Date().getHours();
    this.show(h < 5 ? 1 : h < 9 ? 0 : h < 15 ? 0.25 : h < 18 ? 0.5 : h < 20 ? 0.72 : h < 22 ? 0.88 : 1);
  }
  /* behind the title an island solves itself, every time another one */
  show(day = this.day) {
    this.day = day;
    const nice = ISLES.filter(d => d.echoes > 1 && d.par < 24);
    this.enter(pick(Math.random, nice.length ? nice : ISLES), day);
    this.perform();
  }
  enter(def, day = def.day) {
    Object.assign(this, { def, L: parse(def), echoes: [], clock: 0, queue: [], held: null, goal: -1, slide: null, later: null, demo: null });
    Object.assign(this, { before: null, told: {}, idle: 0, zapped: 0, leave: 0, nudge: null, rise: CALM ? 0 : 1 });
    this.path = [this.L.start];
    this.stage.setIsland(this.L, def.world, day);
    this.snd.mix([0.5, 0.35, day > 0.8 ? 0.8 : 0, 0.3], [0, 0.4, -0.4, 0], 1 - day);
    this.layout();
    this.hud();
  }
  play(def) {
    this.setMode('play');
    this.hush();
    Save.d.at = def.id;
    Save.put();
    this.enter(def);
    const has = k => this.L.cells.some(c => c.k === k),
      { plates, lamps } = this.L;
    const signs = {
      gate: has('gate'),
      bridge: has('bridge'),
      heavy: plates.some(p => p.need > 1),
      beam: lamps.some(l => l.beat === '1'),
      blink: lamps.some(l => l.beat !== '1'),
      arrow: has('arrow'),
      pad: has('pad'),
      mirror: has('mirror'),
      high: this.L.cells.some(c => c.high),
      cloud: has('track'),
      lever: plates.some(p => p.hold === Infinity),
      glass: plates.some(p => p.hold > 0 && p.hold < 9),
      eye: has('eye'),
    };
    this.once('walk', document.body.classList.contains('touch') ? TXT.walkTouch : TXT.walk);
    for (const k in signs) if (signs[k]) this.once(k, TXT.signs[k]);
  }
  /* the part of the screen that is free for the island */
  layout() {
    const box = id => $(id).getBoundingClientRect(),
      H = innerHeight,
      low = H <= 480 && this.mode !== 'title';
    this.stage.room = {
      left: low ? 150 : 14,
      right: low ? 150 : 14,
      top: this.mode === 'title' ? 56 : box('where').bottom + 12,
      bottom: low ? 14 : H - (this.mode === 'title' ? box('titlebox').top - 10 : box('deck').top - 14),
    };
    this.stage.refit();
  }

  /* ---------------- words ---------------- */
  say(text) {
    if (!this.lines.includes(text)) this.lines.push(text);
  }
  once(key, text) {
    if (Save.d.met[key]) return;
    Save.d.met[key] = 1;
    Save.put();
    this.say(text);
  }
  tell(key) {
    if (this.told[key]) return;
    this.told[key] = 1;
    this.lines = this.lines.slice(0, 1);
    this.lineT = Math.min(this.lineT || 0, 0.3);
    this.say(TXT[key]);
  }
  hush() {
    this.lines = [];
    this.lineT = 0;
    this.line = null;
    $('say').classList.remove('on');
  }
  talk(dt) {
    if (this.line) {
      if ((this.lineT -= dt) > 0) return;
      this.line = null;
      this.lineT = 0.35;
      $('say').classList.remove('on');
      this.lines.shift();
    } else if (this.lines.length && (this.lineT = (this.lineT || 0) - dt) <= 0) {
      this.line = this.lines[0];
      this.lineT = 2.2 + this.line.length * 0.06;
      $('say').textContent = this.line;
      $('say').classList.add('on');
    }
  }

  /* ---------------- turns ---------------- */
  get total() {
    return [...this.echoes, this.path].reduce((n, p) => n + p.length - 1, 0);
  }
  get over() {
    return this.path.hit || this.path.win;
  }
  press(d) {
    this.goal = -1;
    if (this.demo) return this.demoOver();
    if (this.mode === 'play' && !this.over && this.queue.length < 2) this.queue.push(d);
  }
  go(d) {
    const { L, echoes, path } = this,
      r = step(L, echoes, path, d);
    if (r.why) {
      this.held = null;
      this.goal = -1;
      this.queue = [];
      this.nudge = { d, t: 0 };
      this.snd.bump();
      if (r.why !== 'wall') this.tell(r.why);
      return;
    }
    // a tapped way does not lead through a beam by itself
    if (r.hit && this.goal >= 0 && r.to !== this.goal) return void (this.goal = -1);
    path.push(r.to);
    Object.assign(path, { hit: r.hit, win: r.win });
    if (r.to === this.goal) this.goal = -1;
    this.idle = 0;
    this.hud();
  }
  /* The clock came to turn t: here is everything that is heard. */
  arrive(t) {
    const { L, snd, echoes, path } = this,
      all = [...echoes, path],
      was = view(L, all, t - 1),
      now = view(L, all, t);
    all.forEach((p, j) => {
      const me = p === path;
      if (t < p.length && p[t] !== p[t - 1]) snd.note(j, me, this.pitch(now.at[j]));
      if (t === p.length - 1 && p.hit) {
        snd.zap();
        const c = now.at[j];
        this.stage.burst(cellX(L, c), 0.35, cellZ(L, c), [[255, 80, 90], [255, 200, 120]], me ? 16 : 7); // prettier-ignore
      }
    });
    const turned = [0, 1, 2, 3].filter(c => was.on[c] !== now.on[c]);
    if (turned.length) snd.plate(now.on[turned[0]]);
    if (t < path.length - 1) return;
    if (path.win) this.win();
    else if (path.hit) this.struck();
    else if (this.mode === 'play' && !this.demo) {
      if (L.plates.some(p => p.at === now.at.at(-1)) && !echoes.length) this.once('plate', TXT.plate);
      if (echoes.length && t === 2) this.once('wait', TXT.wait);
    }
  }
  pitch(cell) {
    return ((cell % this.L.w) + 2 * Math.floor(cell / this.L.w)) % 5;
  }
  struck() {
    this.zapped = 1;
    if (this.demo) return;
    if (this.echoes.length < this.L.echoes) {
      this.once('hit', TXT.hit);
      this.later = { t: 0.8, do: () => this.loop() };
    } else this.tell('hitLast');
    this.hud();
  }
  win() {
    const { L } = this;
    this.snd.win();
    this.stage.burst(cellX(L, L.exit), 0.6 + (L.cells[L.exit].high ? HIGH : 0), cellZ(L, L.exit), [[255, 190, 77], [255, 240, 200], [255, 122, 92]], 34, 3); // prettier-ignore
    if (this.demo) return void (this.later = { t: 1.6, do: () => (this.mode === 'title' ? this.show() : this.demoOver()) });
    this.later = { t: 1.05, do: () => this.finish() };
  }
  finish() {
    const n = this.total,
      { def } = this,
      stars = starsFor(def, n),
      { done } = Save.d;
    done[def.id] = Math.min(n, done[def.id] || n);
    Save.put();
    this.hush();
    this.setMode('won');
    $('wonstars').innerHTML = [1, 2, 3].map(k => star(k <= stars)).join('');
    $('wonstars').setAttribute('aria-label', TXT.isle(def.i + 1, def.name, stars));
    $('wonline').textContent = pick(Math.random, TXT.won[stars]);
    $('wonsteps').textContent = TXT.best(n, def.par);
    $('next').focus({ preventScroll: true });
  }

  /* ---------------- time ---------------- */
  /* moves the clock to another turn, and everybody with it */
  wind(to, len, then) {
    this.slide = { from: this.clock, to, t: 0, len, then };
    this.queue = [];
    this.held = this.later = null;
    this.goal = -1;
  }
  settle() {
    const s = this.slide;
    if (!s) return;
    this.slide = null;
    this.clock = s.to;
    s.then();
    this.hud();
  }
  back(then) {
    this.snd.turn(false);
    this.wind(0, CALM ? 0.01 : clamp(0.4 + this.clock * 0.03, 0.45, 1.1), then);
  }
  split() {
    const n = this.echoes.length;
    this.back(() => {
      this.echoes.push(this.path);
      this.path = [this.L.start];
      this.zapped = 0;
      const c = this.L.start;
      this.stage.burst(cellX(this.L, c), 0.5, cellZ(this.L, c), [ECHO[n]], 14);
      if (!this.demo) this.once('echo', TXT.echo);
    });
  }
  loop() {
    if (this.demo || this.slide || this.mode !== 'play' || this.path.win) return;
    if (this.path.length < 2 || this.echoes.length >= this.L.echoes) {
      this.snd.bump();
      return this.tell(this.path.length < 2 ? 'empty' : 'none');
    }
    this.split();
  }
  undo() {
    if (this.demo || this.mode !== 'play') return;
    this.settle();
    const { path, echoes } = this,
      redo = p => {
        if (p.hit) p.pop();
        p.hit = p.win = false;
      };
    this.idle = 0;
    if (path.length > 1) {
      this.clock = Math.min(this.clock, path.length - 1);
      this.snd.back();
      this.wind(path.length - 2, 0.12, () => {
        path.pop();
        path.hit = path.win = false;
        this.zapped = 0;
      });
    } else if (echoes.length || this.before) {
      if (echoes.length) redo((this.path = echoes.pop()));
      else {
        Object.assign(this, this.before);
        this.before = null;
        redo(this.path);
      }
      this.snd.turn(true);
      this.wind(this.path.length - 1, 0.5, () => {});
      this.hud();
    }
  }
  again() {
    if (this.demo || this.mode !== 'play') return;
    this.settle();
    const { echoes, path } = this;
    if (this.total) this.back(() => Object.assign(this, { before: { echoes, path }, echoes: [], path: [this.L.start], zapped: 0 }));
  }

  /* ---------------- the solution ---------------- */
  ask() {
    if (this.demo) return this.demoOver();
    if (this.mode !== 'play') return;
    if (this.sure && this.time - this.sure < 6) {
      this.sure = 0;
      this.hush();
      this.say(TXT.watch);
      this.settle();
      this.back(() => {
        Object.assign(this, { echoes: [], path: [this.L.start], before: null, zapped: 0 });
        this.perform();
      });
    } else {
      this.sure = this.time;
      this.hush();
      this.say(TXT.ask);
    }
  }
  perform() {
    this.demo = { moves: [...this.def.answer], rest: 0.9 };
    this.hud();
  }
  demoOver() {
    if (this.mode !== 'play') return;
    const { def } = this;
    this.hush();
    this.enter(def);
    this.rise = 0;
    this.say(TXT.yours);
  }

  /* the first step of the shortest way to a cell, as things are now */
  wayTo(goal) {
    const { L } = this,
      t = this.path.length - 1,
      now = view(L, [...this.echoes, this.path], t),
      from = now.at.at(-1),
      seen = { [from]: '' },
      list = [from];
    for (const c of list)
      for (const d of 'URDL') {
        const n = next(L, c, d),
          a = L.cells[c],
          b = L.cells[n];
        if (!b || (a.k === 'arrow' && a.d !== d) || (b.k === 'arrow' && b.d !== d)) continue;
        const cloud = b.k === 'track' && L.clouds.some(k => cloudCell(k, t + 1) === n);
        if (!(FLOOR.has(b.k) || cloud) || (b.high && !a.high && !now.at.slice(0, -1).includes(c))) continue;
        if ((b.k === 'gate' || b.k === 'bridge') && !now.on[b.c]) continue;
        const to = b.k === 'pad' ? b.to : n;
        if (n === goal || to === goal) return seen[c] || d;
        if (to in seen || cloud) continue;
        seen[to] = seen[c] || d;
        list.push(to);
      }
    return '';
  }

  /* ---------------- every frame ---------------- */
  update(dt) {
    this.time += dt;
    this.since += dt;
    this.idle += dt;
    this.talk(dt);
    this.rise = Math.max(0, this.rise - dt * 1.1);
    if (this.nudge && (this.nudge.t += dt * 6) > 1) this.nudge = null;
    if (this.later && (this.later.t -= dt) <= 0) {
      const f = this.later.do;
      this.later = null;
      f();
    }
    const s = this.slide;
    if (s) {
      s.t = Math.min(1, s.t + dt / s.len);
      this.clock = s.from + (s.to - s.from) * glide(s.t);
      if (s.t === 1) this.settle();
      return;
    }
    const left = this.path.length - 1 - this.clock;
    if (this.demo && !left && !this.over) {
      if ((this.demo.rest -= dt) < 0) {
        const d = this.demo.moves.shift();
        this.demo.rest = 0.1;
        if (d) d === '|' ? this.split() : this.go(d);
      }
    } else if (this.demo && !left && this.path.hit && this.demo.moves[0] === '|') {
      if ((this.demo.rest -= dt) < -0.5) this.demo.moves.shift() && this.split();
    } else if (!this.demo && left < 0.3 && !this.over && this.mode === 'play') {
      const h = this.held,
        d = this.queue.shift() || (h && this.time - h.since > 0.26 && h.d) || (this.goal >= 0 && this.wayTo(this.goal));
      if (d) this.go(d);
      else this.goal = -1;
    }
    const end = this.path.length - 1;
    if (this.clock < end) {
      const was = Math.floor(this.clock + 1e-6);
      this.clock = Math.min(end, this.clock + (dt / (this.demo ? PACE * 1.5 : PACE)) * Math.max(1, end - this.clock));
      for (let t = was + 1; t <= this.clock + 1e-6; t++) this.arrive(t);
    } else if (this.path.win) this.leave = Math.min(1, this.leave + dt / 0.8);
  }
  draw() {
    const n = this.nudge,
      push = n && Math.sin(Math.min(1, n.t) * Math.PI) * 0.13,
      dt = Math.min(this.since, 0.5);
    this.since = 0;
    this.stage.draw({
      paths: [...this.echoes, this.path],
      clock: this.clock,
      time: this.time,
      dt,
      rise: 7 * this.rise * this.rise,
      fade: this.rise * 0.6,
      zap: this.zapped && Math.max(0.35, (this.zapped *= 1 - Math.min(1, dt * 2))),
      leave: glide(this.leave),
      idle: this.idle,
      nudge: n && n.d !== 'W' && [GO[n.d][0] * push, GO[n.d][1] * push],
      warp: this.slide && this.slide.len > 0.3 ? Math.sin(this.slide.t * Math.PI) * 0.5 : 0,
      sway: this.mode === 'title' && !CALM ? Math.sin(this.time * 0.17) * 0.22 : 0,
    });
    $('score').style.setProperty('--t', this.clock / this.wide);
    const call = this.mode === 'play' && !this.demo && !this.slide && this.path.length > 1 && !this.over && this.idle > 3;
    $('loop').classList.toggle(
      'wake',
      call && !this.echoes.length && this.def.world === WORLD[0].id && this.L.plates.some(p => p.at === this.path.at(-1)),
    );
  }

  /* ---------------- the frame around it ---------------- */
  hud() {
    const { def, L, echoes, path, total } = this,
      walks = [...echoes, path],
      limit = LIMITS(def.par),
      stars = starsFor(def, Math.max(1, total)),
      spent = echoes.length >= L.echoes,
      stuck = !!path.hit && spent;
    $('name').textContent = `${def.i + 1}. ${def.name}`;
    $('steps').textContent = TXT.steps(total);
    $('stars').innerHTML = [1, 2, 3].map(k => star(k <= stars)).join('') + (stars > 1 ? `<span>${TXT.upTo(limit[3 - stars])}</span>` : '');
    $('left').innerHTML = [...Array(L.echoes)]
      .map((_, i) => `<i class="${i < echoes.length ? 'used' : ''}" style="--c:${css(ECHO[i])}"></i>`)
      .join('');
    $('loop').classList.toggle('spent', spent);
    $('undo').classList.toggle('wake', stuck && !this.demo);
    $('u-demo').setAttribute('href', this.demo ? '#i-stop' : '#i-demo');
    this.wide = Math.max(16, ...walks.map(p => p.length));
    $('score').style.setProperty('--n', this.wide);
    $('score').innerHTML = walks
      .map((p, j) => {
        const notes = p.slice(1).map((c, i) => (c === p[i] ? '<i class="rest"></i>' : `<i style="--y:${this.pitch(cellOf(L, c, i + 1))}"></i>`));
        return `<p style="--c:${css(p === path ? ME : ECHO[j])}">${notes.join('')}</p>`;
      })
      .join('');
  }
  sound(v) {
    Save.d.sound = v;
    Save.put();
    this.snd.toggle(v);
    $('u-sound').setAttribute('href', v ? '#i-sound' : '#i-mute');
    $('b-sound').setAttribute('aria-pressed', v);
  }
  /* The list of islands, one world at a time */
  map(
    w = Math.max(
      0,
      WORLD.findIndex(v => v.id === (this.mode === 'title' ? after(ISLES.find(d => d.id === Save.d.at) || ISLES.at(-1)) : this.def).world),
    ),
  ) {
    const world = WORLD[w],
      shut = missing(w),
      [name, about] = TXT.worlds[world.id] || [world.id, ''];
    $('map').hidden = false;
    $('worlds').innerHTML = WORLD.map(
      (v, i) =>
        `<button role="tab" data-w="${i}" aria-selected="${i === w}" class="${missing(i) ? 'shut' : ''}">${(TXT.worlds[v.id] || [v.id])[0]}</button>`,
    ).join('');
    $('wname').innerHTML =
      `<b>${name}</b>${shut ? TXT.shutWorld(shut, (TXT.worlds[WORLD[w - 1].id] || [''])[0]) : `${about} · ${TXT.solved(solved(world), world.isles.length)}`}`;
    $('isles').innerHTML = world.isles
      .map((d, i) => {
        const open = isOpen(d),
          n = starsFor(d, Save.d.done[d.id]);
        return `<button data-i="${i}" ${open ? '' : 'disabled'} class="${d === this.def && this.mode !== 'title' ? 'here' : ''}" title="${open ? d.name : ''}" aria-label="${open ? TXT.isle(i + 1, d.name, n) : TXT.isleShut(i + 1)}">${plan(d)}<span>${i + 1}${n ? '&nbsp;' + [1, 2, 3].map(k => star(k <= n)).join('') : ''}</span></button>`;
      })
      .join('');
    $('isles').scrollTop = 0;
    $('worlds').querySelector('[aria-selected=true]').scrollIntoView({ inline: 'center', block: 'nearest' });
    for (const b of $('worlds').children)
      b.onclick = () => {
        this.snd.click();
        this.map(+b.dataset.w);
      };
    for (const b of $('isles').children)
      b.onclick = () => {
        this.snd.click();
        this.shut();
        this.play(world.isles[+b.dataset.i]);
      };
    $('home').hidden = this.mode === 'title';
  }
  shut() {
    $('map').hidden = true;
    $('view').focus({ preventScroll: true });
  }

  /* ---------------- hands ---------------- */
  bind() {
    const on = (id, f) =>
      $(id).addEventListener('click', e => {
        this.snd.start();
        f();
        if (e.detail && $('map').hidden) $('view').focus({ preventScroll: true });
      });
    const click = f => () => {
      this.snd.click();
      f();
    };
    const last = () => ISLES.find(d => d.id === Save.d.at);
    on(
      'go',
      click(() => this.play(last() && !Save.d.done[Save.d.at] ? last() : after(last() || ISLES.at(-1)))),
    );
    on(
      'tomap',
      click(() => this.map()),
    );
    on('games', () => (location.href = '../games/index.html'));
    on('b-demo', () => this.ask());
    on('b-again', () => this.again());
    on('b-sound', () => this.sound(!Save.d.sound));
    on(
      'b-map',
      click(() => this.map()),
    );
    on('loop', () => this.loop());
    on('wait', () => this.press('W'));
    on('undo', () => this.undo());
    on(
      'next',
      click(() => this.play(after(this.def))),
    );
    on(
      'retry',
      click(() => this.play(this.def)),
    );
    on(
      'wonmap',
      click(() => this.map()),
    );
    on(
      'mapback',
      click(() => this.shut()),
    );
    on(
      'home',
      click(() => (this.shut(), this.title())),
    );

    document.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const c = e.code,
        button = e.target.closest?.('button');
      if (button && (c === 'Enter' || c === 'Space')) return; // the button answers by itself
      this.snd.start();
      if (c === 'Escape') {
        if (!$('map').hidden) this.shut();
        else if (this.mode !== 'title') this.map();
        return;
      }
      if (c === 'KeyM') return this.sound(!Save.d.sound);
      if (!$('map').hidden || this.mode === 'title') return;
      if (this.mode === 'won') return void (c === 'KeyR' && this.play(this.def));
      if (KEYS[c]) {
        e.preventDefault();
        if (e.repeat) return;
        const d = this.stage.toward(...KEYS[c]);
        this.press(d);
        this.held = { d, c, since: this.time };
      } else if (c === 'Space') {
        e.preventDefault();
        if (!e.repeat) this.press('W');
      } else if (c === 'KeyZ' || c === 'Backspace') this.undo();
      else if (e.repeat) return;
      else if (c === 'Enter' || c === 'KeyL') this.loop();
      else if (c === 'KeyR') this.again();
      else if (c === 'KeyH') this.ask();
    });
    document.addEventListener('keyup', e => {
      if (this.held && this.held.c === e.code) this.held = null;
    });

    /* a finger or a mouse: swipe to walk (and hold to go on), tap a place to go there, tap yourself to wait */
    const v = $('view');
    let from = null;
    v.addEventListener('pointerdown', e => {
      this.snd.start();
      from = { x: e.clientX, y: e.clientY, moved: false };
      v.setPointerCapture(e.pointerId);
    });
    v.addEventListener('pointermove', e => {
      if (!from || this.mode !== 'play') return;
      const dx = e.clientX - from.x,
        dy = e.clientY - from.y;
      if (Math.hypot(dx, dy) < 28) return;
      const d = this.stage.toward(dx, dy);
      if (!this.held || this.held.d !== d) {
        this.press(d);
        this.held = { d, since: this.time };
      }
      Object.assign(from, { x: e.clientX, y: e.clientY, moved: true });
    });
    const up = e => {
      if (from && !from.moved && e.type === 'pointerup' && this.mode === 'play') {
        const c = this.stage.cellAt(e.clientX, e.clientY),
          me = whereIs(this.L, this.path, this.path.length - 1);
        if (this.demo) this.demoOver();
        else if (c === me) this.press('W');
        else if (c >= 0) {
          this.queue = [];
          this.goal = c;
        }
      }
      from = this.held = null;
    };
    v.addEventListener('pointerup', up);
    v.addEventListener('pointercancel', up);
    addEventListener('blur', () => (this.held = null));
    addEventListener('resize', () => this.layout());
    document.addEventListener('visibilitychange', () => {
      this.held = null;
      this.last = 0;
      const C = this.snd.C;
      if (C) document.hidden ? C.suspend() : C.resume();
    });
  }
}

/* a small plan of an island, for the list */
function plan(def) {
  const rows = def.map.split('\n').map(r => r.split(' ')),
    box = (x, y, c) => `<path d="M${x} ${y}h1.02v1.02h-1.02z" fill="${c}"/>`,
    dot = (x, y, c, r) => `<circle cx="${x + 0.5}" cy="${y + 0.5}" r="${r}" fill="${c}"/>`;
  const cells = rows.flatMap((row, y) =>
    row.map((sign, x) => {
      const high = sign[0] === '+',
        s = high ? sign.slice(1) : sign,
        tint = TINT['rbyg'.indexOf((s[0] || '').toLowerCase())];
      if (s === '-') return '';
      if (s[0] === '~') return dot(x, y, '#8fa3dc', 0.2);
      const ground = box(
        x,
        y,
        s === '#' || s[0] === '*' || '/\\'.includes(s || '.') ? '#5f688f' : s === 'E' ? '#ffbe4d' : high ? '#ffffff' : '#c3cbea',
      );
      if (tint) return ground + (s[0] === s[0].toLowerCase() ? dot(x, y, css(tint), 0.32) : box(x, y, css(tint)));
      return ground + (s === 'S' ? dot(x, y, '#151b3f', 0.24) : s[0] === '*' ? dot(x, y, '#ff4466', 0.3) : '');
    }),
  );
  return `<svg class="plan" viewBox="0 0 ${rows[0].length} ${rows.length}" aria-hidden="true">${cells.join('')}</svg>`;
}

let game;
{
  Save.load();
  try {
    game = new Game();
  } catch (e) {
    console.error(e);
    $('fail').hidden = false;
    $('title').hidden = true;
  }
}
