// Moving through the cabin: look around by dragging, walk along the aisle, stand in front of someone.
// Yaw 0 looks to the back of the plane (+z, into the faces of the passengers), PI to the front.
import { THREE, clamp, lerp, ease, noise } from '../engine/gfx.js';
import { fovFor } from '../film/film.js';

export const EYE = 1.60, ZMIN = -1.30, ZMAX = 11.15, FREE = { fov: 60, pf: 76 };
const PI = Math.PI, wrap = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; };
const aim = (p, l) => { const x = l[0] - p[0], y = l[1] - p[1], z = l[2] - p[2]; return [Math.atan2(x, z), Math.atan2(y, Math.hypot(x, z))]; };
const turn = (a, b, k) => a + wrap(b - a) * k;

export class Nav {
  constructor(gfx, el) {
    this.g = gfx; this.el = el; this.cam = new THREE.PerspectiveCamera(60, 1, .03, 400); this.o = { x: 0, y: EYE, z: 3.4, yaw: 0, pitch: -.05, fov: 60 };
    this.f = { z: 3.4, yaw: 0, pitch: -.05, v: 0, goal: null, face: null }; this.view = null; this.tr = null; this.off = [0, 0]; this.vel = [0, 0]; this.key = {}; this.hold = 0; this.on = true; this.calm = matchMedia?.('(prefers-reduced-motion: reduce)').matches; this.speed = 0; this.t = 0; this._v = new THREE.Vector3(); this.shiftTo = [0, 0]; this.sh = [0, 0]; this.input(el);
  }
  get asp() { return this.g.w / Math.max(1, this.g.h); }
  get free() { return !this.view && !this.tr; }
  // ---- input -----------------------------------------------------------------------------------
  input(el) {
    let id = null, x = 0, y = 0, x0 = 0, y0 = 0, t0 = 0, moved = 0, lt = 0; const px = () => this.cam.fov * PI / 180 / Math.max(1, el.clientHeight) * 1.25;
    el.addEventListener('pointerdown', e => { if (id !== null || e.button > 0) return; id = e.pointerId; x = x0 = e.clientX; y = y0 = e.clientY; t0 = lt = performance.now(); moved = 0; this.vel = [0, 0]; this.drag = true; try { el.setPointerCapture(id); } catch { } });
    el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const dx = e.clientX - x, dy = e.clientY - y, n = performance.now(), k = px(); x = e.clientX; y = e.clientY; moved = Math.max(moved, Math.hypot(x - x0, y - y0)); if (moved < 6) return; this.look(dx * k, dy * k); const h = Math.max(4, n - lt) / 1000; lt = n; this.vel = [lerp(this.vel[0], dx * k / h, .4), lerp(this.vel[1], dy * k / h, .4)]; this.onDrag?.(dx, dy); });
    const up = e => { if (e.pointerId !== id) return; id = null; this.drag = false; if (performance.now() - lt > 90) this.vel = [0, 0]; if (e.type === 'pointerup' && moved < 9 && performance.now() - t0 < 450) this.onTap?.(e.clientX, e.clientY); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { if (!this.free || !this.on) return; e.preventDefault(); const s = Math.cos(this.f.yaw) >= 0 ? 1 : -1; this.walkTo((this.f.goal ?? this.f.z) - Math.sign(e.deltaY) * s * Math.min(.6, Math.abs(e.deltaY) * .006), { keep: true }); }, { passive: false });
    const K = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }; addEventListener('keydown', e => { const k = K[e.code]; if (!k || e.metaKey || e.ctrlKey || e.altKey || !this.on || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return; this.key[k] = 1; if (this.free) e.preventDefault(); }); addEventListener('keyup', e => { const k = K[e.code]; if (k) this.key[k] = 0; }); addEventListener('blur', () => { this.key = {}; this.hold = 0; });
  }
  look(dx, dy) { if (!this.on) return; this.looked = (this.looked || 0) + Math.abs(dx); if (this.view) { this.off[0] = clamp(this.off[0] + dx * .6, -.42, .42); this.off[1] = clamp(this.off[1] + dy * .6, -.24, .24); this.offT = this.t; } else { this.f.yaw = wrap(this.f.yaw + dx); this.f.pitch = clamp(this.f.pitch + dy, -.85, .95); if (this.drag) this.f.face = null; } }
  // ---- commands --------------------------------------------------------------------------------
  walkTo(z, { keep = false, face } = {}) { const f = this.f; f.goal = clamp(z, ZMIN, ZMAX); if (!keep && Math.abs(f.goal - f.z) > .4) f.face = face ?? (f.goal > f.z ? 0 : PI); this.walked = (this.walked || 0) + 1; }
  step(s) { this.walkTo((this.f.goal !== null && Math.sign(this.f.goal - this.f.z) === s ? this.f.goal : this.f.z) + s * 1.25); }
  jump(v) { this.tr = null; this.sh[0] = this.shiftTo[0]; this.sh[1] = this.shiftTo[1]; this.view = v || null; this.off = [0, 0]; if (v) this.o = this.pose(v); }
  place(z, yaw = 0, pitch = -.05) { this.tr = null; this.view = null; Object.assign(this.f, { z, yaw, pitch, v: 0, goal: null, face: null }); this.o = this.freePose(); }
  // to a fixed view: {p, l, fov, pf} or a function of time that returns one
  to(view, o = {}) { this.view = view; this.off = [0, 0]; return this.start(() => this.pose(this.view), o); }
  // back into the aisle
  toFree(z, yaw, o = {}) { const f = this.f; Object.assign(f, { z: clamp(z ?? this.o.z, ZMIN, ZMAX), yaw: yaw ?? this.o.yaw, pitch: o.pitch ?? -.06, v: 0, goal: null, face: null }); this.view = null; return this.start(() => this.freePose(), o); }
  start(b, { dur, min = .8, max = 3.4 } = {}) {
    const a = { ...this.o }, e = b(), d = Math.hypot(e.x - a.x, e.y - a.y, e.z - a.z), dy = Math.abs(wrap(e.yaw - a.yaw)); this.tr?.ok(); let ok; const p = new Promise(r => ok = r), long = Math.abs(e.z - a.z) > 1.9; dur ??= clamp(Math.max(d / 2.7 + .55, dy / 2.2 + .35) + (long ? .35 : 0), min, max); this.tr = { a, b, t: 0, dur, long, ok, dist: d, dir: e.z > a.z ? 0 : PI }; return p;
  }
  pose(v) { const q = typeof v === 'function' ? v(this.t) : v, a = this.asp, tall = a < 1, p = tall && q.pp || q.p, l = tall && q.pl || q.l, [yaw, pitch] = aim(p, l); this.last = q; return { x: p[0], y: p[1], z: p[2], yaw, pitch, fov: q.vf ?? fovFor(q, a) }; }
  freePose() { const f = this.f; return { x: 0, y: EYE, z: f.z, yaw: f.yaw, pitch: f.pitch, fov: fovFor(FREE, this.asp) }; }
  // ---- every frame -----------------------------------------------------------------------------
  update(dt) {
    this.t += dt; const f = this.f; let o; const z0 = this.o.z; if (!this.drag && (Math.abs(this.vel[0]) + Math.abs(this.vel[1]) > .02)) { this.look(this.vel[0] * dt, this.vel[1] * dt); const q = Math.exp(-dt * 5.5); this.vel[0] *= q; this.vel[1] *= q; }
    if (this.free && this.on) {
      const k = this.key, s = Math.cos(f.yaw) >= 0 ? 1 : -1; let want = 0; if (k.f || k.b) { want = (k.f ? s : -s) * 2.1; f.goal = null; f.face = null; } else if (this.hold) { want = this.hold * 2.1; f.goal = null; f.face = this.hold > 0 ? 0 : PI; } if (k.l) f.yaw = wrap(f.yaw + dt * 1.7); if (k.r) f.yaw = wrap(f.yaw - dt * 1.7); if (k.l || k.r) f.face = null;
      if (f.goal !== null) { const d = f.goal - f.z; if (Math.abs(d) < .015) { f.goal = null; } else want = clamp(d * 3.2, -2.5, 2.5); } f.v += (want - f.v) * Math.min(1, dt * 7); if (Math.abs(f.v) < .003) f.v = 0; let z = clamp(f.z + f.v * dt, ZMIN, ZMAX); if (this.block !== undefined && this.block !== null) { const b = this.block, r = .95; if (Math.abs(z - b) < r) { z = f.z < b ? Math.min(z, b - r) : Math.max(z, b + r); if (f.goal !== null && Math.sign(f.goal - z) === Math.sign(b - z)) f.goal = null; f.v = 0; } } f.z = z;
      if (f.face !== null) { const d = wrap(f.face - f.yaw); if (Math.abs(d) < .03) f.face = null; else f.yaw = wrap(f.yaw + d * Math.min(1, dt * 3.6)); f.pitch = lerp(f.pitch, -.06, Math.min(1, dt * 2)); }
    }
    if (this.view && !this.drag && this.t - (this.offT || 0) > .9) { const q = Math.exp(-dt * 1.6); this.off[0] *= q; this.off[1] *= q; }
    const T = this.tr; if (T) {
      T.t += dt; const k = clamp(T.t / T.dur), a = T.a, b = T.b(); if (T.long) {
        const zk = ease(k), k1 = ease(k / .34), k2 = ease((k - .60) / .40), mid = fovFor(FREE, this.asp), m = (u, v, w) => lerp(lerp(u, v, k1), w, k2); o = { x: m(a.x, 0, b.x), y: m(a.y, EYE, b.y), z: lerp(a.z, b.z, zk), yaw: turn(turn(a.yaw, T.dir, k1), b.yaw, k2), pitch: m(a.pitch, -.05, b.pitch), fov: m(a.fov, mid, b.fov) };
      } else { const q = ease(k); o = { x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q), z: lerp(a.z, b.z, q), yaw: turn(a.yaw, b.yaw, q), pitch: lerp(a.pitch, b.pitch, q), fov: lerp(a.fov, b.fov, q) }; }
      if (k >= 1) { this.tr = null; T.ok(); }
    } else o = this.view ? this.pose(this.view) : this.freePose();
    if (this.view) { o.yaw += this.off[0]; o.pitch += this.off[1]; }
    this.speed = Math.abs(o.z - z0) / Math.max(.001, dt); this.dist = (this.dist || 0) + Math.abs(o.z - z0); this.o = o; const b = this.calm ? 0 : clamp(this.speed / 1.6), c = this.cam, y = o.y + Math.abs(Math.sin(this.dist * 2.35)) * .020 * b + (this.view || this.calm ? 0 : noise(this.t * .5, 2) * .004), x = o.x + Math.sin(this.dist * 2.35) * .010 * b;
    c.aspect = this.asp; c.fov = o.fov; c.position.set(x, y, o.z); const q = Math.cos(o.pitch); c.up.set(0, 1, 0); c.lookAt(x + Math.sin(o.yaw) * q, y + Math.sin(o.pitch), o.z + Math.cos(o.yaw) * q); c.updateProjectionMatrix(); c.updateMatrixWorld();
    // picture moved aside for a card (in halves of the window)
    const S = this.sh, G = this.shiftTo, w = Math.min(1, dt * 4.5); S[0] += (G[0] - S[0]) * w; S[1] += (G[1] - S[1]) * w; if (Math.abs(S[0]) + Math.abs(S[1]) > .0005) { const E = c.projectionMatrix.elements; E[8] += S[0]; E[9] += S[1]; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); }
  }
  // css pixels per metre at a distance of one metre
  get scale() { return this.el.clientHeight / (2 * Math.tan(this.cam.fov * PI / 360)); }
  // ---- screen <-> world ------------------------------------------------------------------------
  project(p) { const v = this._v.set(p[0], p[1], p[2]).applyMatrix4(this.cam.matrixWorldInverse), d = -v.z, side = v.x, up = v.y; v.applyMatrix4(this.cam.projectionMatrix); const w = this.el.clientWidth, h = this.el.clientHeight; return { x: (v.x * .5 + .5) * w, y: (.5 - v.y * .5) * h, d, side, up, front: d > .05 }; }
  ray(x, y) { const w = this.el.clientWidth, h = this.el.clientHeight, v = new THREE.Vector3(x / w * 2 - 1, 1 - y / h * 2, .5).unproject(this.cam).sub(this.cam.position).normalize(); return { o: this.cam.position, d: v }; }
  floor(x, y) { const { o, d } = this.ray(x, y); if (d.y > -.02) return null; const k = -o.y / d.y, X = o.x + d.x * k, Z = o.z + d.z * k; return Math.abs(X) < .75 && k < 9 ? Z : null; }
}
