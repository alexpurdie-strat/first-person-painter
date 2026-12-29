// What the town sounds like. Everything is made here from sine waves and noise: no recordings, so nothing to download or license.
//   music    slow felt piano over a warm pad in E major, written as it plays, so it never comes round again. On a bare page it is a few single notes; it fills out as the page fills with color
//   place    wind, leaves, sea, streams and fountains by how near they are; birds call from where they really sit
//   you      footsteps by what is underfoot, landing, the brush by how fast it moves, paper
// The same code plays live and renders to a file (tools/sound-check.mjs), which is how it is measured.
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, hz = (m) => 440 * 2 ** ((m - 69) / 12), rest = () => new Promise((r) => setTimeout(r)), TAU = Math.PI * 2;
export const MODES = ['all', 'no music', 'off'];

// How loud each part is. These are the numbers to turn.
export const LEVEL = { all: 1, music: 0.235, piano: 1.15, pad: 0.017, wind: 0.05, leaves: 0.016, sea: 0.17, stream: 0.12, birds: 0.05, steps: 0.3, brush: 0.12, paper: 0.2 };

// ---------- music: chords of E major, and which lead to which ----------
const CHORDS = { A: { low: 45, up: [57, 61, 64, 68, 71], to: { G: 3, F: 2, B: 2, C: 1 } }, G: { low: 44, up: [59, 64, 68, 71], to: { A: 4, F: 2, C: 2 } }, F: { low: 42, up: [57, 61, 64, 68], to: { B: 3, A: 3, C: 1 } }, B: { low: 47, up: [59, 64, 66, 69], to: { A: 3, E: 3, C: 2 } }, C: { low: 49, up: [56, 59, 64, 68], to: { A: 4, B: 2, F: 1 } }, E: { low: 40, up: [56, 59, 64, 66], to: { A: 4, C: 2, F: 2 } } };
const LEAN = { coast: { A: 1.6, E: 1.3 }, wood: { C: 2, F: 1.5 }, gorge: { B: 1.6, C: 1.5 }, river: { G: 1.6, A: 1.3 } }; // each land leans toward its own chords
const TUNE = [64, 66, 68, 71, 73, 76, 78, 80, 83], BEAT = 60 / 46, HAND = [[[0, 0], [1, 1], [2, 2]], [[0, 0], [1.5, 2], [2.5, 1]], [[0, 0], [0.5, 1], [1, 2], [3, 1]], [[0, 0], [2, 1]]];

export class Sound {
  constructor({ ctx = null, dice = Math.random } = {}) { this.ctx = ctx; this.r = dice; this.on = false; this.mode = 'all'; this.clock = 0; this.color = 0; this.gust = 0; this.sayAt = 3; this.strokes = { v: 0, r: 0, x: 0, at: -9 }; this.foot = 0; this.near = null; }
  R(a, b) { return a + (b - a) * this.r(); } pick(l) { return l[Math.floor(this.r() * l.length)]; }

  // ---------- making the instruments (runs once, off to the side, before anything is heard) ----------
  async bake() { return (this.baking ??= this.bake_()); }
  async bake_() {
    const rate = this.ctx?.sampleRate ?? 44100, Off = globalThis.OfflineAudioContext, B = {};
    // a piano with felt between hammer and string: few overtones, a soft start, and the thud of the felt
    B.piano = await Promise.all([33, 39, 45, 51, 57, 63, 69, 75, 81, 87].map(async (m) => { const f0 = hz(m), len = mix(7, 3.2, clamp((m - 33) / 54)), c = new Off(1, Math.ceil(len * 32000), 32000), out = c.createGain(); out.connect(c.destination); for (let k = 1; k <= 12; k++) { const f = k * f0 * Math.sqrt(1 + 0.00035 * k * k); if (f > 6500) break; const a = (0.5 * k ** -1.35) / (1 + (f / 1150) ** 2), T = (len * 0.72) / (1 + 0.32 * (k - 1)); for (const d of k < 5 ? [-0.7, 0.6] : [0]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.detune.value = d; g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(a * (k < 5 ? 0.5 : 1), 0.009 + 0.004 / k); g.gain.setTargetAtTime(a * (k < 5 ? 0.5 : 1) * 0.42, 0.02, T * 0.1); g.gain.setTargetAtTime(0, 0.35, T * 0.3); o.connect(g).connect(out); o.start(); } } out.gain.setValueAtTime(1, 0); out.gain.setValueAtTime(1, len - 0.4); out.gain.linearRampToValueAtTime(0, len - 0.01);
      const n = c.createBuffer(1, 3200, 32000), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (this.r() * 2 - 1) * Math.exp(-i / 520); const s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = n; l.frequency.value = 260; g.gain.value = 0.09; s.connect(l).connect(g).connect(c.destination); s.start(); return { m, b: await c.startRendering() }; }));
    // everything made of noise is worked out by a helper beside the game, so painting never stutters
    const raw = await new Promise((ok, no) => { const w = new Worker(new URL('./noises.js', import.meta.url), { type: 'module' }); w.onmessage = (e) => { ok(e.data); w.terminate(); }; w.onerror = (e) => { no(new Error(e.message || 'no helper')); w.terminate(); }; w.postMessage(rate); }), buf = (l) => { const b = new AudioBuffer({ length: l[0].length, numberOfChannels: l.length, sampleRate: rate }); l.forEach((d, c) => b.copyToChannel(d, c)); return b; };
    for (const k of ['room', 'pink', 'stream', 'bristle']) { B[k] = buf(raw[k]); await rest(); } B.paper = raw.paper.map(buf); B.steps = Object.fromEntries(Object.entries(raw.steps).map(([k, l]) => [k, l.map(buf)]));
    this.B = B; return this;
  }

  // ---------- starting ----------
  begin() { // everything that runs all the time is wired up once
    const c = this.ctx, B = this.B, G = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, F = (type, f, q = 0.5) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }, L = LEVEL, bed = (buf, nodes, to, rate = 1) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.loopEnd = buf.duration - 0.4; s.playbackRate.value = rate; let n = s; for (const x of nodes) n = n.connect(x); n.connect(to); s.start(0, this.R(0, buf.duration - 1)); return nodes; };
    const limit = c.createDynamicsCompressor(); limit.threshold.value = -9; limit.knee.value = 8; limit.ratio.value = 8; limit.attack.value = 0.004; limit.release.value = 0.25; this.main = G(0); this.main.connect(limit).connect(c.destination); const room = c.createConvolver(); room.buffer = B.room; room.connect(G(0.9, this.main)); this.room = room;
    this.score = F('lowpass', 1200, 0.3); this.scoreOn = G(1, this.main); this.score.connect(this.scoreOn); this.scoreRoom = G(0.5, room); this.scoreOn.connect(this.scoreRoom); this.pads = G(0, this.score); this.keys = G(L.music, this.score); this.place = G(1.4, this.main); this.you = G(1, this.main); this.youRoom = G(0.12, room); this.you.connect(this.youRoom);
    this.wind = bed(B.pink, [F('bandpass', 420, 0.5), G(0)], this.place); this.leaves = bed(B.pink, [F('highpass', 2300), F('lowpass', 6800), G(0)], this.place, 1.21); this.waves = [0.93, 1.07].map((r, i) => ({ n: bed(B.pink, [F('lowpass', 500, 0.3), G(0), c.createStereoPanner()], this.place, r), t: i * 3.1, T: 7.5 + i * 2.2 })); this.brook = bed(B.stream, [F('lowpass', 3400, 0.3), G(0), c.createStereoPanner()], this.place); this.bristle = bed(B.bristle, [F('bandpass', 1500, 0.55), F('lowpass', 5200, 0.3), G(0), c.createStereoPanner()], this.you);
    this.on = true; this.bar = { at: c.currentTime + 1.2, n: 0, chord: 'A', left: 0, tune: null }; this.setMode(this.mode, 1.5);
  }
  // Browsers only let a page make sound after a click or a key. Returns true once it can be heard.
  async wake() { if (this.mode === 'off' && !this.on) return false; this.ctx ??= new AudioContext({ latencyHint: 'interactive', sampleRate: 44100 }); if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); await this.bake(); if (this.ctx.state !== 'running') return false; if (!this.on) this.begin(); return true; }
  setMode(m, over = 0.4) { this.mode = m; if (!this.on) return; const t = this.ctx.currentTime; this.main.gain.setTargetAtTime(m === 'off' ? 0 : LEVEL.all, t, over / 3); this.scoreOn.gain.setTargetAtTime(m === 'all' ? 1 : 0, t, over / 3); }
  hush(hidden) { if (!this.on) return; hidden ? this.ctx.suspend() : this.ctx.resume(); } // silent while the tab is out of sight

  // ---------- music ----------
  key(m, t, v, pan = 0, to = this.keys) { // one piano note; softer ones are also darker
    const c = this.ctx, B = this.B.piano, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), p = c.createStereoPanner(), n = B.reduce((a, b) => (Math.abs(b.m - m) < Math.abs(a.m - m) ? b : a)); s.buffer = n.b; s.playbackRate.value = 2 ** ((m - n.m) / 12); f.type = 'lowpass'; f.Q.value = 0.3; f.frequency.value = 500 + 2600 * v * v + hz(m); g.gain.value = LEVEL.piano * v; p.pan.value = clamp(pan + (m - 62) / 90, -0.6, 0.6); s.connect(f).connect(g).connect(p).connect(to); s.start(Math.max(t, c.currentTime)); }
  pad(notes, t, len, v = 1) { const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(320, t); f.frequency.linearRampToValueAtTime(760, t + len * 0.5); f.frequency.linearRampToValueAtTime(340, t + len + 2.5); f.Q.value = 0.2; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(LEVEL.pad * v * v, t + 2.4); g.gain.setValueAtTime(LEVEL.pad * v * v, t + len); g.gain.linearRampToValueAtTime(0, t + len + 3); f.connect(g).connect(this.pads); for (const [i, m] of notes.entries()) for (const d of [-5, 5]) { const o = c.createOscillator(), p = c.createStereoPanner(); o.type = i ? 'sawtooth' : 'triangle'; o.frequency.value = hz(m); o.detune.value = d + this.R(-1, 1); p.pan.value = d / 9; o.connect(p).connect(f); o.start(t); o.stop(t + len + 3.1); } }
  compose(land) { // writes the next bar
    const b = this.bar, k = this.color, C = CHORDS[b.chord], t = b.at, T = BEAT * 4, late = () => this.R(-0.012, 0.022), full = clamp((k - 0.12) / 0.6);
    if (b.left <= 0) { b.quiet = b.n > 0 && !b.quiet && this.r() < 0.7; b.left = b.quiet ? 2 : this.pick([6, 8, 8]); const steps = this.pick([[0, 1.5, 2], [0, 2, 3], [0.5, 1.5, 3], [0, 1, 2.5]]); let at = this.pick([2, 3, 4]); b.tune = steps.map((s) => ({ s, at: (at = clamp(at + this.pick([-2, -1, 1, 1, 2]), 0, TUNE.length - 1)) })); b.phase = 0; b.top = b.quiet ? 0.5 : this.R(0.85, 1.25); b.bars = b.left; } // a small tune, answered and varied for a while, then a breath
    const rise = Math.sin(Math.PI * clamp((b.phase + 0.7) / (b.bars + 0.4))), S = (b.swell = (b.swell ?? 0.5) + ((b.quiet ? 0.6 : mix(0.7, b.top, rise)) - (b.swell ?? 0.5)) * 0.6); // every phrase swells and sinks back
    if (full > 0.05) this.pad([C.low, ...C.up.slice(0, 3)], t, T, S);
    const hand = b.quiet ? HAND[3] : this.pick(HAND); for (const [i, [s, n]] of hand.entries()) if (this.r() < 0.25 + full || (i === 0 && this.r() < 0.6)) this.key(n === 0 ? C.low : C.up[n - 1], t + s * BEAT + late(), (n === 0 ? 0.56 : 0.38 + this.r() * 0.08) * S);
    if (!b.quiet) { const p = b.phase % 4, turn = p === 1 ? 1 : p === 2 ? -1 : 0; if (p !== 3 || this.r() < 0.5) for (const [i, q] of b.tune.entries()) { if (this.r() > 0.35 + 0.6 * full) continue; let m = TUNE[clamp(q.at + turn, 0, TUNE.length - 1)]; if (i === 0 || i === b.tune.length - 1) { const all = [...C.up, ...C.up.map((v) => v + 12)]; m = all.reduce((a, v) => (Math.abs(v - m) < Math.abs(a - m) ? v : a)); } this.key(m, t + q.s * BEAT + late(), (0.46 + this.r() * 0.2) * S * mix(0.8, 1, full)); if (full > 0.8 && i === 0 && this.r() < 0.22) this.key(m - 12, t + q.s * BEAT + 0.03, 0.28 * S); } }
    b.phase++; b.left--; b.n++; b.at += T; const L = LEAN[land] ?? {}, opts = Object.entries(C.to).map(([c, w]) => [c, w * (L[c] ?? 1)]); let u = this.r() * opts.reduce((a, o) => a + o[1], 0); b.was = b.chord; b.chord = opts.find((o) => (u -= o[1]) <= 0)?.[0] ?? 'A';
  }
  run(list, gap, v) { if (!this.on || this.mode !== 'all') return; const t = this.ctx.currentTime + 0.03; list.forEach((m, i) => this.key(m, t + i * gap * this.R(0.92, 1.1), v * (0.8 + (0.35 * i) / list.length), (i / list.length - 0.5) * 0.5)); }
  get notes() { return CHORDS[this.bar.was ?? this.bar.chord].up; }

  // ---------- one-off sounds ----------
  play(buf, v, { rate = 1, pan = 0, low = 0, to = this.you, at = 0 } = {}) { if (!this.on) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = v; p.pan.value = pan; let n = s; if (low) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; n = n.connect(f); } n.connect(g).connect(p).connect(to); s.start(c.currentTime + at); }
  step(ground, hard = 1) { if (!this.on) return; const l = this.B.steps[ground] ?? this.B.steps.stone; this.last = (this.last ?? 0) + 1 + Math.floor(this.r() * 3); this.foot ^= 1; this.play(l[this.last % l.length], LEVEL.steps * { stone: 0.62, grass: 0.8, sand: 0.8, wood: 0.5 }[ground] * hard * this.R(0.82, 1.08), { rate: this.R(0.93, 1.07), pan: this.foot ? 0.1 : -0.1 }); }
  page(big = true) { if (this.on) this.play(this.B.paper[big ? 0 : 1], LEVEL.paper * (big ? 1 : 0.6), { rate: this.R(0.92, 1.08), low: 5200 }); }
  stroke(speed, radius, x) { Object.assign(this.strokes, { v: speed, r: radius, x, at: this.clock }); }
  wash() { if (!this.on) return; const n = this.notes, c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); this.run([n[0], n[1], n[2], n[3], n[0] + 12, n[1] + 12, n[2] + 12], 0.13, 0.5); s.buffer = this.B.pink; f.type = 'lowpass'; f.frequency.setValueAtTime(250, t); f.frequency.exponentialRampToValueAtTime(2400, t + 1.1); f.frequency.exponentialRampToValueAtTime(300, t + 2.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1, t + 0.9); g.gain.linearRampToValueAtTime(0, t + 2.6); s.connect(f).connect(g).connect(this.you); s.start(t, 1, 2.8); } // the last wash runs over the page
  bloom() { if (this.on) this.run([this.notes[1] + 12, this.notes[2] + 12, this.notes[0] + 24], 0.24, 0.34); } // color finds its way back into an opening
  cloth(v = 1) { if (this.on) this.play(this.B.steps.grass[Math.floor(this.r() * 5)], LEVEL.steps * 0.5 * v, { rate: 0.7, low: 1800 }); } // sitting down, getting up

  // ---------- birds, from where they sit ----------
  call(kind, pan, far) {
    const c = this.ctx, t0 = c.currentTime + 0.05, v = LEVEL.birds / (1 + far / 11), out = c.createGain(), p = c.createStereoPanner(), f = c.createBiquadFilter(), wet = c.createGain(); f.type = 'lowpass'; f.frequency.value = 9000 / (1 + far / 22); p.pan.value = pan; wet.gain.value = 0.35 + far / 60; out.connect(f).connect(p).connect(this.place); p.connect(wet).connect(this.room); const R = (a, b) => this.R(a, b);
    const note = (t, len, fs, a, type = 'sine', wob = 0) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(fs[0], t); fs.slice(1).forEach((q, i) => o.frequency.exponentialRampToValueAtTime(q, t + (len * (i + 1)) / (fs.length - 1))); if (wob) { const l = c.createOscillator(), d = c.createGain(); l.frequency.value = wob; d.gain.value = fs[0] * 0.035; l.connect(d).connect(o.frequency); l.start(t); l.stop(t + len + 0.05); } g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * v, t + Math.min(0.03, len * 0.3)); g.gain.setValueAtTime(a * v, t + len * 0.55); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.05); }; let t = t0;
    if (kind === 'dove') for (const [l, q, a] of [[0.28, 1, 0.8], [0.62, 1.12, 1.3], [0.34, 0.98, 0.9], [0.3, 0.95, 0.6]]) { const h = 440 * q; note(t, l, [h * 0.95, h * 1.03, h * 0.96], a * 0.6); note(t, l, [h * 1.9, h * 2.06, h * 1.92], a * 0.05); t += l + 0.09; }
    else if (kind === 'blackbird') { for (let i = Math.floor(R(4, 7)); i > 0; i--) { const h = 1500 * 2 ** (this.pick([0, 2, 4, 7, 9, 12]) / 12), l = R(0.12, 0.3); note(t, l, [h, h * R(0.88, 1.18), h * R(0.95, 1.1)], 0.8); t += l + R(0.03, 0.1); } for (let i = 0; i < 3; i++) { note(t, 0.05, [R(3400, 4400), R(2600, 3600)], 0.3); t += 0.065; } }
    else if (kind === 'robin') for (let i = Math.floor(R(5, 11)); i > 0; i--) { const h = R(2300, 4100), l = R(0.05, 0.17); note(t, l, [h, h * R(0.78, 1.25), h * R(0.85, 1.15)], R(0.3, 0.65)); t += l + R(0.015, 0.08); }
    else if (kind === 'gull') for (let i = Math.floor(R(2, 5)); i > 0; i--) { const h = R(1050, 1250), l = R(0.28, 0.42); note(t, l, [h * 0.85, h * 1.2, h * 0.8], 0.42, 'triangle', 26); t += l + R(0.08, 0.2); }
    else for (let i = Math.floor(R(2, 6)); i > 0; i--) { const h = R(3300, 4300); note(t, 0.07, [h, h * 1.16, h * 0.82], 0.4); t += R(0.14, 0.3); }
  }

  // Called every frame. at: { mode, land, colored, sea, seaPan, stream, streamPan, trees, high, built, birds: [{ kind, pan, far }] }
  update(dt, at) {
    this.clock += dt; if (!this.on) return; const c = this.ctx, t = c.currentTime, L = LEVEL, go = (p, v, s = 0.25) => p.setTargetAtTime(v, t, s), page = at.mode === 'page', out = page ? 0.32 : 1; // the place is only half heard while you look at a drawing of it
    this.color += ((page ? 0.1 + 0.9 * at.colored : 1) - this.color) * (1 - Math.exp(-dt * 0.7)); if (this.bar.at < t - 1) this.bar.at = t + 0.2; if (this.mode === 'all') while (this.bar.at < t + 0.35) this.compose(at.land); else this.bar.at = Math.max(this.bar.at, t + 0.3);
    if ((this.soon = (this.soon ?? 0) - dt) < 0) { this.soon = 0.1; // the slow things need no more than ten looks a second
      const w = this.clock, g = clamp(0.5 + 0.32 * Math.sin(w * 0.23) + 0.24 * Math.sin(w * 0.61 + 1.7) + 0.16 * Math.sin(w * 1.37 + 0.6)); this.gust = g; go(this.pads.gain, clamp((this.color - 0.1) / 0.7) * L.music * 1.5, 0.8); go(this.score.frequency, mix(900, 5200, this.color ** 1.5), 0.8);
      go(this.wind[0].frequency, 260 + 330 * g + 120 * at.high, 0.6); go(this.wind[1].gain, L.wind * (0.35 + 0.9 * g) * (1 + 1.1 * at.high) * (1 - 0.55 * at.built) * out, 0.5); go(this.leaves[2].gain, L.leaves * (0.15 + g * g * 1.5) * at.trees * out, 0.5);
      for (const v of this.waves) { v.t += 0.1; if (v.t > v.T) { v.t = 0; v.T = this.R(6.5, 10.5); } const u = v.t / v.T, e = u < 0.32 ? (u / 0.32) ** 2 : Math.exp(-(u - 0.32) * 4.6), near = 1 / (1 + (at.sea / 16) ** 1.5); go(v.n[0].frequency, 260 + 1900 * e * (0.3 + 0.7 * near), 0.12); go(v.n[1].gain, L.sea * near * (0.12 + 0.88 * e) * out, 0.14); go(v.n[2].pan, at.seaPan * 0.7 * (1 - near * 0.5), 0.4); }
      go(this.brook[1].gain, (L.stream * out) / (1 + (at.stream / 5) ** 2), 0.3); go(this.brook[0].frequency, 900 + 3600 / (1 + at.stream / 9), 0.3); go(this.brook[2].pan, at.streamPan * 0.75, 0.3); go(this.youRoom.gain, 0.05 + 0.2 * at.built, 0.5);
    }
    if ((this.sayAt -= dt) < 0) { this.sayAt = this.R(2.2, 6.5); if (at.birds.length) { const b = this.pick(at.birds); this.call(b.kind, b.pan, b.far * (page ? 2 : 1)); } }
    const s = this.strokes, idle = this.clock - s.at, k = page && idle < 0.09 ? clamp(s.v / 2600) ** 0.7 : 0; go(this.bristle[2].gain, L.brush * k, k ? 0.045 : 0.09); if (k) { go(this.bristle[0].frequency, 750 + 2100 * clamp(s.v / 3200) - 260 * clamp(s.r / 85), 0.06); go(this.bristle[3].pan, (s.x - 0.5) * 0.9, 0.05); }
  }
}

// ---------- what can be heard from here ----------
export const underfoot = (plan, Plan, inside, X, Z) => { const q = plan.where(X, Z); if (!q) return 'grass'; const p = q.p, [x, z] = Plan.from(q, X, Z); let f = null, d = -99; for (const g of p.floors) { if (g.wet) continue; const e = inside(g, x, z) + (g.deck ? 50 : 0); if (e > d) { d = e; f = g; } } if (!f) return 'grass'; if (f.deck) return 'wood'; if (!p.grass || f.kind === 'house' || f.over) return 'stone'; return f.way !== undefined || f.neck || p.sandy || p.path ? 'sand' : 'grass'; };
export function around(plan, Plan, inside, fauna, S, eye) {
  const X = S.pos.x, Z = S.pos.z, side = (x, z) => { const a = x - X, b = z - Z, l = Math.hypot(a, b) || 1; return clamp((a * Math.cos(S.yaw) - b * Math.sin(S.yaw)) / l, -1, 1) * clamp(l / 4); }, q = plan.where(X, Z) ?? plan.list[0], land = q.p.realm, W = plan.wild, sea = W.seas.length ? Math.max(0, -W.sea(X, Z)) : 999, toward = (f, d) => { let best = 0, a = 0; for (let i = 0; i < 8; i++) { const t = (i / 8) * TAU, v = f(X + Math.sin(t) * d, Z + Math.cos(t) * d); if (i === 0 || v > best) { best = v; a = t; } } return side(X + Math.sin(a) * 9, Z + Math.cos(a) * 9); }; let stream = Math.max(0, -W.at(X, Z).d), streamPan = stream < 40 ? toward((x, z) => W.at(x, z).d, 6) : 0, near = 0;
  for (const o of plan.list) { const d = Math.hypot(o.x - X, o.z - Z); if (d > o.r + 16) continue; const [x, z] = Plan.from(o, X, Z); for (const s of o.p.solids) if (s.look === 'fountain') { const e = Math.max(0, Math.hypot(s.x - x, s.z - z) - 1.5); if (e < stream) { stream = e; streamPan = side(...Plan.to(o, s.x, s.z)); } } for (const l of o.lots ?? []) if (Math.hypot(l[0][0] - X, l[0][1] - Z) < 16) near++; }
  const birds = []; for (const c of fauna.all) { if (c.sort !== 'bird' || !/dove|blackbird|robin|gull|sparrow/.test(c.kind)) continue; const far = Math.hypot(c.at.x - X, c.at.z - Z); if (far < 48) birds.push({ kind: c.kind, far, pan: side(c.at.x, c.at.z) }); }
  return { land, sea, seaPan: sea < 90 ? toward((x, z) => W.sea(x, z), 10) : 0, stream, streamPan, trees: land === 'wood' ? 1.6 : q.p.grass ? 1 : 0.45, high: land === 'gorge' ? 1 : land === 'coast' ? 0.5 : clamp((eye.y - 6) / 14), built: clamp(near / 9), birds };
}
