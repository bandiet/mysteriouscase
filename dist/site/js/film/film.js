// Small film engine: a film is a list of shots, a shot is a pure function of time.
// Played live it is a cutscene; rendered by tools/render_film.py it becomes the video.
import { THREE, clamp, lerp, ease, noise } from '../engine/gfx.js';

const V = THREE.Vector3;
// smooth path through [[t, [x,y,z], [lx,ly,lz], fov, roll], ...]
export function path(keys, t) {
  const n = keys.length; let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h), u2 = u * u, u3 = u2 * u;
  const flat = k => [...k[1], ...k[2], k[3] ?? 45, k[4] ?? 0], F = keys.map(flat), tan = j => F[j].map((v, c) => j === 0 || j === n - 1 ? 0 : (F[j + 1][c] - F[j - 1][c]) / (keys[j + 1][0] - keys[j - 1][0])), A = F[i], B = F[i + 1], Ta = tan(i), Tb = tan(i + 1);
  const o = A.map((v, c) => (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * h * Ta[c] + (-2 * u3 + 3 * u2) * B[c] + (u3 - u2) * h * Tb[c]); return { p: o.slice(0, 3), l: o.slice(3, 6), fov: o[6], roll: o[7] };
}
// vertical field of view for a window of this shape
export const fovFor = (v, asp) => { const f = v.fov || 45, q = v.pf || Math.min(82, f * 1.42); return asp >= 1.5 ? f : asp <= .62 ? q : lerp(q, f, (asp - .62) / .88); };
// the same for a picture of shape va that fills the window like object-fit: cover
export const crop = (f, va, asp) => asp > va ? 2 * Math.atan(Math.tan(f * Math.PI / 360) * va / asp) * 180 / Math.PI : f;
export const go = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
// hand-held drift
export const hand = (v, t, k = 1, s = 0) => { v.p = v.p.map((x, i) => x + noise(t * .55, s + i) * .012 * k); v.l = v.l.map((x, i) => x + noise(t * .8, s + 5 + i) * .010 * k); return v; };

export class Film {
  // ctx: {stage, T (texts), V (voice table), portrait}; shots: [[id, length, draw(t local, T absolute), {text}]]
  constructor(ctx) { Object.assign(this, ctx); this.shots = []; this.len = 0; this.cam = new THREE.PerspectiveCamera(45, 1, .03, 400); }
  add(id, len, draw, o = {}) { this.shots.push({ id, a: this.len, len, draw, ...o }); this.len = +(this.len + len).toFixed(4); return this; }
  shotAt(t) { return this.shots.find(s => t < s.a + s.len) || this.shots[this.shots.length - 1]; }
  // sets the scene for time t and returns the view: {p, l, fov, pf?, roll, focus, ap, grade}
  apply(t, shot = this.shotAt(t)) {
    const v = this.view = { ap: 0, ...shot.draw(t - shot.a, t) }; const c = this.cam, asp = this.asp || 16 / 9; c.aspect = asp; const f = v.fov || 45;
    c.fov = this.va ? crop(this.va < 1 ? v.pf || Math.min(82, f * 1.42) : f, this.va, asp) : fovFor(v, asp); const tall = this.portraitish(this.va || asp);
    const p = tall && v.pp ? v.pp : v.p, l = tall && v.pl ? v.pl : v.l; c.position.set(...p); c.up.set(0, 1, 0); c.lookAt(...l); if (v.roll) c.rotateZ(v.roll); c.near = v.near || .03; c.updateProjectionMatrix(); c.updateMatrixWorld();
    v.focus ??= new V(...l).distanceTo(c.position); return v;
  }
  portraitish(a) { return a < 1; }
  grade(g) { const G = g.grade, d = { exposure: 1, bloom: .55, vignette: .5, ca: .6, sat: 1.06, fade: 0, glitch: 0, gseed: 0, bars: 0 }, v = this.view.grade || {}; for (const k in d) G[k] = v[k] ?? d[k]; G.fadeCol.set(...(v.fadeCol || [0, 0, 0])); }
  // one picture, live; va: shape of the video it has to match
  live(g, t, va) { this.asp = g.w / g.h; this.va = va; this.apply(t); this.va = 0; this.grade(g); g.render(this.view.scene || this.stage.scene, this.cam); }
  // one picture for the video: n sub-frames with moving lens, moving time and jittered pixels
  still(g, t, n, fps = 30, shutter = .5) {
    this.asp = g.w / g.h; const shot = this.shotAt(t), P = new THREE.Matrix4(), R = new V(), U = new V(); g.begin();
    for (let i = 0; i < n; i++) {
      const q = ((i + .5) / n - .5) * shutter / fps, a = i * 2.39996323, r = Math.sqrt((i + .5) / n), tt = clamp(t + q, shot.a, shot.a + shot.len - 1e-4); this.sub = i; this.apply(tt, shot); const c = this.cam, v = this.view; P.copy(c.projectionMatrix); const E = P.elements;
      if (v.ap > 0) { const dx = Math.cos(a) * r * v.ap, dy = Math.sin(a) * r * v.ap; R.setFromMatrixColumn(c.matrixWorld, 0); U.setFromMatrixColumn(c.matrixWorld, 1); c.position.addScaledVector(R, dx).addScaledVector(U, dy); c.updateMatrixWorld(); E[8] -= E[0] * dx / v.focus; E[9] -= E[5] * dy / v.focus; }
      E[8] += (((i * .7548777 + .3) % 1) - .5) * 2.0 / g.w; E[9] += (((i * .5698403 + .7) % 1) - .5) * 2.0 / g.h; c.projectionMatrix.copy(P); c.projectionMatrixInverse.copy(P).invert(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); this.jit?.((i * .618034) % 1); g.sub(v.scene || this.stage.scene, c, 1 / n);
    }
    this.sub = undefined; this.apply(t, shot); this.grade(g); g.end();
  }
}
export { clamp, lerp, ease, noise };
