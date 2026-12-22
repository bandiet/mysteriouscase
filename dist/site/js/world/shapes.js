// Small modelling kit: rounded boxes, extruded profiles, and bags that merge many parts into one mesh.
import { THREE, mat } from '../engine/gfx.js';
const V = THREE.Vector3;
export function smoothNormals(g) {     // average normals of vertices that share a position
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, m = new Map();
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`; let a = m.get(k); if (!a) m.set(k, a = { v: new V(), i: [] }); a.v.x += n.getX(i); a.v.y += n.getY(i); a.v.z += n.getZ(i); a.i.push(i); }
  for (const a of m.values()) { a.v.normalize(); for (const i of a.i) n.setXYZ(i, a.v.x, a.v.y, a.v.z); } return g;
}
export function rbox(w, h, d, r = .05, n = 4, f = 1, deform) {
  r = Math.min(r, w / 2, h / 2, d / 2); const N = 2 * n + f, g = new THREE.BoxGeometry(1, 1, 1, N, N, N), p = g.attributes.position, nn = g.attributes.normal, H = [w / 2, h / 2, d / 2], a = new V(), c = new V();
  const map = (v, half) => { const i = Math.round((v + .5) * N), q = r * (1 - Math.cos(Math.min(i, N - i, n) / n * Math.PI / 2)) * 1.0, k = r * Math.min(i, N - i, n) / n; if (i <= n) return -half + (k * .5 + q * .5); if (i >= N - n) return half - (k * .5 + q * .5); return -(half - r) + 2 * (half - r) * (i - n) / f; };
  for (let i = 0; i < p.count; i++) {
    a.set(map(p.getX(i), H[0]), map(p.getY(i), H[1]), map(p.getZ(i), H[2])); c.set(Math.max(-H[0] + r, Math.min(H[0] - r, a.x)), Math.max(-H[1] + r, Math.min(H[1] - r, a.y)), Math.max(-H[2] + r, Math.min(H[2] - r, a.z)));
    const q = a.clone().sub(c); if (q.lengthSq() > 1e-12) { q.normalize(); nn.setXYZ(i, q.x, q.y, q.z); a.copy(c).addScaledVector(q, r); } if (deform) deform(a); p.setXYZ(i, a.x, a.y, a.z);
  }
  g.deleteAttribute('uv'); g.clearGroups(); if (deform) smoothNormals(g); return g;
}
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export function curve(pts, n = 6) { const o = [], P = i => pts[Math.max(0, Math.min(pts.length - 1, i))]; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) o.push([0, 1].map(a => cr(P(i - 1)[a], P(i)[a], P(i + 1)[a], P(i + 2)[a], k / n))); o.push(pts[pts.length - 1]); return o; }
// extrudes an (x,y) profile along z; flip turns the visible side
export function extrude(pts, z0, z1, { flip = false, seg = 1 } = {}) {
  const P = [], N = [], U = [], I = [], n = pts.length; let L = 0; const s = flip ? -1 : 1;
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; if (i) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); for (let k = 0; k <= seg; k++) { P.push(pts[i][0], pts[i][1], z0 + (z1 - z0) * k / seg); N.push(-dy / l * s, dx / l * s, 0); U.push(L, k / seg); } }
  const w = seg + 1; for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const a = i * w + k, b = a + 1, c = a + w, d = c + 1; flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
export const rrect = (w, h, r, n = 8) => { const o = []; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * Math.PI / 2; o.push([sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r]); } return o; };
// loft through rounded rectangles: rings = [[w,h,r,depth],...], in the x/y plane, depth along z
export function loft(rings, n = 8, cap = false) {
  const P = [], I = [], m = (n + 1) * 4; for (const [w, h, r, d] of rings) for (const [x, y] of rrect(w, h, r, n)) P.push(x, y, d);
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < m; i++) { const a = k * m + i, b = k * m + (i + 1) % m, c = a + m, d = b + m; I.push(a, b, d, a, d, c); }
  if (cap) { const o = (rings.length - 1) * m, c = P.length / 3; P.push(0, 0, rings[rings.length - 1][3]); for (let i = 0; i < m; i++) I.push(o + i, o + (i + 1) % m, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return smoothNormals(g);
}
export function plate(w, h, r, n = 8) { const o = rrect(w, h, r, n), P = [0, 0, 0], U = [.5, .5], I = []; o.forEach(([x, y], i) => { P.push(x, y, 0); U.push(x / w + .5, y / h + .5); I.push(0, i + 1, (i + 1) % o.length + 1); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 2 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }
// like plate(), but with rows of points so that it can follow a curved wall
export function plateGrid(w, h, r, ny = 14) { const P = [], U = [], N = [], I = []; for (let k = 0; k <= ny; k++) { const y = -h / 2 + h * k / ny, d = Math.max(0, Math.abs(y) - (h / 2 - r)), x = w / 2 - r + Math.sqrt(Math.max(0, r * r - d * d)); for (const s of [-1, 0, 1]) { P.push(s * x, y, 0); N.push(0, 0, 1); U.push(s * x / w + .5, k / ny); } if (k) for (let q = 0; q < 2; q++) { const a = (k - 1) * 3 + q; I.push(a, a + 1, a + 4, a, a + 4, a + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new V();
export const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), Array.isArray(s) ? new V(...s) : new V(s, s, s));
export class Bag {
  constructor() { this.l = []; }
  add(g, color, m, k = 1) { const c = new THREE.Color(color).multiplyScalar(k); this.l.push([g, c, m || new THREE.Matrix4()]); return this; }
  box(w, h, d, r, color, x, y, z, rx = 0, ry = 0, rz = 0, k = 1) { return this.add(rbox(w, h, d, r, r > .03 ? 3 : 2), color, M4(x, y, z, rx, ry, rz), k); }
  geo() {
    let nv = 0, ni = 0; for (const [g] of this.l) { nv += g.attributes.position.count; ni += g.index.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, i = 0; const a = new V(), nm = new THREE.Matrix3();
    for (const [g, c, m] of this.l) { const p = g.attributes.position, n = g.attributes.normal; nm.getNormalMatrix(m); const fl = m.determinant() < 0;
      for (let k = 0; k < p.count; k++) { const o = (v + k) * 3; a.fromBufferAttribute(p, k).applyMatrix4(m); P[o] = a.x; P[o + 1] = a.y; P[o + 2] = a.z; a.fromBufferAttribute(n, k).applyMatrix3(nm).normalize(); N[o] = a.x; N[o + 1] = a.y; N[o + 2] = a.z; C[o] = c.r; C[o + 1] = c.g; C[o + 2] = c.b; }
      const x = g.index; for (let k = 0; k < x.count; k += 3) { I[i + k] = x.getX(k) + v; I[i + k + 1] = x.getX(k + (fl ? 2 : 1)) + v; I[i + k + 2] = x.getX(k + (fl ? 1 : 2)) + v; } v += p.count; i += x.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
  }
  mesh(m, { cast = true, receive = true } = {}) { const o = new THREE.Mesh(this.geo(), m); o.castShadow = cast; o.receiveShadow = receive; return o; }
  inst(m, list, { cast = true } = {}) { const o = new THREE.InstancedMesh(this.geo(), m, list.length); list.forEach((q, i) => o.setMatrixAt(i, q)); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; return o; }
}
export const cyl = (r0, r1, h, n = 24) => { const g = new THREE.CylinderGeometry(r0, r1, h, n); g.deleteAttribute('uv'); g.clearGroups(); return g; };
export const ball = (r, n = 18) => { const g = new THREE.SphereGeometry(r, n, Math.ceil(n * .7)); g.deleteAttribute('uv'); return g; };
export const torus = (R, r, n = 28, k = 10) => { const g = new THREE.TorusGeometry(R, r, k, n); g.deleteAttribute('uv'); return g; };
let MT; export const plastics = () => MT ||= { matte: mat({ vertexColors: true, roughness: .86 }), satin: mat({ vertexColors: true, roughness: .5 }), gloss: mat({ vertexColors: true, roughness: .24 }), metal: mat({ vertexColors: true, roughness: .34, metalness: .65, envMapIntensity: 1.1 }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };

// body of revolution along z with a moving centre: rings = [[z, radius, dy], ...]
export function mergeRings(rings, cy = 0, n = 64) {
  const P = [], N = [], I = [], m = n + 1; rings.forEach(([z, r, dy], i) => { const a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)], dz = b[0] - a[0] || 1, sl = -(b[1] - a[1]) / dz, l = Math.hypot(1, sl); for (let k = 0; k <= n; k++) { const w = k / n * Math.PI * 2, c = Math.cos(w), s = Math.sin(w); P.push(c * r, cy + dy + s * r, z); N.push(c / l, s / l, sl / l); } if (i) for (let k = 0; k < n; k++) { const q = (i - 1) * m + k; I.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
