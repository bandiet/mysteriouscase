// Sound: voices, effects, ambience and music with WebAudio. The same cue lists drive the live scene and the film mix.
import { SOUND, VOICE_DE, VOICE_EN } from './audio-data.js';

export const db = x => Math.pow(10, x / 20);
// one sound into a node; c = [kind, id, t, options]; options: g dB, len, off, fi/fo fades, rate, lp/hp [Hz or [t, Hz] list], pan, loop
export function cue(ctx, out, [kind, id, , o = {}], buf, V, when) {
  const d = kind === 'voice' ? V[id] : SOUND[id], s = ctx.createBufferSource(), g = ctx.createGain(), rate = o.rate || 1; s.buffer = buf; s.playbackRate.value = rate; let n = s;
  const flt = (type, v, q = .7) => { const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; if (Array.isArray(v)) v.forEach(([t, hz], i) => i ? f.frequency.linearRampToValueAtTime(hz, when + t) : f.frequency.setValueAtTime(hz, Math.max(0, when + t))); else f.frequency.value = v; n.connect(f); n = f; }; if (o.lp) flt('lowpass', o.lp); if (o.hp) flt('highpass', o.hp); if (o.tele) { flt('highpass', 480); flt('lowpass', 3300); flt('peaking', 1500, 1); }
  n.connect(g); let l = g; if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; g.connect(p); l = p; } l.connect(out);
  const off = d[0] + (o.off || 0), full = (d[1] - off) / rate, len = o.loop ? o.len ?? 1e6 : Math.min(o.len ?? 1e6, full), G = d[2] * db(o.g || 0), fi = o.fi || 0, fo = o.fo || 0, t = Math.max(when, ctx.currentTime);
  if (fi) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(G, t + fi); } else g.gain.setValueAtTime(G, t); if (len < 1e5 && fo) { g.gain.setValueAtTime(G, t + Math.max(fi, len - fo)); g.gain.linearRampToValueAtTime(0.0001, t + len); }
  if (o.loop) { s.loop = true; s.loopStart = d[0] + .05; s.loopEnd = d[1] - .05; s.start(t, off + .05); } else s.start(t, off); if (len < 1e5) s.stop(t + len + .05); return { s, g, G, end: t + len, len };
}
export const voices = lang => lang === 'en' ? VOICE_EN : VOICE_DE;
export const path = (kind, id, lang, base = 'assets/') => base + (kind === 'voice' ? `voice/${lang}/${id}.mp3` : kind === 'music' ? `music/${id}.mp3` : `sfx/${id}.mp3`);
export function limiter(ctx, dest, gain = 1) { const g = ctx.createGain(), c = ctx.createDynamicsCompressor(); g.gain.value = gain; c.threshold.value = -5; c.knee.value = 4; c.ratio.value = 14; c.attack.value = .003; c.release.value = .18; g.connect(c); c.connect(dest); return g; }

// ---- live ------------------------------------------------------------------------------------
export class Sound {
  constructor(lang, base) { this.lang = lang; this.base = base; this.V = voices(lang); this.raw = {}; this.dec = new Map(); this.vol = { all: 1, music: 1 }; this.loops = {}; this.mus = null; }
  init() {
    if (this.ctx) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { } const X = window.AudioContext || window.webkitAudioContext; if (!X) return; const c = this.ctx = new X({ latencyHint: 'interactive' });
    this.out = limiter(c, c.destination, 1.25); this.bus = {}; for (const b of ['voice', 'sfx', 'amb', 'music']) { const g = this.bus[b] = c.createGain(); g.connect(this.out); } const m = this.mcomp = c.createDynamicsCompressor(); m.threshold.value = -34; m.ratio.value = 6; m.attack.value = .003; m.release.value = .4; m.connect(this.bus.music); this.duck = 1; this.apply();
    const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start();
  }
  resume() { return this.ctx && this.ctx.state !== 'running' ? this.ctx.resume().catch(() => { }) : Promise.resolve(); }
  get now() { return this.ctx ? this.ctx.currentTime : performance.now() / 1000; }
  set(k, v) { this.vol[k] = v; this.apply(); }
  apply() { if (!this.ctx) return; const t = this.ctx.currentTime, r = (p, v) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, .08); }; r(this.out.gain, 1.25 * this.vol.all); r(this.bus.music.gain, this.vol.music * this.duck); }
  async data(kind, id) { const k = kind + '/' + id; return this.raw[k] ||= fetch(path(kind, id, this.lang, this.base)).then(r => { if (!r.ok) throw new Error(k); return r.arrayBuffer(); }).catch(e => { delete this.raw[k]; throw e; }); }
  async buf(kind, id) {   // decoded on demand, the latest 14 stay in memory
    const k = kind + '/' + id; if (this.dec.has(k)) { const p = this.dec.get(k); this.dec.delete(k); this.dec.set(k, p); return p; } const p = this.data(kind, id).then(a => { const c = kind === 'music' ? new OfflineAudioContext(2, 1, 24000) : this.ctx; return new Promise((ok, no) => { const q = c.decodeAudioData(a.slice(0), ok, no); if (q?.catch) q.catch(no); }); }); p.catch(() => this.dec.delete(k)); this.dec.set(k, p); let n = 0; for (const x of [...this.dec.keys()].reverse()) if (x.startsWith('voice') && ++n > 14) this.dec.delete(x); return p;
  }
  warm(list) { for (const [k, id] of list) this.data(k, id).catch(() => { }); }
  async sfx(id, o = {}) { if (!this.ctx) return; try { const b = await this.buf('sfx', id); return cue(this.ctx, this.bus[o.bus || 'sfx'], ['sfx', id, 0, o], b, this.V, this.ctx.currentTime + (o.at || 0)); } catch { } }
  async loop(name, id, o) { const L = this.loops[name]; if (L && L.id === id) { if (o?.g !== undefined && this.ctx) L.h?.g.gain.setTargetAtTime(L.h.G0 * db(o.g), this.ctx.currentTime, .5); return; } this.stopLoop(name); if (!id || !this.ctx) return; const me = this.loops[name] = { id }; const h = await this.sfx(id, { ...o, bus: 'amb', loop: true, fi: 1.2 }); if (h) h.G0 = h.G / db(o?.g || 0); if (this.loops[name] !== me) this.fade(h, .3); else me.h = h; }
  stopLoop(name, f = .8) { const L = this.loops[name]; if (L) { delete this.loops[name]; this.fade(L.h, f); } }
  fade(h, f = .5) { if (!h || !this.ctx) return; const t = this.ctx.currentTime; try { h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, f / 3); h.s.stop(t + f + .1); } catch { } }
  // music: name, options {g, off, end, fade}; loops between off and end with a cross-fade
  async music(id, o = {}) {
    if (this.mus?.id === id) return; const old = this.mus; const me = this.mus = { id, h: [] }; const f = o.fade ?? 2.2; if (old) { clearTimeout(old.tm); old.h.forEach(h => this.fade(h, f)); } if (!id || !this.ctx) return; let b; try { b = await this.buf('music', id); } catch { return; } if (this.mus !== me) return; for (const k of [...this.dec.keys()]) if (k.startsWith('music') && k !== 'music/' + id) this.dec.delete(k);
    const X = 3, play = first => { if (this.mus !== me) return; const off = o.off || 0, end = o.end || SOUND[id][1] - SOUND[id][0], len = end - off, once = o.once; const h = cue(this.ctx, o.raw ? this.bus.music : this.mcomp, ['music', id, 0, { g: o.g ?? -8, off, len, fi: first ? o.fi ?? 1.5 : X, fo: X }], b, this.V, this.ctx.currentTime + .03); me.h = [...me.h.slice(-1), h]; if (!once) me.tm = setTimeout(() => play(false), (len - X) * 1000); }; play(true);
  }
  // a spoken line: resolves when it is over; h.time() is the position for lips and subtitles
  async say(id, o = {}) {
    const d = this.V[id], len = d[1] - d[0]; const h = { id, d, len, done: false }; let t0 = performance.now() / 1000; h.time = () => performance.now() / 1000 - t0; this.duck = .5; this.apply(); let src = null;
    if (this.ctx) { try { await this.resume(); const b = await Promise.race([this.buf('voice', id), new Promise((_, n) => setTimeout(n, 4000))]); const at = this.ctx.currentTime + .05; src = cue(this.ctx, this.bus.voice, ['voice', id, 0, o], b, this.V, at); const lat = Math.min(.25, this.ctx.outputLatency || this.ctx.baseLatency || 0); h.time = () => this.ctx.currentTime - at - lat; } catch { t0 = performance.now() / 1000; } } else t0 = performance.now() / 1000;
    h.stop = () => { if (h.done) return; h.done = true; if (src) this.fade(src, .08); this.duck = 1; this.apply(); h._ok(); }; h.ended = new Promise(ok => h._ok = ok); const tick = () => { if (h.done) return; if (h.time() >= len + (o.pad ?? .15)) { h.done = true; this.duck = 1; this.apply(); h._ok(); } else setTimeout(tick, 60); }; tick(); return h;
  }
  // Geiger-like beep for the signal hunt
  beep(k) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(620 + 760 * k, t); o.frequency.exponentialRampToValueAtTime(560 + 700 * k, t + .07); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05 + .07 * k, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + .09); o.connect(g); g.connect(this.bus.sfx); o.start(t); o.stop(t + .1); }
}
