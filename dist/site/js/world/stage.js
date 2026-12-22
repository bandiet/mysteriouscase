// The cabin with everyone on board. One class for the film and for the game: poses are functions of time,
// so the game can pick up exactly where a video ends.
import { THREE, LU, OPT, clamp, lerp, ss, noise, makeEnv } from '../engine/gfx.js';
import { Cabin, seat, rowZ, SIT, PITCH } from './cabin.js';
import { Actor, idle, add, mix, K, STAND } from './actor.js';
import { Phone, Laptop, laptopScreen, suitcase, sportsbag, backpack, Sender, Tablet, tray, book, headphones, sleepMask, lightOff } from './props.js';
import { SKY } from './sky.js';

// seat -> [look, state, tint]; state: z asleep, a awake; the learner sits in 14C
const EXTRA = {
  '10A': ['p9', 'z'], '10C': ['p6', 'z', { shirt: '#4c5fb0' }], '10D': ['p1', 'a'], '10F': ['p2', 'z', { shirt: '#2f8f8b' }], '11A': ['p3', 'z'], '12C': ['p12', 'z'], '12A': ['p4', 'a'], '12D': ['p5', 'z'], '12F': ['p10', 'a'], '14A': ['p8', 'z'], '14D': ['p11', 'a'], '14F': ['p6', 'z'],
  '15A': ['p7', 'z'], '15C': ['p2', 'z', { shirt: '#8a5fd0', skin: '#c99176', hair: '#5b4a40' }], '15D': ['p9', 'a', { shirt: '#d0577e', hair: '#7a4b2c' }], '15F': ['p12', 'z', { shirt: '#3a8fb0', skin: '#a8755c' }], '16D': ['p4', 'z', { hair: '#c2477f', shirt: '#3b3a72' }], '16F': ['p8', 'a', { hair: '#3a2a22', shirt: '#2f8f8b', skin: '#a87b66' }],
  '17A': ['p10', 'z', { shirt: '#5b78c9' }], '17F': ['p11', 'z'], '18A': ['p1', 'z', { shirt: '#d97a4a', skin: '#8a5a43' }], '18F': ['p3', 'a', { shirt: '#a24ec2', skin: '#b98568' }], '19A': ['p5', 'z', { shirt: '#d8b34f', skin: '#e0b8a6', hair: '#8a4a2a' }], '20A': ['p7', 'z', { shirt: '#7fb0e8', skin: '#d6a084', hair: '#2a1a16' }], '20C': ['p6', 'a', { skin: '#8a5a43', shirt: '#dfe3f5' }], '20D': ['p8', 'z', { hair: '#15141c', shirt: '#b3414f', skin: '#c98f74' }], '20F': ['p2', 'z', { shirt: '#3fb7c4', skin: '#e0b8a6', hair: '#cfd0dc' }],
};
const MAIN = { mara: '16A', simon: '17C', hood: '17D', laptop: '18D', theo: '19D', luca: '11F' };
export const SEAT_OF = MAIN;

// ---- light moods -----------------------------------------------------------------------------
export const MOOD = {
  night: { bin: '#ff3fa8', binK: .20, cove: '#5a3cff', coveK: .34, aisle: '#17ffc0', aisleK: .8, amb: '#33288a', ambK: .13, low: '#0e0834', lowK: .13, rim: '#5a4fd8', rimK: .24, haze: .022 },
  cabin: { bin: '#ff3fa8', binK: .42, cove: '#6a46ff', coveK: .72, aisle: '#17ffc0', aisleK: 1, amb: '#3d2d92', ambK: .20, low: '#140c40', lowK: .18, rim: '#6a50e0', rimK: .24, haze: .012 },
  hunt: { bin: '#3f5bff', binK: .26, cove: '#2a1f9c', coveK: .40, aisle: '#17ffc0', aisleK: 1.5, amb: '#22309a', ambK: .16, low: '#08123c', lowK: .16, rim: '#3a7fe0', rimK: .28, haze: .024 },
  alert: { bin: '#ffd9c0', binK: .46, cove: '#c9a8ff', coveK: .85, aisle: '#17ffc0', aisleK: 1, amb: '#5a4aa0', ambK: .24, low: '#1c1450', lowK: .2, rim: '#8a78e8', rimK: .24, haze: .008 },
  trap: { bin: '#ff2d87', binK: .20, cove: '#4a2fcb', coveK: .38, aisle: '#17ffc0', aisleK: 1.2, amb: '#33288a', ambK: .17, low: '#0e0834', lowK: .15, rim: '#6a4fe0', rimK: .28, haze: .018 },
  dark: { bin: '#2a2f9c', binK: .06, cove: '#1c1a80', coveK: .10, aisle: '#17ffc0', aisleK: .35, amb: '#20267c', ambK: .09, low: '#070724', lowK: .10, rim: '#3a48c8', rimK: .22, haze: .026 },
  dawn: { bin: '#ff9f7a', binK: .46, cove: '#ff7fb0', coveK: .72, aisle: '#ffcf8a', aisleK: .8, amb: '#6a4a90', ambK: .26, low: '#2a1a50', lowK: .22, rim: '#ffb08a', rimK: .26, haze: .010 },
};
const _a = new THREE.Color(), _b = new THREE.Color();
export function mixMood(a, b, t) { if (t <= 0) return a; if (t >= 1) return b; const o = {}; for (const k in a) o[k] = typeof a[k] === 'number' ? lerp(a[k], b[k], t) : '#' + _a.set(a[k]).lerp(_b.set(b[k]), t).getHexString(); return o; }

// asleep: eyes shut, head sunk to one side, slow breath
export function sleep(t, s) { const d = s % 2 < 1 ? 1 : -1, b = Math.sin(t * .95 + s * 1.7); return { blink: 1, up: b * .10, lean: .02 + b * .012, pitch: .16 + (s * .37 % 1) * .16 + b * .012, tilt: d * (.10 + (s * .61 % 1) * .13), yaw: d * -.06, smile: 0, open: (s * .83 % 1) > .72 ? .10 + b * .03 : 0 }; }
// mouth shapes of a voice line at time t (seconds since the start of the line)
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', IDX = Object.fromEntries([...A64].map((c, i) => [c, i / 63]));
export function lips(d, t) { if (!d || t < 0 || t > d[1] - d[0]) return null; const f = t * 30 - .5, i = Math.max(0, Math.floor(f)), k = clamp(f - i), at = (s, j) => IDX[s[Math.min(s.length - 1, j)]] ?? 0; return { open: lerp(at(d[3], i), at(d[3], i + 1), k) * .92, wide: .72 + .62 * lerp(at(d[4], i), at(d[4], i + 1), k) }; }

export class Stage {
  constructor({ film = false, light = false, px } = {}) {
    OPT.hull = film; const cab = this.cab = new Cabin({ film, light }); this.scene = cab.scene; this.A = {}; this.state = {}; this.over = {}; this.talk = {}; this.t = 0; let n = 1;
    const put = (name, who, s, o) => { const a = new Actor(who, o), p = seat(s); a.root.position.set(p.x, SIT, p.z + .02); a.root.rotation.y = Math.PI; this.scene.add(a.root); a.seed = n++ * 1.37 % 9.3; this.A[name] = a; a.seat = s; return a; };
    for (const [w, s] of Object.entries(MAIN)) { put(w, w, s); this.state[w] = 'a'; } for (const [s, [w, st, look]] of Object.entries(EXTRA)) { put(s, w, s, { lite: true, look }); this.state[s] = st; } this.state.hood = 'z';
    const noor = this.A.noor = new Actor('noor', { stand: true }); noor.root.position.set(.05, STAND, -2.2); noor.seed = 4.4; this.scene.add(noor.root); this.state.noor = 'a';
    // headphones, sleep masks
    const hp = headphones('#ffcf4a'); this.A.laptop.head.add(hp); const h2 = headphones('#7b5cff'); this.A['10D'].head.add(h2); for (const [s, c] of [['12D', '#241a66'], ['20F', '#7a1f5a'], ['14F', '#1f4a5a']]) this.A[s].head.add(sleepMask(c));
    // Mara's phone; other phones are only glints
    this.phone = new Phone({ px: px || (film ? 1080 : 720) }); this.A.mara.root.add(this.phone.obj); this.holdPhone('mara', this.phone.obj, {});
    // Simon's laptop on the tray of row 16; his seat neighbour in front is empty
    const S = seat('17C'), tr = this.tray = tray(); tr.position.set(S.x, .735, S.z - .70); this.scene.add(tr); this.lap = new Laptop(laptopScreen); this.lap.obj.position.set(S.x, .747, S.z - .66); this.scene.add(this.lap.obj);
    // Theo: a book, and his phone charging at the seat
    this.book = book(); this.A.theo.root.add(this.book); this.book.position.set(0, .50, .42); this.book.rotation.set(-.75, 0, 0); this.cable();
    // the locker above row 15, left
    this.bags = {}; const z = rowZ(15); for (const [mk, id, dz, y] of [[suitcase, 'red', -.40, 2.02], [sportsbag, 'blue', .0, 1.99], [backpack, 'grey', .40, 2.035]]) { const b = mk(); b.position.set(id === 'red' ? -1.52 : -1.38, y, z + dz); b.userData.p = b.position.clone(); this.scene.add(b); this.bags[id] = b; } this.bags.blue.rotation.y = .06; this.bags.grey.rotation.y = -.08; this.bags.grey.scale.setScalar(.94);
    this.sender = new Sender(); this.sender.obj.visible = false; this.scene.add(this.sender.obj); this.tablet = new Tablet(); this.tablet.obj.visible = false; noor.root.add(this.tablet.obj);
    this.locker(0); this.setMood(MOOD.cabin); this.update(0);
  }
  env(r) { this.scene.environment = makeEnv(r); this.scene.environmentIntensity = .35; }
  cable() { const S = seat('19D'), p = new THREE.CatmullRomCurve3([[.15, 1.0, -.70], [.19, .86, -.62], [.24, .62, -.52], [.20, .60, -.42]].map(q => new THREE.Vector3(S.x + q[0], q[1], S.z + q[2]))), m = new THREE.Mesh(new THREE.TubeGeometry(p, 24, .007, 8), new THREE.MeshStandardMaterial({ color: '#e9e6ff', roughness: .5 })); this.scene.add(m); this.wire = m; const ph = this.phone2 = new Phone({ px: 180, case: '#4a2fcb' }); ph.show({ app: 'off' }, {}); ph.obj.position.set(S.x + .19, .575, S.z - .40); ph.obj.rotation.set(-1.45, 0, .1); ph.obj.scale.setScalar(.85); this.scene.add(ph.obj); }
  // a phone in both hands in front of a seated person: {x,y,z} metres from the seat, rx tilt
  holdPhone(who, obj, { x = 0, y = .60, z = .47, rx = -1.05, ry = 0, rz = 0, hands = 'LR', grip = -.075, back = -.012, side = .098 } = {}) {
    const e = new THREE.Euler(rx, Math.PI + ry, rz, 'YXZ'); obj.position.set(x, y, z); obj.rotation.copy(e); const at = (dx, s) => { const v = new THREE.Vector3(dx, grip, back).applyEuler(e); return [(v.x + x) / K, (v.y + y) / K, (v.z + z) / K, -.35, 0, s * .35]; };
    return { L: hands.includes('L') ? at(-side, 1) : null, R: hands.includes('R') ? at(side, -1) : null };
  }
  locker(k) { this.cab.locker.rotation.z = -1.32 * k; for (const b of Object.values(this.bags)) b.visible = k > .01 || this.xray; this.lockK = k; }
  // film only: take seats (and who sits there) out of the way of the camera
  wild(list = []) { for (const a of this._w || []) a.root.visible = true; this.cab.wild(list); this._w = Object.values(this.A).filter(a => a.seat && list.includes(a.seat)); for (const a of this._w) a.root.visible = false; }
  setMood(m) { this.m = m; this.cab.mood(m); this.cab.coneU.value = this.cones ?? 1; }
  time(t) { this.t = t; SKY.uTime.value = t; }
  // poses for everybody at time t. blend: {t, over, k} mixes in the poses of a second clock: the live scene glides into the first frame of a film
  update(t) {
    this.time(t); const b = this.blend; for (const n in this.A) { const a = this.A[n]; if (!a.root.visible) continue; let p = this.poseOf(n, t, this.over[n]); if (b) p = mix(p, this.poseOf(n, b.t, b.over[n]), b.k); a.pose(p); }
    this.sender.blink(t, this.power ?? 1); if (this.fx) this.fx(t);
  }
  poseOf(n, t, o) {
    const k = this.state[n], s = this.A[n].seed; let p = k === 'z' ? sleep(t, s) : typeof k === 'number' ? mix(sleep(t, s), idle(t, s), k) : idle(t, s); if (o) { const q = o(t, p); p = q.abs ? { ...q } : add(p, q); }
    const v = this.talk[n]; if (v) { const l = lips(v.d, t - v.t); if (l) { p.open = l.open; p.wide = l.wide; const e = (l.open - .3) * .05; p.pitch = (p.pitch || 0) - e; p.brow = (p.brow || 0) + l.open * .25; } } return p;
  }
  lights() { for (let i = 0; i < 4; i++) lightOff(i); }
  // soft light at a point
  point(i, x, y, z, color, k, r = .3) { LU.uPA.value[i].set(x, y, z, r); _a.set(color); LU.uPC.value[i].set(_a.r, _a.g, _a.b).multiplyScalar(k); }
  lockerLight(k) { this.point(3, -1.18, 2.20, rowZ(15), '#e9e2ff', .30 * k, .28); }        // small lamp inside the open locker
  galleyLight(k) { this.point(3, -1.05, 1.44, -2.6, '#e6dcff', .75 * k, .55); }
  face(n, v) { this.A[n].root.updateWorldMatrix(true, false); this.A[n].head.updateWorldMatrix(true, false); return this.A[n].face(v); }
}
export { rowZ, seat, SIT, STAND, K, PITCH, SKY };
