/* ---------------------------------------------------------------
   Sound. All of it is made here, no recordings. Every season plays its own
   instrument over the same chords, and after a turn you hear all four at once,
   each one from the side where that season is standing.
   --------------------------------------------------------------- */
/* what is played for 32 beats, in half tones above D */
const CHORDS = [
  [0, 4, 7, 11, 14],
  [-3, 0, 4, 7, 12],
  [5, 9, 12, 16, 19],
  [7, 12, 14, 19, 21],
  [4, 7, 12, 14, 19],
  [5, 9, 12, 14, 21],
  [2, 5, 9, 12, 16],
  [7, 11, 14, 17, 21],
];
class Sound {
  constructor() {
    this.on = true;
    this.C = null;
    this.w = [0, 0, 0, 1];
  }
  start() {
    if (this.C) {
      if (this.C.state === 'suspended') this.C.resume();
      return;
    }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    let C;
    try {
      C = this.C = new A({ latencyHint: 'interactive' });
    } catch (e) {
      return;
    }
    const G = v => {
      const g = C.createGain();
      g.gain.value = v;
      return g;
    };
    this.master = G(this.on ? 0.9 : 0);
    const comp = C.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3.5;
    comp.release.value = 0.25;
    this.master.connect(comp);
    comp.connect(C.destination);
    this.music = G(0.62);
    this.fx = G(1);
    this.music.connect(this.master);
    this.fx.connect(this.master);
    this.rev = C.createConvolver();
    const n = (C.sampleRate * 3) | 0,
      ir = C.createBuffer(2, n, C.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n,
          k = 0.18 + 0.6 * (1 - t);
        lp += (Math.random() * 2 - 1 - lp) * k;
        d[i] = lp * Math.pow(1 - t, 2.6) * (i < 400 ? i / 400 : 1);
      }
    }
    this.rev.buffer = ir;
    const rg = G(0.55);
    this.rev.connect(rg);
    rg.connect(this.master);
    this.part = [];
    for (let i = 0; i < 4; i++) {
      const g = G(0),
        p = C.createStereoPanner ? C.createStereoPanner() : G(1),
        s = G([0.75, 0.45, 0.3, 0.6][i]);
      g.connect(p);
      p.connect(this.music);
      p.connect(s);
      s.connect(this.rev);
      this.part.push({ g, p });
    }
    this.padG = G(0.5);
    this.padF = C.createBiquadFilter();
    this.padF.type = 'lowpass';
    this.padF.frequency.value = 620;
    this.padF.Q.value = 0.5;
    this.padG.connect(this.padF);
    this.padF.connect(this.music);
    const ps = G(0.5);
    this.padF.connect(ps);
    ps.connect(this.rev);
    const nz = C.createBuffer(1, C.sampleRate * 2, C.sampleRate),
      nd = nz.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.noise = nz;
    this.inst = [this.make(523.25, 2.6, 'bell'), this.make(261.63, 2.4, 'pluck'), this.make(392, 1.1, 'kalimba'), this.make(261.63, 3.0, 'felt')];
    this.root = [523.25, 261.63, 392, 261.63];
    this.beds();
    this.step = 0;
    this.next = C.currentTime + 0.15;
    this.mix(this.w, [0, 0, 0, 0], 0, true);
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 50);
  }
  /* one sample per instrument, pitched on playback */
  make(f, len, kind) {
    const C = this.C,
      sr = C.sampleRate,
      n = (sr * len) | 0,
      b = C.createBuffer(1, n, sr),
      d = b.getChannelData(0),
      P = (2 * Math.PI) / sr;
    if (kind === 'pluck') {
      const N = Math.round(sr / f),
        r = new Float32Array(N);
      let lp = 0;
      for (let i = 0; i < N; i++) {
        lp += (Math.random() * 2 - 1 - lp) * 0.55;
        r[i] = lp;
      }
      let j = 0;
      for (let i = 0; i < n; i++) {
        const k = (j + 1) % N,
          v = r[j];
        r[j] = (r[j] * 0.52 + r[k] * 0.48) * 0.9965;
        d[i] = v * 1.4;
        j = k;
      }
    } else {
      const T = {
        bell: [
          [1, 1, 1.9],
          [2.01, 0.35, 1.1],
          [3.0, 0.3, 0.7],
          [5.41, 0.22, 0.28],
          [8.9, 0.08, 0.1],
        ],
        kalimba: [
          [1, 1, 0.55],
          [2.0, 0.1, 0.3],
          [5.45, 0.3, 0.07],
          [8.2, 0.12, 0.03],
        ],
        felt: [
          [1, 1, 1.5],
          [2, 0.42, 1.1],
          [3, 0.2, 0.8],
          [4, 0.1, 0.5],
          [5, 0.05, 0.4],
          [6.02, 0.03, 0.3],
        ],
      }[kind];
      for (const [m, a, t] of T) {
        const w = P * f * m;
        for (let i = 0; i < n; i++) d[i] += Math.sin(w * i) * a * Math.exp(-i / sr / t);
      }
      if (kind !== 'bell') for (let i = 0; i < sr * 0.02; i++) d[i] += (Math.random() * 2 - 1) * 0.16 * Math.exp(-i / sr / 0.004);
    }
    let m = 0;
    for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i]));
    const at = kind === 'felt' ? 0.006 : 0.0015;
    for (let i = 0; i < n; i++) d[i] = (d[i] / m) * Math.min(1, i / sr / at) * Math.min(1, (n - i) / sr / 0.08);
    return b;
  }
  play(i, f, t, v, dest) {
    const C = this.C,
      s = C.createBufferSource(),
      g = C.createGain();
    s.buffer = this.inst[i];
    s.playbackRate.value = f / this.root[i];
    g.gain.value = v;
    s.connect(g);
    g.connect(dest || this.part[i].g);
    s.start(t);
    s.onended = () => {
      s.disconnect();
      g.disconnect();
    };
  }
  tick() {
    const C = this.C;
    if (!C || C.state !== 'running' || document.hidden) {
      if (C) this.next = Math.max(this.next, C.currentTime + 0.1);
      return;
    }
    while (this.next < C.currentTime + 0.22) {
      this.beat(this.step, this.next);
      this.step++;
      this.next += 0.198;
    }
  }
  beat(k, t) {
    const bar = (k >> 5) % 8,
      ch = CHORDS[bar],
      s = k & 15,
      hz = n => 146.83 * Math.pow(2, n / 12),
      r = Math.random;
    if ((k & 31) === 0)
      this.pad(
        ch.map(n => hz(n)),
        t,
        32 * 0.198,
      );
    if ((k & 31) === 0 || (k & 31) === 20) this.bass(hz(ch[0] - (k & 31 ? 5 : 12)), t);
    const on = i => this.w[i] > 0.02;
    if (on(0) && r() < [0.95, 0, 0.1, 0.45, 0, 0.1, 0.7, 0, 0.55, 0, 0.15, 0.4, 0, 0.55, 0, 0.1][s])
      this.play(0, hz(ch[(r() * 5) | 0] + (r() < 0.55 ? 24 : 12)), t, 0.16 + 0.14 * r());
    if (on(1) && (s % 2 === 0 ? r() < 0.88 : r() < 0.14)) {
      const i = (s >> 1) % 8,
        a = [0, 1, 2, 3, 4, 3, 2, 1][i];
      this.play(1, hz(ch[a] + (r() < 0.12 ? 24 : 12)), t + r() * 0.012, 0.2 + 0.1 * (s === 0) + 0.06 * r());
    }
    if (on(2) && r() < [0.95, 0, 0.6, 0, 0.1, 0.8, 0, 0.5, 0.9, 0, 0.1, 0.7, 0, 0.6, 0.25, 0][s])
      this.play(2, hz(ch[(s * 3 + bar) % 5] + 12), t, 0.26 + 0.12 * r());
    if (on(3) && r() < [0.95, 0, 0, 0.12, 0.25, 0, 0.55, 0, 0.75, 0, 0, 0.2, 0.35, 0, 0.3, 0][s]) {
      this.play(3, hz(ch[[4, 2, 3, 1][(s >> 2) & 3]] + (r() < 0.2 ? 12 : 0)), t, 0.26 + 0.12 * r());
      if (s === 0) this.play(3, hz(ch[0] - 12 + 12 * (ch[0] < 0)), t, 0.24);
    }
    if (on(1) && r() < 0.012) this.bird(t);
  }
  pad(fs, t, len) {
    const C = this.C;
    fs.slice(0, 4).forEach((f, i) => {
      for (const d of [-5, 6]) {
        const o = C.createOscillator(),
          g = C.createGain();
        o.type = i ? 'triangle' : 'sawtooth';
        o.frequency.value = f;
        o.detune.value = d;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(i ? 0.075 : 0.035, t + 2.2);
        g.gain.setValueAtTime(i ? 0.075 : 0.035, t + len - 0.6);
        g.gain.linearRampToValueAtTime(0, t + len + 2.2);
        o.connect(g);
        g.connect(this.padG);
        o.start(t);
        o.stop(t + len + 2.4);
      }
    });
  }
  bass(f, t) {
    const C = this.C,
      o = C.createOscillator(),
      g = C.createGain();
    while (f > 110) f /= 2;
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.2, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 3);
    o.connect(g);
    g.connect(this.music);
    o.start(t);
    o.stop(t + 3.1);
  }
  bird(t) {
    const C = this.C,
      n = 2 + ((Math.random() * 3) | 0),
      b = 2300 + Math.random() * 1300;
    for (let i = 0; i < n; i++) {
      const o = C.createOscillator(),
        g = C.createGain(),
        a = t + i * 0.13;
      o.frequency.setValueAtTime(b, a);
      o.frequency.exponentialRampToValueAtTime(b * (1.15 + Math.random() * 0.3), a + 0.07);
      g.gain.setValueAtTime(0, a);
      g.gain.linearRampToValueAtTime(0.028, a + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0005, a + 0.1);
      o.connect(g);
      g.connect(this.part[1].g);
      o.start(a);
      o.stop(a + 0.12);
    }
  }
  beds() {
    const C = this.C,
      N = (type, f, q, v, dst, lf, ld) => {
        const s = C.createBufferSource(),
          b = C.createBiquadFilter(),
          g = C.createGain();
        s.buffer = this.noise;
        s.loop = true;
        b.type = type;
        b.frequency.value = f;
        b.Q.value = q;
        g.gain.value = v;
        const l = C.createOscillator(),
          lg = C.createGain();
        l.frequency.value = lf;
        lg.gain.value = ld;
        l.connect(lg);
        lg.connect(g.gain);
        l.start();
        s.connect(b);
        b.connect(g);
        g.connect(dst);
        s.start();
      };
    N('bandpass', 420, 0.9, 0.045, this.part[0].g, 0.13, 0.03);
    N('highpass', 5200, 0.4, 0.004, this.part[1].g, 0.21, 0.002);
    N('bandpass', 5600, 9, 0.02, this.part[2].g, 13, 0.016);
    N('bandpass', 1500, 0.5, 0.02, this.part[3].g, 0.17, 0.017);
  }
  /* w: how present each season is, p: from which side, h: how deep in the fourth dimension we are */
  mix(w, p, h, now) {
    this.w = w;
    if (!this.C) return;
    const t = this.C.currentTime,
      k = now ? 0.01 : 0.12;
    for (let i = 0; i < 4; i++) {
      this.part[i].g.gain.setTargetAtTime(w[i], t, k);
      const pn = this.part[i].p.pan;
      if (pn) pn.setTargetAtTime(p[i], t, k);
    }
    this.padF.frequency.setTargetAtTime(560 + h * 1100, t, 0.25);
  }
  toggle(v) {
    this.on = v;
    if (this.C) this.master.gain.setTargetAtTime(v ? 0.9 : 0, this.C.currentTime, 0.05);
  }

  /* ---- effects ---- */
  hiss(t, len, type, f0, f1, q, v, dst) {
    const C = this.C,
      s = C.createBufferSource(),
      b = C.createBiquadFilter(),
      g = C.createGain();
    s.buffer = this.noise;
    b.type = type;
    b.Q.value = q;
    b.frequency.setValueAtTime(f0, t);
    b.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + Math.min(0.012, len * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0004, t + len);
    s.connect(b);
    b.connect(g);
    g.connect(dst || this.fx);
    s.start(t, Math.random());
    s.stop(t + len + 0.02);
  }
  blip(t, f0, f1, len, v, type, dst) {
    const C = this.C,
      o = C.createOscillator(),
      g = C.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0004, t + len);
    o.connect(g);
    g.connect(dst || this.fx);
    o.start(t);
    o.stop(t + len + 0.02);
  }
  get t() {
    return this.C ? this.C.currentTime : 0;
  }
  ok() {
    return this.C && this.C.state === 'running';
  }
  foot(season, kind) {
    if (!this.ok()) return;
    const t = this.t,
      r = 0.9 + Math.random() * 0.25;
    if (kind === 'wood') {
      this.blip(t, 210 * r, 120, 0.08, 0.42, 'triangle');
      this.hiss(t, 0.05, 'bandpass', 1200, 700, 1.4, 0.45);
      return;
    }
    if (kind === 'ice') {
      this.blip(t, 1500 * r, 1100, 0.05, 0.08);
      this.hiss(t, 0.07, 'highpass', 5000, 3000, 0.7, 0.22);
      return;
    }
    if (season === 0) this.hiss(t, 0.12, 'bandpass', 2600 * r, 900, 0.9, 0.8);
    else if (season === 1) this.hiss(t, 0.08, 'bandpass', 1500 * r, 600, 0.8, 0.62);
    else if (season === 2) this.hiss(t, 0.09, 'highpass', 2600 * r, 1500, 0.7, 0.26);
    else {
      this.hiss(t, 0.1, 'bandpass', 3600 * r, 1400, 0.7, 0.5);
      this.hiss(t + 0.025, 0.06, 'bandpass', 5200 * r, 2600, 1.2, 0.32);
    }
    this.blip(t, 130 * r, 60, 0.07, 0.34);
  }
  bump() {
    if (!this.ok()) return;
    this.blip(this.t, 170, 75, 0.13, 0.62, 'triangle');
    this.hiss(this.t, 0.06, 'lowpass', 900, 300, 1, 0.55);
  }
  push() {
    if (!this.ok()) return;
    const t = this.t;
    this.hiss(t, 0.22, 'bandpass', 420, 300, 1.6, 1.0);
    this.hiss(t + 0.02, 0.17, 'bandpass', 1100, 700, 2.4, 0.42);
    this.blip(t + 0.18, 180, 80, 0.11, 0.46, 'triangle');
  }
  thud() {
    if (!this.ok()) return;
    this.blip(this.t, 140, 48, 0.24, 0.85);
    this.hiss(this.t, 0.12, 'lowpass', 1100, 200, 0.7, 0.8);
  }
  splash() {
    if (!this.ok()) return;
    const t = this.t;
    this.hiss(t, 0.5, 'bandpass', 1800, 420, 0.7, 0.85);
    this.hiss(t + 0.06, 0.7, 'highpass', 3000, 1600, 0.5, 0.26);
    for (let i = 0; i < 5; i++) this.blip(t + 0.12 + i * 0.07, 500 + Math.random() * 700, 1100 + Math.random() * 600, 0.07, 0.06);
  }
  turn(up) {
    if (!this.ok()) return;
    const t = this.t;
    this.hiss(t, 1.0, 'bandpass', up ? 260 : 2400, up ? 3200 : 240, 1.6, 0.22);
    this.hiss(t, 0.9, 'bandpass', up ? 700 : 5200, up ? 6200 : 600, 4, 0.08);
    const n = [0, 4, 7, 11, 14, 19];
    (up ? n : n.slice().reverse()).forEach((k, i) => this.play(0, 293.66 * Math.pow(2, k / 12), t + 0.05 + i * 0.085, 0.12, this.fx));
    this.blip(t, up ? 55 : 110, up ? 110 : 55, 0.9, 0.28);
  }
  plate(on) {
    if (!this.ok()) return;
    const t = this.t;
    this.blip(t, on ? 420 : 560, on ? 560 : 400, 0.12, 0.2, 'triangle');
    this.play(0, on ? 587.33 : 440, t + 0.02, 0.18, this.fx);
    if (on) this.play(0, 880, t + 0.1, 0.14, this.fx);
  }
  gate(open) {
    if (!this.ok()) return;
    const t = this.t;
    this.hiss(t, 0.55, 'lowpass', open ? 260 : 420, open ? 520 : 180, 3, 0.55);
    this.blip(t + 0.45, 90, 45, 0.2, 0.4);
  }
  yarn() {
    if (!this.ok()) return;
    const t = this.t;
    [0, 4, 7, 12, 16, 19, 24].forEach((k, i) => this.play(1, 293.66 * Math.pow(2, k / 12), t + i * 0.055, 0.3, this.fx));
    this.play(0, 1174.66, t + 0.42, 0.2, this.fx);
  }
  click() {
    if (this.ok()) this.play(2, 587.33, this.t, 0.34, this.fx);
  }
  back() {
    if (this.ok()) {
      this.play(2, 440, this.t, 0.18, this.fx);
      this.hiss(this.t, 0.08, 'bandpass', 900, 1800, 2, 0.06);
    }
  }
  win() {
    if (!this.ok()) return;
    const t = this.t;
    [
      [0, 0],
      [7, 0.12],
      [12, 0.24],
      [16, 0.36],
      [19, 0.52],
      [24, 0.7],
    ].forEach(([k, d]) => {
      this.play(1, 293.66 * Math.pow(2, k / 12), t + d, 0.3, this.fx);
      this.play(0, 293.66 * Math.pow(2, (k + 12) / 12), t + d, 0.14, this.fx);
    });
  }
  voice(f, len, v, am) {
    if (!this.ok()) return;
    const C = this.C,
      t = this.t,
      o = C.createOscillator(),
      g = C.createGain(),
      out = C.createGain();
    o.type = 'sawtooth';
    f.forEach(([d, h], i) => (i ? o.frequency.exponentialRampToValueAtTime(h, t + d * len) : o.frequency.setValueAtTime(h, t)));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + len * 0.18);
    g.gain.setValueAtTime(v, t + len * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    if (am) {
      const l = C.createOscillator(),
        lg = C.createGain();
      l.frequency.value = am;
      lg.gain.value = v * 0.7;
      l.connect(lg);
      lg.connect(g.gain);
      l.start(t);
      l.stop(t + len);
    }
    for (const [a, b, c, q, k] of [
      [700, 1150, 620, 5, 1],
      [1500, 2300, 1250, 7, 0.7],
      [3100, 3600, 2900, 8, 0.25],
    ]) {
      const b1 = C.createBiquadFilter(),
        k1 = C.createGain();
      b1.type = 'bandpass';
      b1.Q.value = q;
      b1.frequency.setValueAtTime(a, t);
      b1.frequency.linearRampToValueAtTime(b, t + len * 0.4);
      b1.frequency.linearRampToValueAtTime(c, t + len);
      k1.gain.value = k;
      g.connect(b1);
      b1.connect(k1);
      k1.connect(out);
    }
    out.connect(this.fx);
    const s = C.createGain();
    s.gain.value = 0.35;
    out.connect(s);
    s.connect(this.rev);
    o.connect(g);
    o.start(t);
    o.stop(t + len + 0.02);
  }
  meow() {
    const k = 0.95 + Math.random() * 0.12;
    this.voice(
      [
        [0, 480 * k],
        [0.35, 760 * k],
        [0.7, 640 * k],
        [1, 430 * k],
      ],
      0.55,
      1.0,
    );
  }
  mrrp() {
    const k = 0.95 + Math.random() * 0.1;
    this.voice(
      [
        [0, 360 * k],
        [1, 690 * k],
      ],
      0.24,
      0.62,
      27,
    );
  }
  purr(len) {
    if (!this.ok()) return;
    const C = this.C,
      t = this.t,
      s = C.createBufferSource(),
      b = C.createBiquadFilter(),
      g = C.createGain(),
      a = C.createGain(),
      l = C.createOscillator(),
      lg = C.createGain();
    s.buffer = this.noise;
    s.loop = true;
    b.type = 'lowpass';
    b.frequency.value = 260;
    a.gain.value = 0.5;
    l.type = 'triangle';
    l.frequency.value = 24;
    lg.gain.value = 0.5;
    l.connect(lg);
    lg.connect(a.gain);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1.5, t + 0.3);
    g.gain.setValueAtTime(1.5, t + len - 0.4);
    g.gain.linearRampToValueAtTime(0, t + len);
    s.connect(b);
    b.connect(a);
    a.connect(g);
    g.connect(this.fx);
    s.start(t);
    s.stop(t + len);
    l.start(t);
    l.stop(t + len);
  }
}
