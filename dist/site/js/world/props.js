// Things people hold, open and hide. Metres, y up; phones and tablets face +z.
import { THREE, mat, LU } from '../engine/gfx.js';
import { rbox, Bag, M4, cyl, torus, plate, plastics } from './shapes.js';
import { paint } from '../film/phone-ui.js';

export const PHONE = { w: .150, h: .310, d: .013 };         // large on purpose: it has to read well next to these heads
export class Phone {
  constructor({ px = 720, case: c = '#ff2d87' } = {}) {
    const g = this.obj = new THREE.Group(), b = new Bag(), { w, h, d } = PHONE, P = plastics();
    b.add(rbox(w + .008, h + .008, d, .0062, 3), c, M4(0, 0, -.0012)); b.add(rbox(w + .001, h + .001, d * .5, .003, 2), '#0b0a14', M4(0, 0, d / 2 - .0026)); b.add(rbox(.052, .052, .004, .002, 2), '#1a1730', M4(.036, .112, -d / 2 - .002)); for (const y of [.012, -.012]) b.add(cyl(.0095, .0095, .004, 20), '#05040a', M4(.036, .112 + y, -d / 2 - .004, Math.PI / 2));
    const m = b.mesh(P.gloss); g.add(m); this.cv = document.createElement('canvas'); this.cv.width = px; this.cv.height = Math.round(px * 744 / 360); this.g = this.cv.getContext('2d'); const t = this.tex = new THREE.CanvasTexture(this.cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
    this.sm = new THREE.MeshBasicMaterial({ map: t }); this.screen = new THREE.Mesh(plate(w - .006, h - .006, .017, 8), this.sm); this.screen.position.z = d / 2 + .0011; g.add(this.screen); this.key = ''; this.glow = 1; this.on = 1;
  }
  // state object as in phone-ui.js; repainted only when something changed
  show(s, T) { const k = JSON.stringify(s) + T.mum; if (k === this.key) return; this.key = k; this.rects = paint(this.g, this.cv.width, this.cv.height, s, T); this.tex.needsUpdate = true; this.on = s.app === 'off' ? 0 : 1; }
  bright(k) { this.sm.color.setScalar(k); this.glow = k; return this; }
  // the screen as a soft light in front of the phone (slot i of the four point lights)
  light(i = 0, k = .5, color = '#8f9bff', dist = .16) { const v = this._v ||= new THREE.Vector3(), c = this._c ||= new THREE.Color(); this.obj.updateWorldMatrix(true, false); this.obj.localToWorld(v.set(0, 0, dist)); LU.uPA.value[i].set(v.x, v.y, v.z, .20); c.set(color); LU.uPC.value[i].set(c.r, c.g, c.b).multiplyScalar(k * this.on); }
}
export const lightOff = i => LU.uPC.value[i].set(0, 0, 0);

export class Laptop {
  constructor(draw) {
    const g = this.obj = new THREE.Group(), P = plastics(), b = new Bag(); b.add(rbox(.40, .018, .27, .008, 3), '#4a4a63', M4(0, .009, .135)); b.add(rbox(.34, .004, .12, .002, 1), '#15141f', M4(0, .0185, .10)); b.add(rbox(.11, .003, .07, .0015, 1), '#5a5a78', M4(0, .0185, .215)); g.add(b.mesh(P.satin));
    const l = this.lid = new THREE.Group(); l.position.set(0, .018, .004); g.add(l); const q = new Bag(); q.add(rbox(.40, .27, .010, .005, 3), '#4a4a63', M4(0, .137, 0)); q.add(rbox(.385, .255, .004, .002, 1), '#0a0912', M4(0, .138, .0045)); q.add(rbox(.05, .05, .002, .001, 1), '#8a8ab0', M4(0, .14, -.0055, 0, 0, Math.PI / 4)); l.add(q.mesh(P.satin));
    const c = document.createElement('canvas'); c.width = 640; c.height = 416; draw(c.getContext('2d'), 640, 416); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.sm = new THREE.MeshBasicMaterial({ map: t }); const s = new THREE.Mesh(plate(.37, .24, .006, 3), this.sm); s.position.set(0, .138, .0072); l.add(s); this.open(1);
  }
  open(k) { this.k = k; this.lid.rotation.x = Math.PI / 2 * (1 - k) - .30 * k; return this; }     // 1 open, 0 closed
  light(i = 1, k = .5, color = '#7fd8ff') { const v = this._v ||= new THREE.Vector3(), c = this._c ||= new THREE.Color(); this.lid.updateWorldMatrix(true, false); this.lid.localToWorld(v.set(0, .17, .16)); LU.uPA.value[i].set(v.x, v.y, v.z, .26); c.set(color); LU.uPC.value[i].set(c.r, c.g, c.b).multiplyScalar(k * Math.max(0, this.k * 1.2 - .2)); }
}
// what Simon has on his screen: harmless at first sight
export const laptopScreen = (g, w, h) => { g.fillStyle = '#0d1030'; g.fillRect(0, 0, w, h); g.fillStyle = '#161a48'; g.fillRect(0, 0, 150, h); for (let i = 0; i < 9; i++) { g.fillStyle = i === 2 ? '#17ffc0' : '#3a3f86'; g.fillRect(18, 34 + i * 38, 70 + (i * 37) % 44, 10); } for (let i = 0; i < 14; i++) { g.fillStyle = ['#7b5cff', '#5560c9', '#17ffc0', '#ff7bb5'][(i * 5) % 4]; g.globalAlpha = .75; g.fillRect(178, 34 + i * 26, 60 + (i * 83) % 330, 9); } g.globalAlpha = 1; };

const rib = (b, n, w, h, d, c) => { for (let i = 0; i < n; i++) b.add(rbox(.012, h * .86, .012, .005, 2), c, M4(d / 2 + .001, 0, (i - (n - 1) / 2) * w / n)); };
export function suitcase() { const b = new Bag(), P = plastics(); b.add(rbox(.62, .40, .33, .05, 4), '#d9344f'); rib(b, 5, .30, .40, .62, '#b4243d'); b.add(rbox(.03, .035, .15, .012, 3), '#2a1520', M4(.335, .02, 0)); b.add(rbox(.63, .012, .335, .005, 1), '#8d1c30', M4(0, 0, 0)); for (const s of [-1, 1]) b.add(cyl(.024, .024, .03), '#1a1322', M4(-.29, -.19, s * .12, Math.PI / 2)); b.add(rbox(.005, .06, .10, .002, 1), '#ffe9b0', M4(.318, -.12, .07, .12)); return wrapBag(b, 'red'); }
export function sportsbag() { const b = new Bag(), g = new THREE.CapsuleGeometry(.165, .24, 10, 28); g.deleteAttribute('uv'); b.add(g, '#2f6bff', M4(0, -.02, 0, 0, 0, Math.PI / 2, [1, 1, 1.0])); for (const s of [-1, 1]) b.add(torus(.17, .011, 40, 8), '#cfe0ff', M4(s * .09, -.02, 0, 0, Math.PI / 2)); b.add(torus(.085, .012, 28, 8), '#cfe0ff', M4(.20, .12, 0, .2, Math.PI / 2 - .3)); b.add(rbox(.26, .008, .02, .003, 1), '#e8f0ff', M4(0, .146, 0)); b.add(rbox(.02, .09, .13, .01, 2), '#1c46b8', M4(.278, -.03, 0)); return wrapBag(b, 'blue'); }
export function backpack() {
  const b = new Bag(), G = '#77878c', D = '#33374a'; b.add(rbox(.34, .44, .32, .11, 6, 1, a => { a.x *= 1 - .14 * Math.max(0, a.y / .2); }), G); b.add(rbox(.11, .22, .26, .05, 5), '#65747a', M4(.160, -.085, 0)); b.add(rbox(.012, .010, .21, .004, 1), D, M4(.217, -.002, 0)); b.add(rbox(.012, .045, .014, .004, 1), '#17ffc0', M4(.222, -.030, .09)); b.add(torus(.05, .013, 24, 8), D, M4(.02, .225, 0, 0, Math.PI / 2));
  b.add(rbox(.014, .30, .016, .004, 1), D, M4(.140, .10, .115, 0, 0, .10)); b.add(rbox(.014, .30, .016, .004, 1), D, M4(.140, .10, -.115, 0, 0, .10)); b.add(rbox(.014, .016, .22, .004, 1), D, M4(.122, .175, 0)); for (const s of [-1, 1]) b.add(rbox(.02, .34, .05, .009, 2), D, M4(-.17, 0, s * .09)); return wrapBag(b, 'grey');
}
function wrapBag(b, id) { const g = new THREE.Group(); g.add(b.mesh(plastics().satin)); g.userData.id = id; return g; }

// the hidden sender: router with two antennas on a power bank
export class Sender {
  constructor() {
    const g = this.obj = new THREE.Group(), b = new Bag(), P = plastics(); b.add(rbox(.21, .034, .13, .011, 3), '#1d1b2c'); b.add(rbox(.19, .006, .11, .002, 1), '#2a2840', M4(0, .018, 0)); b.add(rbox(.20, .026, .11, .010, 3), '#d9d6ea', M4(0, -.034, 0)); b.add(rbox(.204, .004, .114, .001, 1), '#ff2d87', M4(0, -.034, 0)); for (const s of [-1, 1]) { b.add(cyl(.0085, .0085, .024, 14), '#0f0d18', M4(s * .082, .012, -.066, .4)); b.add(rbox(.013, .165, .009, .004, 2), '#0f0d18', M4(s * (.082 + .018), .098, -.07, 0, 0, -s * .22)); } b.add(torus(.028, .0035, 24, 8), '#0f0d18', M4(.108, -.012, .02, 0, Math.PI / 2)); g.add(b.mesh(P.satin));
    this.leds = [0, 1, 2, 3].map(i => { const m = new THREE.MeshBasicMaterial({ color: '#17ffc0' }), o = new THREE.Mesh(plate(.011, .006, .002, 2), m); o.position.set(-.055 + i * .022, .004, .0656); g.add(o); return m; });
  }
  blink(t, k = 1) { this.leds.forEach((m, i) => { const on = i === 0 ? 1 : Math.sin(t * (9 + i * 4.3) + i) > -.2 ? 1 : .08; m.color.set(i === 3 ? '#ff5aa0' : '#17ffc0').multiplyScalar(on * 4 * k + .04); }); }
}
export class Tablet {
  constructor(w = .27, h = .19) { const g = this.obj = new THREE.Group(), b = new Bag(); b.add(rbox(w, h, .012, .005, 3), '#17132f'); g.add(b.mesh(plastics().gloss)); this.cv = document.createElement('canvas'); this.cv.width = 640; this.cv.height = 440; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.sm = new THREE.MeshBasicMaterial({ map: this.tex }); const s = new THREE.Mesh(plate(w - .018, h - .018, .006, 4), this.sm); s.position.z = .0068; g.add(s); this.draw(c => { c.fillStyle = '#120a45'; c.fillRect(0, 0, 640, 440); c.fillStyle = '#17ffc0'; c.fillRect(40, 50, 260, 26); c.fillStyle = '#5b4bd0'; for (let i = 0; i < 6; i++) c.fillRect(40, 120 + i * 48, 360 + (i * 71) % 180, 18); }); }
  draw(f) { f(this.cv.getContext('2d'), 640, 440); this.tex.needsUpdate = true; }
}
export function tray() { const b = new Bag(); b.add(rbox(.46, .022, .33, .010, 3), '#7f79b3', M4(0, 0, .165)); for (const s of [-1, 1]) b.add(rbox(.02, .02, .16, .006, 2), '#3d376e', M4(s * .2, -.012, -.03, -.5)); return b.mesh(plastics().satin); }
export function book() { const b = new Bag(); for (const s of [-1, 1]) { b.add(rbox(.15, .21, .012, .003, 2), '#b8374e', M4(s * .073, 0, 0, 0, -s * .30)); b.add(rbox(.14, .195, .012, .003, 2), '#f3eddc', M4(s * .070, 0, .010, 0, -s * .30)); } return b.mesh(plastics().satin); }
export function headphones(c = '#17ffc0') { const b = new Bag(); b.add(torus(6.55, .42, 40, 10), c, M4(0, 6.3, -.2, 0, 0, 0, [1.03, 1.06, 1])); for (const s of [-1, 1]) b.add(rbox(1.3, 3.4, 3.2, .6, 3), '#1a1638', M4(s * 6.7, 5.6, -.2)); return b.mesh(plastics().satin); }
export function sleepMask(c = '#241a66') { const g = new THREE.SphereGeometry(6.5, 40, 18, Math.PI * .12, Math.PI * .76, Math.PI * .36, Math.PI * .19); g.deleteAttribute('uv'); const m = new THREE.Mesh(g, mat({ color: c, roughness: .8, side: THREE.DoubleSide })); m.position.set(0, 5.6, 0); return m; }
