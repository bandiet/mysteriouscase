// The sound of both films as cue lists. Rendered offline for the videos (tools/render_film.py), played live as a fallback.
import { SOUND } from '../audio-data.js';
import { cue, limiter, path, voices } from '../audio.js';
import { INTRO_CUES } from './intro.js';
import { RES_CUES } from './resolution.js';

const say = (list, o = {}) => list.map(([k, id, t]) => [k, id, t, { g: 1.5, ...(o[id] || {}) }]);
export const MIX = {
  intro: [
    ...say(INTRO_CUES), ['music', 'intro', 2.0, { g: -5.5, fo: 1.0 }],
    ['loop', 'hum', 0, { g: -9, len: 8.4, fi: .8, fo: 1.2, rate: .82, lp: [[0, 900], [6.6, 1500], [7.6, 420]] }], ['loop', 'hum', 7.3, { g: -17, len: 51.8, fi: .7, lp: 1400 }], ['sfx', 'whoosh', 6.95, { g: -10 }], ['sfx', 'thunder', 2.0, { g: -17, lp: 700 }], ['sfx', 'thunder', 4.5, { g: -19, lp: 600 }],
    ['sfx', 'keys', 13.15, { g: -15, len: 2.7, fo: .1 }], ['sfx', 'pop', 16.03, { g: -13, rate: 1.25 }], ['sfx', 'pop', 16.86, { g: -11 }], ['sfx', 'glitch', 18.0, { g: -7, len: .75, fo: .12 }], ['sfx', 'heart', 18.6, { g: -16, len: 15.4, fi: 5 }],
    ['sfx', 'buzz', 19.93, { g: -9, len: .62, fo: .05 }], ['sfx', 'buzz', 21.23, { g: -9, len: .62, fo: .05 }], ['sfx', 'pop', 28.3, { g: -8, rate: .9 }], ['sfx', 'pop', 29.5, { g: -8, rate: .84 }], ['sfx', 'pop', 30.9, { g: -8, rate: .78 }], ['sfx', 'pop', 32.62, { g: -10 }],
    ['sfx', 'lock', 34.0, { g: -5 }], ['sfx', 'boom', 34.0, { g: -6 }], ['sfx', 'thunder', 40.25, { g: -14, lp: 900 }], ['sfx', 'thunder', 43.95, { g: -15, lp: 900 }], ['sfx', 'thunder', 47.6, { g: -11, lp: 1500 }], ['sfx', 'riser', 44.85, { g: -11 }], ['sfx', 'boom', 49.75, { g: -4 }], ['sfx', 'thunder', 49.72, { g: -6 }], ['sfx', 'chime', 53.7, { g: -8 }],
  ],
  resolution: [
    ...say(RES_CUES), ['music', 'confession', 4.4, { g: -9.5, len: 60.4, fi: .6, fo: 3.4 }], ['loop', 'hum', 0, { g: -17, len: 4.75, fo: .25, lp: 1400 }], ['loop', 'murmur', .6, { g: -21, len: 4.1, fi: .8, fo: .2 }], ['sfx', 'boom', .05, { g: -13 }], ['sfx', 'boom', 4.55, { g: -9 }],
    ['loop', 'room', 4.6, { g: -23, len: 10.5, fi: .1, fo: .15 }], ['loop', 'hum', 15.0, { g: -16, len: 15.0, fi: .1, fo: .4, lp: 900 }], ['sfx', 'data', 16.4, { g: -21, len: 5.0, fi: 1.2, fo: .4 }], ['sfx', 'glitch', 18.45, { g: -13, len: .55, fo: .1 }], ['sfx', 'pop', 22.05, { g: -9, rate: 1.1 }],
    ['sfx', 'keys', 23.35, { g: -14, len: 1.15, fo: .08 }], ['sfx', 'keys', 24.8, { g: -14, off: 1.2, len: 1.25, fo: .08 }], ['sfx', 'pop', 26.35, { g: -8 }], ['sfx', 'data', 26.7, { g: -11, len: 3.5, fi: .4, fo: .5 }], ['sfx', 'whoosh', 29.7, { g: -14 }],
    ...[32.9, 33.9, 34.9, 35.7].flatMap((t, i) => [['sfx', 'lock', t, { g: -11, rate: 1 + i * .05 }], ['sfx', 'pop', t + .12, { g: -12, rate: 1 - i * .06 }]]), ['loop', 'room', 37.4, { g: -22, len: 13.8, fi: .1, fo: .15 }],
    ['loop', 'hum', 51.1, { g: -17, len: 17.3, fi: .15, lp: 1400 }], ['sfx', 'pop', 53.45, { g: -10 }], ['sfx', 'rewind', 59.6, { g: -8 }], ['sfx', 'rewind', 62.2, { g: -9, off: .3, len: 2.2, fo: .3 }], ['sfx', 'glitch', 63.95, { g: -10, len: .6, fo: .15 }], ['sfx', 'boom', 64.2, { g: -9 }], ['sfx', 'heart', 64.6, { g: -14, len: 3.8, fi: 1, fo: .4 }],
  ],
};
const kind = k => k === 'loop' ? 'sfx' : k;
export const needs = film => [...new Set(MIX[film].map(c => kind(c[0]) + '/' + c[1]))].map(s => s.split('/'));
// schedules a whole film on a context; get(kind, id) -> AudioBuffer (already decoded)
export function schedule(ctx, out, film, lang, get, t0, from = 0) {
  const V = voices(lang), H = []; for (const c of MIX[film]) { const [k, id, t, o = {}] = c, K = kind(k), b = get(K, id); if (!b) continue; const O = { ...o, loop: k === 'loop' }; let when = t0 + t - from; if (t < from) { const skip = from - t; if (O.loop) { O.len -= skip; if (O.len <= 0) continue; } else { const d = K === 'voice' ? V[id] : SOUND[id], q = O.rate || 1, full = Math.min(O.len ?? 1e3, (d[1] - d[0] - (O.off || 0)) / q); if (skip >= full - .05) continue; O.off = (O.off || 0) + skip * q; if (O.len) O.len -= skip; O.fi = 0; } when = t0; } H.push(cue(ctx, out, [K, id, 0, O], b, V, when)); } return H;
}
export async function render(film, lang, len, base = '../assets/') {
  const R = 48000, ctx = new OfflineAudioContext(2, Math.ceil(len * R), R), B = {}; await Promise.all(needs(film).map(async ([k, id]) => { const a = await (await fetch(path(k, id, lang, base))).arrayBuffer(); B[k + '/' + id] = await ctx.decodeAudioData(a); })); schedule(ctx, limiter(ctx, ctx.destination, 1.3), film, lang, (k, id) => B[k + '/' + id], 0); return ctx.startRendering();
}
export function wav(b) { const n = b.length, o = new DataView(new ArrayBuffer(44 + n * 4)), w = (p, s) => [...s].forEach((c, i) => o.setUint8(p + i, c.charCodeAt(0))); w(0, 'RIFF'); o.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); o.setUint32(16, 16, true); o.setUint16(20, 1, true); o.setUint16(22, 2, true); o.setUint32(24, b.sampleRate, true); o.setUint32(28, b.sampleRate * 4, true); o.setUint16(32, 4, true); o.setUint16(34, 16, true); w(36, 'data'); o.setUint32(40, n * 4, true); const L = b.getChannelData(0), Q = b.getChannelData(1); for (let i = 0, p = 44; i < n; i++, p += 4) { o.setInt16(p, Math.max(-1, Math.min(1, L[i])) * 32767, true); o.setInt16(p + 2, Math.max(-1, Math.min(1, Q[i])) * 32767, true); } return new Blob([o], { type: 'audio/wav' }); }
