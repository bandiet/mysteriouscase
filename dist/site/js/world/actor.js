// Characters: the original CyberCrimeTime figures, split into parts so that they can act.
import { THREE, mat, clamp, lerp, noise } from '../engine/gfx.js';
import { CAST } from './cast-data.js';

export const K = .048, STAND = .44;      // STAND: height of the root of a standing figure
//                                // model units -> world
const RAW = {};                                       // decoded buffers per cast model
function raw(n) {
  if (RAW[n]) return RAW[n];
  const c = CAST[n], bin = s => Uint8Array.from(atob(s), x => x.charCodeAt(0)), vb = new DataView(bin(c.v).buffer), ib = new Uint16Array(bin(c.i).buffer);
  const nv = vb.byteLength / 10, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), ci = new Uint8Array(nv);
  for (let i = 0, o = 0; i < nv; i++, o += 10) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = vb.getInt16(o + k * 2, true) / 1000; nor[i * 3 + k] = vb.getInt8(o + 6 + k) / 127; } ci[i] = vb.getUint8(o + 9); }
  return RAW[n] = { pos, nor, ci, ib, cols: c.cols, parts: Object.fromEntries(c.parts.map(p => [p[0], p])), face: c.face };
}
const PIV = { head: [0, 15.4, 0], body: [0, 5, 0] };
// merges parts of one or more models into one geometry; colour(part, hex) -> css colour
function build(list, colour, pivot = [0, 0, 0], deform) {
  let nv = 0, ni = 0; for (const [m, p] of list) { const q = raw(m).parts[p]; nv += q[2]; ni += q[4]; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, i = 0; const c = new THREE.Color();
  for (const [m, p] of list) {
    const r = raw(m), q = r.parts[p], tab = r.cols.map(h => new THREE.Color(colour(p, h)));
    for (let k = 0; k < q[4]; k++) I[i + k] = r.ib[q[3] + k] + v;
    for (let k = 0; k < q[2]; k++) {
      const s = q[1] + k, o = (v + k) * 3; let x = r.pos[s * 3], y = r.pos[s * 3 + 1], z = r.pos[s * 3 + 2]; if (deform) [x, y, z] = deform(p, x, y, z, r, s);
      P[o] = x - pivot[0]; P[o + 1] = y - pivot[1]; P[o + 2] = z - pivot[2]; for (let a = 0; a < 3; a++) N[o + a] = r.nor[s * 3 + a];
      const t = tab[r.ci[s]]; C[o] = t.r; C[o + 1] = t.g; C[o + 2] = t.b;
    }
    v += q[2]; i += q[4];
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
// one round of Loop subdivision: the hands are coarse in the original models and fill the picture in the phone shots
function subdivide(g, n = 1) {
  for (; n > 0; n--) {
    const p = g.attributes.position, c = g.attributes.color, x = g.index, key = new Map(), V = [], C = [], id = []; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 500)).join(); if (!key.has(k)) { key.set(k, V.length); V.push(new THREE.Vector3().fromBufferAttribute(p, i)); C.push([c.getX(i), c.getY(i), c.getZ(i)]); } id.push(key.get(k)); }
    const F = []; for (let i = 0; i < x.count; i += 3) { const f = [id[x.getX(i)], id[x.getX(i + 1)], id[x.getX(i + 2)]]; if (f[0] !== f[1] && f[1] !== f[2] && f[0] !== f[2]) F.push(f); }
    const E = new Map(), N = V.map(() => new Set()), ek = (a, b) => a < b ? a + '_' + b : b + '_' + a; for (const f of F) for (let k = 0; k < 3; k++) { const a = f[k], b = f[(k + 1) % 3], o = f[(k + 2) % 3], q = ek(a, b); N[a].add(b); N[b].add(a); if (!E.has(q)) E.set(q, { a, b, o: [] }); E.get(q).o.push(o); }
    const W = V.map((v, i) => { const m = N[i].size, b = m === 3 ? 3 / 16 : 3 / (8 * m), o = v.clone().multiplyScalar(1 - m * b); for (const j of N[i]) o.addScaledVector(V[j], b); return o; });
    for (const e of E.values()) { e.i = W.length; const v = new THREE.Vector3(); if (e.o.length === 2) v.addScaledVector(V[e.a], .375).addScaledVector(V[e.b], .375).addScaledVector(V[e.o[0]], .125).addScaledVector(V[e.o[1]], .125); else v.addScaledVector(V[e.a], .5).addScaledVector(V[e.b], .5); W.push(v); C.push(C[e.a]); }
    const I = []; for (const [a, b, d] of F) { const ab = E.get(ek(a, b)).i, bd = E.get(ek(b, d)).i, da = E.get(ek(d, a)).i; I.push(a, ab, da, b, bd, ab, d, da, bd, ab, bd, da); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(W.flatMap(v => [v.x, v.y, v.z]), 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C.flat(), 3)); o.setIndex(I); o.computeVertexNormals(); g = o;
  }
  return g;
}
let M = null;
export function actorMaterials() {
  if (M) return M;
  M = { skin: mat({ char: 1, vertexColors: true, roughness: .62 }), eye: mat({ char: 1, vertexColors: true, roughness: .18 }) };
  return M;
}
const MOUTH = {
  key: 'mouth', vPars: 'attribute vec2 fuv; varying vec2 vM;', vert: 'vM=fuv;',
  fPars: 'uniform vec4 uM; uniform vec3 uSkin; varying vec2 vM;',
  color: `{
    float w=1.5*uM.y, x=vM.x/w, cx=clamp(1.-x*x,0.,1.), op=uM.x, aa=fwidth(vM.y)*1.1+.012;
    float yc=uM.z*(x*x-.35)*.85+uM.w*x*.25, up=yc+op*.5*pow(cx,.65)+.055, lo=yc-op*1.2*pow(cx,.7)-.055;
    float side=smoothstep(1.03,.96,abs(x)), in_=smoothstep(-aa,aa,min(up-vM.y,vM.y-lo))*side;
    vec3 dark=uSkin*vec3(.30,.16,.2), deep=vec3(.035,.006,.016), c=mix(dark,deep,smoothstep(.03,.2,op));
    float th=.34*smoothstep(.12,.45,op); c=mix(c,vec3(.80,.78,.86),smoothstep(-aa,aa,vM.y-(up-th))*smoothstep(.12,.3,op)*smoothstep(1.,.8,abs(x)));
    c=mix(c,vec3(.42,.07,.12),smoothstep(-aa*2.,aa*2.,(lo+.42*op)-vM.y-abs(x)*.12)*smoothstep(.3,.6,op));
    float lb=lo-vM.y, lip=smoothstep(0.,.12,lb)*smoothstep(.5,.2,lb)*smoothstep(1.,.45,abs(x)), sh=smoothstep(.25,.5,lb)*smoothstep(.95,.5,lb)*smoothstep(.95,.3,abs(x));
    vec3 o=mix(uSkin*.62,uSkin*vec3(1.22,1.08,1.08),step(sh*.9,lip)); float a=max(in_,max(lip*.42,sh*.28)*(1.-in_)); diffuseColor.rgb=mix(o,c,in_); diffuseColor.a*=a; if(a<.004) discard; }`,
};
function mouthMesh(model, skin) {
  const f = raw(model).face, n = f.length / 6, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), I = []; const my = model === 'simon' ? 19.05 : 18.55;
  for (let i = 0; i < n; i++) { for (let a = 0; a < 3; a++) { N[i * 3 + a] = f[i * 6 + 3 + a]; P[i * 3 + a] = f[i * 6 + a] - PIV.head[a] + f[i * 6 + 3 + a] * .035; } U[i * 2] = f[i * 6]; U[i * 2 + 1] = f[i * 6 + 1] - my; }
  for (let r = 0; r < 14; r++) for (let q = 0; q < 24; q++) { const a = r * 25 + q; I.push(a, a + 1, a + 26, a, a + 26, a + 25); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('fuv', new THREE.BufferAttribute(U, 2)); g.setIndex(I);
  const u = { uM: { value: new THREE.Vector4(0, 1, 0, 0) }, uSkin: { value: new THREE.Color(skin) } };
  const m = new THREE.Mesh(g, mat({ char: 1, roughness: .5, transparent: true, depthWrite: false, u }, MOUTH)); m.renderOrder = 2; m.userData.u = u; return m;
}
// ---- who is on board -------------------------------------------------------------------------
export const LOOK = {
  mara: { m: 'mara', skin: '#e0b09a', hair: '#231a26', shirt: '#ffc94d', legs: '#2b2f7a' },
  noor: { m: 'flowers', skin: '#a8755c', hair: '#1c1620', shirt: '#13b894', apron: '#251c5e', legs: '#251c5e', hide: ['extra', 'brow2'], brows: 'mara', crew: true },
  simon: { m: 'simon', skin: '#d6a084', hair: '#46301f', shirt: '#c9cfe6', legs: '#2a2d49', hide: ['band', 'apron'] },
  luca: { m: 'luca', skin: '#dba88c', shirt: '#2f9a68', legs: '#c9ac74', hair: '#8f35a8' },
  theo: { m: 'oldman', skin: '#c98f74', hair: '#cfd0dc', shirt: '#6f86c9', legs: '#3a3357', add: [['grey', 'specs']], bow: true },
  hood: { m: 'hood', skin: '#d3a68f', shirt: '#2c2a66', hair: '#2c2a66', legs: '#15131f' },
  laptop: { m: 'curls', skin: '#e3b7a2', shirt: '#f29ac0', legs: '#40647c' },
  p1: { m: 'longhair', skin: '#d6a084', shirt: '#b4a9f2', legs: '#5d3a72' }, p2: { m: 'grey', skin: '#8a5a43', shirt: '#e8663a', legs: '#6d6a80' },
  p3: { m: 'glasses', skin: '#e0b8a6', shirt: '#3fb7c4', legs: '#23203c', hide: ['band'] }, p4: { m: 'hijab', skin: '#9a6a50', hair: '#3f7fd1', shirt: '#dfe3f5', legs: '#2a2d5a', hide: ['specs'] },
  p5: { m: 'spiky', skin: '#a87b66', hair: '#15141c', shirt: '#7e86a8', legs: '#1c1b30', hide: ['band'] }, p6: { m: 'bald', skin: '#e2b096', shirt: '#b3414f', legs: '#262343', hide: ['band'] },
  p7: { m: 'mara', skin: '#7f5641', hair: '#120f14', shirt: '#ef7fa0', legs: '#3a2f55' }, p8: { m: 'luca', skin: '#e6b99f', hair: '#c9903e', shirt: '#4b57b8', legs: '#2a2740' },
  p9: { m: 'longhair', skin: '#e8bda6', hair: '#c47a3a', shirt: '#2f8f8b', legs: '#2b2850' }, p10: { m: 'spiky', skin: '#d9a88d', hair: '#6b4326', shirt: '#d8b34f', legs: '#33304f', hide: ['band'] },
  p11: { m: 'grey', skin: '#dba990', hair: '#8d8fa3', shirt: '#4a7f5e', legs: '#3d3a52' }, p12: { m: 'curls', skin: '#7a4f3c', hair: '#1d1418', shirt: '#9f7bff', legs: '#2c2a50' },
};
const HEADP = ['head', 'nose', 'hair', 'beard', 'moustache', 'band', 'specs', 'extra'], BODYP = ['legs', 'shirt', 'apron'];
const SKINP = { head: 1, nose: 1, handL: 1, handR: 1 }, HAIRP = { hair: 1, beard: 1, browL: 1, browR: 1, brow2: 1, moustache: 1 };

export class Actor {
  constructor(who, { lite = false, stand = false, look } = {}) {
    const L = this.look = { ...LOOK[who], ...look }, P = raw(L.m).parts, hide = new Set(L.hide || []); this.who = who; this.lite = lite; const mt = actorMaterials();
    const colour = (p, h) => SKINP[p] ? L.skin : HAIRP[p] && L.hair ? L.hair : p === 'shirt' && L.shirt ? L.shirt : p === 'legs' && L.legs ? L.legs : p === 'apron' && L.apron ? L.apron : p === 'specs' ? '#15131c' : p.startsWith('eye') ? '#08060c' : '#' + h;
    const has = p => P[p] && !hide.has(p), deform = null; if (stand) hide.add('legs');
    this.root = new THREE.Group(); this.root.name = who; const s = this.s = new THREE.Group(); s.scale.setScalar(K); this.root.add(s);
    this.body = new THREE.Group(); this.body.position.set(...PIV.body); s.add(this.body);
    this.head = new THREE.Group(); s.add(this.head); this.hL = new THREE.Group(); this.hR = new THREE.Group(); s.add(this.hL, this.hR);
    const mesh = (g, m, par, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; par.add(o); return o; };
    const bl = BODYP.filter(has).map(p => [L.m, p]), hl = HEADP.filter(has).map(p => [L.m, p]).concat(L.add || []);
    if (lite) hl.push(...['browL', 'browR', 'brow2'].filter(has).map(p => [L.m, p]));
    mesh(build(bl, colour, PIV.body, deform), mt.skin, this.body); mesh(build(hl, colour, PIV.head), mt.skin, this.head);
    if (stand) this.gown(L.legs); if (L.crew) this.crew(mt); if (L.bow) this.bow(mt);
    for (const [n, h] of [['handL', this.hL], ['handR', this.hR]]) { const c = P[n][5]; h.userData.c = c; mesh(lite ? build([[L.m, n]], colour, c) : subdivide(build([[L.m, n]], colour, c), 2), mt.skin, h); }
    this.eyes = ['eyeL', 'eyeR'].map(n => { const c = P[n][5], o = mesh(build([[L.m, n]], colour, c), mt.eye, this.head, false); o.userData.c = c; return o; });
    const bm = L.brows || L.m, BP = raw(bm).parts; this.brows = lite ? [] : ['browL', 'browR', 'brow2'].filter(p => BP[p] && !hide.has(p)).map(n => { const c = BP[n][5], o = mesh(build([[bm, n]], colour, c), mt.skin, this.head, false); o.userData.c = c; o.userData.side = n === 'browL' ? 1 : n === 'browR' ? -1 : 0; return o; });
    this.mouth = mouthMesh(L.m, L.skin); this.head.add(this.mouth);
    this.p = {}; this.pose({});
  }
  gown(c) {   // standing figures: a long slim lower body with shoes, drawn down to the floor (y = -FLOOR)
    const g = new THREE.LatheGeometry([[0, -8.6], [2.6, -8.6], [3.15, -8.45], [3.3, -8.1], [3.22, -7], [3.0, -4], [3.05, -1], [3.35, 1.6], [3.55, 3.4], [3.5, 4.6], [3.2, 5.2]].map(p => new THREE.Vector2(...p)), 48);
    const o = new THREE.Mesh(g, mat({ char: 1, color: c, roughness: .7 })); o.castShadow = o.receiveShadow = true; this.body.add(o); this.skirt = o; const h = new THREE.Mesh(new THREE.TorusGeometry(3.27, .1, 8, 48), mat({ char: 1, color: '#17ffc0', roughness: .5 })); h.rotation.x = Math.PI / 2; h.position.y = -7.55; this.body.add(h);
    for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(1.15, 18, 12), mat({ char: 1, color: '#15102e', roughness: .3 })); f.scale.set(.85, .55, 1.5); f.position.set(s * 1.35, -8.75, 1.5); f.castShadow = true; this.body.add(f); }
  }
  crew(mt) {   // uniform: pillbox hat, scarf, mint piping and wings
    const col = (c) => mat({ char: 1, color: c, roughness: .55 }), add = (g, m, x, y, z, par, rx = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; par.add(o); return o; };
    const hat = new THREE.LatheGeometry([[0, 2.1], [2.6, 2.05], [3.25, 1.75], [3.45, 1.1], [3.5, 0], [3.3, -.35], [0, -.4]].map(p => new THREE.Vector2(...p)), 40);
    add(hat, col('#251c5e'), .9, 14.3, -.9, this.head, -.16, -.2); add(new THREE.TorusGeometry(3.52, .2, 10, 48), col('#17ffc0'), .98, 14.68, -.96, this.head, Math.PI / 2 - .16, 0).rotation.y = -.2;
    add(new THREE.TorusGeometry(2.05, .62, 12, 32), col('#ff2d87'), 0, 9.15, .1, this.body, Math.PI / 2 + .12);
    const k = add(new THREE.SphereGeometry(.85, 16, 12), col('#ff2d87'), .5, 8.7, 2.5, this.body); k.scale.set(1, .8, .7);
    for (const [r, x] of [[.35, .9], [-.5, .15]]) { const f = add(new THREE.ConeGeometry(.8, 2.6, 14), col('#ff2d87'), x, 7.4, 3.1, this.body, .5, r); f.scale.z = .35; }
    const w = add(new THREE.CapsuleGeometry(.18, 1.5, 4, 10), mat({ char: 1, color: '#ffcf4a', roughness: .3, metalness: .4 }), -2.3, 7.2, 3.55, this.body, 0, Math.PI / 2 - .1); w.rotation.y = -.5;
  }
  bow() { const m = mat({ char: 1, color: '#ff2d87', roughness: .5 }); for (const s of [-1, 1]) { const o = new THREE.Mesh(new THREE.ConeGeometry(.75, 1.5, 16), m); o.scale.z = .6; o.position.set(s * .75, 8.55, 2.6); o.rotation.set(.35, 0, s * Math.PI / 2); this.body.add(o); } const k = new THREE.Mesh(new THREE.SphereGeometry(.42, 14, 10), m); k.position.set(0, 8.6, 2.75); this.body.add(k); }
  // every value is optional; units are model units (12.6 = height of the head) and radians
  pose(o) {
    const p = { lean: 0, turn: 0, roll: 0, up: 0, yaw: 0, pitch: 0, tilt: 0, gx: 0, gy: 0, blink: 0, squint: 0, brow: 0, worry: 0, open: 0, wide: 1, smile: .15, skew: 0, hx: 0, hz: 0, L: null, R: null, ...o }; this.p = p;
    const b = this.body, h = this.head; b.position.set(PIV.body[0], PIV.body[1] + p.up, PIV.body[2]); b.rotation.set(p.lean, p.turn, p.roll, 'YXZ');
    const n = new THREE.Vector3(0, PIV.head[1] - PIV.body[1], 0).applyEuler(b.rotation).add(b.position); h.position.set(n.x + p.hx, n.y, n.z + p.hz); h.rotation.set(p.pitch, p.yaw, p.tilt, 'YXZ');
    for (const e of this.eyes) { const c = e.userData.c; e.position.set(c[0] + p.gx * .5, c[1] - PIV.head[1] + p.gy * .45, c[2] - Math.abs(p.gx) * .06 + (p.gx * Math.sign(c[0]) > 0 ? -p.gx * Math.sign(c[0]) * .22 : .03)); e.scale.y = Math.max(.1, 1 - Math.max(p.blink, p.squint * .55)); }
    for (const w of this.brows) { const c = w.userData.c, s = w.userData.side; w.position.set(c[0], c[1] - PIV.head[1] + p.brow * .7 - p.blink * .12, c[2] - p.brow * .12); w.rotation.z = -p.worry * .38 * s; }
    this.mouth.userData.u.uM.value.set(p.open, p.wide, p.smile, p.skew);
    for (const [g, q] of [[this.hL, p.L], [this.hR, p.R]]) { const c = g.userData.c, d = new THREE.Vector3(c[0], c[1] - 5, c[2]).applyEuler(b.rotation).add(b.position); if (q) { g.position.set(q[0], q[1], q[2]); g.rotation.set(q[3] || 0, q[4] || 0, q[5] || 0); } else { g.position.copy(d); g.rotation.copy(b.rotation); } }
    return this;
  }
  // world position of the face, used for cameras and hotspots
  face(v = new THREE.Vector3()) { return this.head.localToWorld(v.set(0, 6.3, 5.6)); }
}
// breathing, blinking and tiny movements as a pure function of time
export function idle(t, seed = 0, k = 1) {
  const b = Math.sin(t * 1.35 + seed * 2.1), c = (t + seed * 1.7) % (3.1 + (seed % 5) * .43), bl = c < .13 ? Math.sin(c / .13 * Math.PI) : 0;
  return { up: b * .07 * k, lean: b * .008 * k, yaw: noise(t * .23, seed) * .1 * k, pitch: noise(t * .19, seed + 9) * .05 * k, tilt: noise(t * .16, seed + 4) * .05 * k, blink: bl, gx: noise(t * .5, seed + 2) * .25 * k };
}
export const add = (a, b) => { const o = { ...a }; for (const k in b) o[k] = typeof b[k] === 'number' ? (o[k] || 0) + b[k] : b[k]; return o; };
export const mix = (a, b, t) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k], y = b[k]; o[k] = Array.isArray(x) && Array.isArray(y) ? Array.from({ length: 6 }, (_, i) => lerp(x[i] || 0, y[i] || 0, t)) : Array.isArray(x) || Array.isArray(y) ? (t < .5 ? x : y) : lerp(x ?? (k === 'wide' ? 1 : 0), y ?? (k === 'wide' ? 1 : 0), t); } return o; };
