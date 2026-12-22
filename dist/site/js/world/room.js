// The interview room, six months later. Only used by the resolution film.
import { THREE, LU, mat, glow, makeEnv } from '../engine/gfx.js';
import { rbox, Bag, M4, cyl, torus, plate, plastics } from './shapes.js';
import { Actor, idle, add, mix } from './actor.js';
import { Sender } from './props.js';
import { lips } from './stage.js';

export class Room {
  constructor(r) {
    const S = this.scene = new THREE.Scene(), P = plastics(); S.environment = makeEnv(r); S.environmentIntensity = .3; S.background = new THREE.Color('#05030f');
    // floor and walls with padded tiles
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), mat({ color: '#1a1440', roughness: .38 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; S.add(fl);
    const b = new Bag(); b.add(rbox(7, 3.2, .08, .01, 1), '#2b2464', M4(0, 1.5, -2.42)); b.add(rbox(.08, 3.2, 7, .01, 1), '#2b2464', M4(-2.95, 1.5, .4)); b.add(rbox(.08, 3.2, 7, .01, 1), '#2b2464', M4(2.95, 1.5, .4)); b.add(rbox(7, .08, 7, .01, 1), '#1a1546', M4(0, 2.95, .4)); b.add(rbox(6, .10, .05, .015, 2), '#120d36', M4(0, .05, -2.36)); b.add(rbox(7, 3.2, .08, .01, 1), '#2b2464', M4(0, 1.5, 3.72)); b.add(rbox(1.02, 2.16, .07, .02, 2), '#3a3182', M4(-1.35, 1.08, 3.66)); b.add(rbox(.90, 2.04, .05, .02, 2), '#241c60', M4(-1.35, 1.03, 3.62)); b.add(rbox(.30, .44, .02, .03, 2), '#6f62d8', M4(-1.35, 1.52, 3.59)); b.add(rbox(.12, .03, .05, .01, 2), '#c9c5e8', M4(-1.02, 1.02, 3.57));
    const tile = rbox(.70, .70, .06, .055, 4), t = []; for (let i = -4; i <= 4; i++) for (let j = 0; j < 4; j++) if (!(Math.abs(i) < 2 && j === 1) ) t.push(M4(i * .74, .42 + j * .74, -2.36)); for (let i = -4; i <= 4; i++) for (let j = 0; j < 4; j++) if (i * .74 > -.6 || i * .74 < -2.1) t.push(M4(i * .74, .42 + j * .74, 3.66, 0, Math.PI)); for (let i = -3; i <= 4; i++) for (let j = 0; j < 4; j++) t.push(M4(-2.89, .42 + j * .74, i * .74 + .1, 0, Math.PI / 2), M4(2.89, .42 + j * .74, i * .74 + .1, 0, -Math.PI / 2)); S.add(new Bag().add(tile, '#4b3fa0').inst(P.matte, t));
    // two-way mirror behind him
    b.add(rbox(2.26, .84, .05, .03, 3), '#120d33', M4(0, 1.16, -2.37)); S.add(b.mesh(P.satin));
    const mg = document.createElement('canvas'); mg.width = 512; mg.height = 190; const g = mg.getContext('2d'), q = g.createLinearGradient(0, 0, 512, 190); q.addColorStop(0, '#1b1456'); q.addColorStop(.45, '#0a0730'); q.addColorStop(1, '#241a72'); g.fillStyle = q; g.fillRect(0, 0, 512, 190); g.globalAlpha = .16; g.fillStyle = '#cfc6ff'; for (const x of [60, 96, 330]) { g.beginPath(); g.moveTo(x, 190); g.lineTo(x + 90, 0); g.lineTo(x + (x < 90 ? 118 : 104), 0); g.lineTo(x + (x < 90 ? 28 : 14), 190); g.fill(); } g.globalAlpha = .5; g.fillStyle = '#5b4bd0'; g.beginPath(); g.arc(392, 104, 26, 0, 7); g.fill(); g.beginPath(); g.ellipse(392, 190, 50, 62, 0, 0, 7); g.fill();
    const mt = new THREE.CanvasTexture(mg); mt.colorSpace = THREE.SRGBColorSpace; const mir = new THREE.Mesh(plate(2.16, .74, .03, 4), new THREE.MeshBasicMaterial({ map: mt })); mir.position.set(0, 1.16, -2.34); S.add(mir);
    // light bars
    this.lamp = glow('#efe8ff', 3.2); this.pink = glow('#ff2d87', 2.4); this.mint = glow('#17ffc0', 1.8); const bar = (m, x, y, z, a, c, d) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, c, d), m); o.position.set(x, y, z); S.add(o); }; bar(this.lamp, 0, 2.42, .35, .10, .03, 1.7); bar(this.pink, -2.82, 2.86, .4, .03, .03, 6.4); bar(this.pink, 2.82, 2.86, .4, .03, .03, 6.4); bar(this.mint, 0, .115, -2.33, 5.7, .014, .014); bar(this.mint, 1.1, .06, 3.62, 3.4, .014, .014);
    const h = new Bag(); h.add(rbox(.20, .06, 1.82, .02, 2), '#120d33', M4(0, 2.47, .35)); for (const z of [-.3, 1]) h.add(cyl(.006, .006, .46, 8), '#0c0928', M4(0, 2.72, z));
    // table, chairs, camera in the corner
    h.add(rbox(1.70, .05, .86, .022, 3), '#8a83c4', M4(0, .70, .62)); h.add(rbox(1.62, .03, .78, .01, 1), '#3a3378', M4(0, .665, .62)); for (const s of [-1, 1]) { h.add(rbox(.07, .66, .60, .03, 3), '#3a3378', M4(s * .70, .34, .62)); }
    for (const [z, ry] of [[-.12, 0], [1.62, Math.PI]]) { const m = M4(0, 0, z, 0, ry), k = (a, c) => m.clone().multiply(c); h.add(rbox(.60, .09, .56, .04, 3), '#4a2fcb', k(0, M4(0, .30, 0))); h.add(rbox(.58, .52, .08, .035, 3), '#4a2fcb', k(0, M4(0, .74, -.30, -.12))); for (const s of [-1, 1]) h.add(rbox(.035, .30, .5, .012, 2), '#120d33', k(0, M4(s * .25, .14, 0))); }
    h.add(rbox(.16, .10, .12, .03, 2), '#120d33', M4(2.62, 2.52, -2.1, .4, -.7)); h.add(cyl(.035, .035, .05), '#05030f', M4(2.55, 2.48, -2.03, Math.PI / 2 + .3, 0, .6)); S.add(h.mesh(P.satin));
    // on the table: recorder, cup, and the sender in an evidence bag
    const o = new Bag(); o.add(rbox(.20, .05, .13, .016, 3), '#1d1847', M4(-.42, .752, .72, 0, .35)); for (let i = 0; i < 6; i++) o.add(rbox(.07, .004, .006, .002, 1), '#5b4bd0', M4(-.445 + i * .0045, .779, .672 + i * .014, 0, .35)); o.add(cyl(.045, .036, .11), '#e9e6ff', M4(-.62, .78, .46)); o.add(cyl(.046, .046, .008), '#ff2d87', M4(-.62, .838, .46)); S.add(o.mesh(P.satin));
    this.rec = new THREE.Mesh(new THREE.SphereGeometry(.009, 12, 8), new THREE.MeshBasicMaterial()); this.rec.position.set(-.36, .782, .75); S.add(this.rec);
    const sd = this.sender = new Sender(); sd.obj.position.set(.44, .775, .62); sd.obj.rotation.set(0, -.35, 0); S.add(sd.obj); const bag = new THREE.Mesh(rbox(.36, .20, .24, .035, 3), new THREE.MeshStandardMaterial({ color: '#cfc6ff', transparent: true, opacity: .13, roughness: .08, depthWrite: false })); bag.position.set(.44, .83, .62); bag.rotation.y = -.35; bag.renderOrder = 4; S.add(bag); const tag = new Bag().add(rbox(.12, .004, .07, .001, 1), '#ffcf4a', M4(.40, .728, .78, 0, -.35)); S.add(tag.mesh(P.satin));
    // people
    this.A = { simon: new Actor('simon'), inter: new Actor('p3', { look: { shirt: '#2a2170', hair: '#17121d', skin: '#a8755c' } }) }; const { simon, inter } = this.A; simon.root.position.set(0, .165, -.14); inter.root.position.set(.05, .165, 1.62); inter.root.rotation.y = Math.PI; S.add(simon.root, inter.root); this.over = {}; this.talk = {};
  }
  light(k = 1) {
    const T = LU, c = new THREE.Color(), v = (u, x, m) => { c.set(x); u.set(c.r * m, c.g * m, c.b * m); }; T.uCabin.value = 0; for (const [i, x, y, a, b, col, m] of [[0, -2.6, 2.75, -2.4, 3.5, '#ff2d87', .62], [1, 2.6, 2.75, -2.4, 3.5, '#7b5cff', .8], [2, 0, 2.40, -.5, 1.2, '#efe6ff', .85], [3, 0, .15, -2.3, -2.28, '#17ffc0', .3]]) { T.uTA.value[i].set(x, y, a, b); v(T.uTC.value[i], col, m * k); }
    v(T.uAmbT.value, '#2c2480', .13 * k); v(T.uAmbB.value, '#0e0834', .16 * k); v(T.uRim.value, '#7a5cf0', .32 * k); T.uFog.value.set(.02, .012, .06, .012);
    const P = (i, x, y, z, col, m, r = .3) => { T.uPA.value[i].set(x, y, z, r); v(T.uPC.value[i], col, m * k); }; P(0, .9, 1.9, 1.0, '#ffe2d0', .30, .4); P(1, -1.0, 1.6, -1.1, '#ff2d87', .34, .4); P(2, 1.1, 1.3, -1.2, '#6a7dff', .42, .4); P(3, 0, 0, 0, '#000', 0);
  }
  update(t) {
    this.light(); this.rec.material.color.set('#ff2d4f').multiplyScalar(t % 1.4 < .8 ? 5 : .5); this.sender.blink(0, 0);
    for (const n in this.A) { let p = idle(t, n === 'simon' ? 2.2 : 6.1); const o = this.over[n]; if (o) { const q = o(t, p); p = q.abs ? { ...q } : add(p, q); } const v = this.talk[n]; if (v) { const l = lips(v.d, t - v.t); if (l) { p.open = l.open; p.wide = l.wide; p.pitch = (p.pitch || 0) - (l.open - .3) * .05; p.brow = (p.brow || 0) + l.open * .25; } } this.A[n].pose(p); }
  }
}
export { mix };
