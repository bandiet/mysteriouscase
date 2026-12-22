// The cabin during the investigation: who does what, who looks at the detective, light, the crew member, the sender.
import { THREE, LU, clamp, lerp, ease, ss, noise } from '../engine/gfx.js';
import { Stage, MOOD, mixMood, SKY, seat, rowZ, SIT, STAND, K } from '../world/stage.js';
import { mix } from '../world/actor.js';
import { sway, VIEW } from '../film/views.js';

const PI = Math.PI, wrap = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; };
export const GALLEY = { x: .46, z: -2.45, yaw: -.42 };          // where Noor works
// what people do when nobody talks to them
const ACT = {
  simon: (t, p) => ({ ...p, pitch: .16 + noise(t * .4, 3) * .03, yaw: noise(t * .3, 5) * .06, gy: -.5, brow: -.2, L: [4.6, 12.4 + Math.sin(t * 9) * .12, 9.6, -.3, 0, .2], R: [-4.4, 12.4 + Math.sin(t * 8.1 + 1) * .12, 9.6, -.3, 0, -.2] }),
  mara: (t, p, S) => ({ ...p, pitch: .24 + noise(t * .3, 2) * .04, gy: -.7, brow: .7, worry: .7, smile: -.3, ...S.holdPhone('mara', S.phone.obj, { y: .56, rx: -1.15 }) }),
  luca: (t, p) => ({ ...p, pitch: .10 + noise(t * .25, 6) * .05, yaw: -.25 + noise(t * .2, 8) * .15, brow: -.35, worry: .5, smile: -.35, tilt: .06 }),
  theo: (t, p) => ({ ...p, pitch: .24 + noise(t * .2, 4) * .03, gy: -.6, smile: .2, L: [3.0, 10.6, 8.7, -.6, 0, .4], R: [-3.0, 10.6, 8.7, -.6, 0, -.4] }),
  laptop: (t, p) => ({ ...p, pitch: .03, yaw: .0, smile: .3 }),
};
const HANDS = { theo: { L: [3.0, 10.4, 8.4, -.6, 0, .4], R: [-3.0, 10.4, 8.4, -.6, 0, -.4] }, simon: { L: [4.6, 12.3, 9.4, -.3, 0, .2], R: [-4.4, 12.3, 9.4, -.3, 0, -.2] } };
const FEEL = { mara: { brow: .75, worry: .8, smile: -.25 }, luca: { brow: -.1, worry: .6, smile: -.3 }, theo: { brow: .45, squint: .2, smile: .15 }, simon: { brow: .3, smile: .25, skew: .3 }, noor: { brow: .35, worry: .35, smile: .05 } };
// soft light on the face of the person in focus: position, colour, strength, radius
const KEY = { mara: [[-.95, 1.55, 5.45], '#ffe0d2', .20, .42], luca: [[1.02, 1.58, .45], '#ffe0d2', .20, .42], theo: [[.18, 1.62, 9.1], '#ffe6c8', .16, .42], simon: [[.1, 1.7, 6.7], '#ffd9c8', .16, .4], noor: [[-.2, 1.85, -1.6], '#ffe2d0', .30, .45] };

export class World {
  constructor(g, light) {
    this.g = g; const S = this.S = new Stage({ light, px: light ? 720 : 1080 }); S.env(g.r); S._pv = new THREE.Vector3(); this.T = 0; this.mood = MOOD.cabin; this.gaze = {}; this.look = new THREE.Vector3(0, 1.5, 0); this.keyK = {}; this.fns = new Set(); this.reset();
  }
  // a known starting point for every chapter
  reset() {
    const S = this.S; S.lights(); S.fx = null; S.blend = null; S.power = 1; S.talk = {}; S.cones = .8; S.wild(); S.xray = false; S.locker(0); S.lap.open(1); S.book.visible = true; S.wire.visible = S.phone2.obj.visible = true; S.sender.obj.visible = false; S.phone.obj.visible = true; S.A.mara.root.add(S.phone.obj); S.phone.show({ app: 'off' }, { mum: '' }); S.A.mara.head.visible = true; S.cab.locker.visible = true; S.cab.callOn(0); S.cap?.hide();
    Object.assign(S.state, { mara: 'a', luca: 'a', theo: 'a', simon: 'a', laptop: 'a', hood: 'z' }); this.att = {}; this.feel = {}; this.act = {}; this.gaze = {}; this.over = null; this.focus = null; this.lockGoal = this.lockK = 0; this.fns.clear(); SKY.uMoon.value.set(-.72, .34, -.6).normalize(); SKY.uFlash.value.w = 0; SKY.uBlue.value = 0; this.noorAt(GALLEY); this.pose();
  }
  pose() {
    const S = this.S; S.over = {}; for (const n of ['mara', 'luca', 'theo', 'simon', 'laptop']) S.over[n] = (t, p) => { const a = this.act[n] ? this.act[n](t, p) : ACT[n]?.(t, p, S) || p, k = this.gaze[n] || 0; return { abs: 1, ...(k > .001 ? mix(a, this.attend(n, t, p), k) : a) }; };
    S.over.noor = (t, p) => { const k = this.gaze.noor || 0, b = this.noorPose?.(t, p) || {}; return { abs: 1, ...mix({ ...p, ...b }, { ...this.attend('noor', t, p), ...b }, k) }; };
  }
  // turned towards the detective: body a little, head more, eyes the rest
  attend(n, t, p) {
    const a = this.S.A[n], h = a.head.getWorldPosition(this._h ||= new THREE.Vector3()), dx = this.look.x - h.x, dy = this.look.y - (h.y + .30), dz = this.look.z - h.z, th = clamp(wrap(Math.atan2(dx, dz) - a.root.rotation.y), -1.5, 1.5), d = Math.hypot(dx, dz), F = { ...FEEL[n], ...this.feel[n] };
    return { ...p, turn: th * .30, yaw: (p.yaw || 0) * .35 + th * .80, pitch: (p.pitch || 0) * .4 - Math.atan2(dy, d) * .7, gx: clamp(th * .35, -.45, .45) + (p.gx || 0) * .3, gy: clamp(Math.atan2(dy, d) * .8, -.4, .4), tilt: (p.tilt || 0) + (n === 'theo' ? .05 : 0), ...F, ...(n === 'mara' ? this.S.holdPhone('mara', this.S.phone.obj, { y: .50, rx: -1.3 }) : HANDS[n] || {}) };
  }
  attention(n, on = true) { this.att[n] = on ? 1 : 0; }
  onlyAttention(...l) { for (const n in this.att) this.att[n] = 0; for (const n of l) this.att[n] = 1; }
  moodTo(m, dur = 1.6) { this.tm = { a: this.mood, b: m, t: 0, dur }; if (dur <= 0) { this.mood = m; this.tm = null; } }
  // Noor walks: gliding steps with a slight sway, turning into the direction of the walk
  noorAt({ x, z, yaw = 0 }) { const r = this.S.A.noor.root; r.position.set(x, STAND, z); r.rotation.y = yaw; r.visible = true; this.nw = null; }
  noorTo({ x, z, yaw = 0 }, speed = 1.35) { const r = this.S.A.noor.root, a = { x: r.position.x, z: r.position.z, yaw: r.rotation.y }, d = Math.hypot(x - a.x, z - a.z), way = Math.atan2(x - a.x, z - a.z); this.nw?.ok(); return new Promise(ok => this.nw = { a, b: { x, z, yaw }, t: 0, dur: d / speed + .9, way, d, ok }); }
  walkNoor(dt) {
    const w = this.nw; if (!w) return; w.t += dt; const k = clamp(w.t / w.dur), r = this.S.A.noor.root, q = ease(clamp((k - .08) / .84)), v = Math.sin(Math.PI * clamp((k - .05) / .9)), out = ss(0, .22, k), in_ = ss(.78, 1, k), mid = w.a.yaw + wrap(w.way - w.a.yaw) * out; r.position.set(lerp(w.a.x, w.b.x, q), STAND + Math.abs(Math.sin(w.t * 5.2)) * .022 * v, lerp(w.a.z, w.b.z, q)); r.rotation.y = mid + wrap(w.b.yaw - mid) * in_; r.rotation.z = Math.sin(w.t * 5.2) * .018 * v; if (k >= 1) { r.rotation.z = 0; this.nw = null; w.ok(); }
  }
  each(f) { this.fns.add(f); return () => this.fns.delete(f); }
  // ---- every frame -----------------------------------------------------------------------------
  tick(dt, cam) {
    const S = this.S; this.T += dt; if (cam) this.look.copy(cam.position); if (this.tm) { const m = this.tm; m.t += dt; this.mood = mixMood(m.a, m.b, ss(0, 1, m.t / m.dur)); if (m.t >= m.dur) this.tm = null; } if (this.film) return;      // a film shot drives everything
    for (const n of ['mara', 'luca', 'theo', 'simon', 'noor']) { const g = this.att[n] || 0, c = this.gaze[n] || 0; this.gaze[n] = Math.abs(g - c) < .002 ? g : c + (g - c) * Math.min(1, dt * 3.4); }
    this.walkNoor(dt); if (Math.abs(this.lockGoal - this.lockK) > .0005) { this.lockK += clamp(this.lockGoal - this.lockK, -dt * 1.1, dt * 1.1); S.locker(ease(this.lockK)); }
    S.lights(); S.setMood(this.mood); for (const n in KEY) { const g = this.focus === n ? 1 : 0; this.keyK[n] = (this.keyK[n] || 0) + (g - (this.keyK[n] || 0)) * Math.min(1, dt * 3); if (this.keyK[n] > .01) { const [p, c, k, r] = KEY[n]; S.point(0, ...p, c, k * this.keyK[n], r); if (g) break; } }
    if (S.lap.k > .05 && this.focus !== 'noor') S.lap.light(1, .22); if (this.gal) S.galleyLight(this.gal); if (this.lockK > .01) S.lockerLight(this.lockK);
    S.update(this.T); for (const f of this.fns) f(this.T, dt);
  }
}
export { MOOD, mixMood, VIEW, sway, seat, rowZ, SIT, STAND, K, SKY };
