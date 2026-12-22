// The cabin of flight NB 417. Everything is modelled here in code: no external 3D files.
// x: left (-) to right (+), y: up, nose of the plane points to -z. Row 10 is at z = 0.
import { THREE, mat, patch, rng, LU, lerp, clamp } from '../engine/gfx.js';
import { rbox, curve, extrude, loft, plate, plateGrid, smoothNormals, Bag, M4, cyl, ball, torus, plastics, rrect } from './shapes.js';
import { SKY, SKYGL } from './sky.js';

export const PITCH = 1.25, ROWS = [10, 11, 12, 14, 15, 16, 17, 18, 19, 20], SX = { A: -1.66, C: -.86, D: .86, F: 1.66 };
export const rowZ = r => ROWS.indexOf(+r) * PITCH;
export const seat = s => { const l = s.slice(-1); return new THREE.Vector3(SX[l], 0, rowZ(parseInt(s))); };
export const GZ = -3.95, Z0 = -1.0, Z1 = 12.1, RZ = 14.0, SIT = .165;       // SIT: height offset of a seated character
const WALL = curve([[2.0, 0], [2.13, .22], [2.235, .7], [2.265, 1.1], [2.225, 1.45], [2.11, 1.74], [2.02, 1.84]]);
const wallX = y => { for (let i = 1; i < WALL.length; i++) if (WALL[i][1] >= y) { const a = WALL[i - 1], b = WALL[i]; return lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])); } return 2.02; };
const DOOR = curve([[1.24, 1.765], [1.11, 1.772], [1.015, 1.835], [.972, 1.96], [.985, 2.09], [1.06, 2.2], [1.2, 2.25]]);
const COVE = curve([[1.2, 2.25], [1.33, 2.265], [1.38, 2.32], [1.32, 2.38]]), CEIL = curve([[1.32, 2.375], [1.12, 2.43], [.72, 2.495], [0, 2.515], [-.72, 2.495], [-1.12, 2.43], [-1.32, 2.375]]);
const mir = p => p.map(([x, y]) => [-x, y]);

export function canvasTex(w, h, draw, o = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = o.mip !== false; t.minFilter = o.mip === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.redraw = d => { g.clearRect(0, 0, w, h); (d || draw)(g, w, h); t.needsUpdate = true; }; return t; }
export const FONT = '"Segoe UI Variable Text","Segoe UI",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif';

const FLOOR = { key: 'floor', color: `{ vec2 p=vWP.xz; vec2 q=vec2(p.x+.0,mod(p.y+.6,2.5)-1.25); float r=min(length(q-vec2(.9,-.35)),length(q-vec2(-.95,.55))); float s=r*8.5, f=abs(fract(s)-.5), w=fwidth(s);
  float ln=smoothstep(.09+w,.09,f)*smoothstep(7.2,2.,s)*smoothstep(.6,.2,w); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.075,.36),ln*.85); float n=fract(sin(dot(floor(p*220.),vec2(12.9,78.2)))*43758.5); diffuseColor.rgb*=.86+.28*n*(1.-clamp(fwidth(p.x)*160.,0.,1.)); }` };
const PANEL = { key: 'panel', color: `{ float z=mod(vWP.z+.3125,.625)-.3125, w=fwidth(vWP.z); float l=1.-smoothstep(.003,.006+w,abs(z)); diffuseColor.rgb*=1.-.55*l*smoothstep(.12,.0,w); }` };
const PANELB = { key: 'panelb', color: `{ float z=mod(vWP.z+.625,1.25)-.625, w=fwidth(vWP.z); float l=1.-smoothstep(.004,.008+w,abs(z)); diffuseColor.rgb*=1.-.5*l*smoothstep(.12,.0,w); }` };

function seatMeshes(list) {
  const P = plastics(), fab = new Bag(), sh = new Bag(), so = new Bag(), hd = new Bag(); const F = '#38307c', F2 = '#2a2266', SH = '#5a5390', TR = '#6d66a6';
  const bend = a => { a.z -= Math.pow(Math.abs(a.x) / .34, 3) * .035; a.x *= 1 - .06 * clamp((a.y - .1) / .4); };
  fab.add(rbox(.66, .2, .68, .085, 4, 4, a => { a.y -= a.x * a.x * .10 * -1; a.y += (a.z < -.2 ? .012 : 0); }), F, M4(0, .30, -.06));
  fab.add(rbox(.68, .86, .17, .08, 4, 5, bend), F, M4(0, .80, .315, .13));
  fab.add(rbox(.30, .60, .03, .014, 2), F2, M4(0, .80, .235, .13)); for (const s of [-1, 1]) fab.add(rbox(.012, .62, .02, .005, 1), '#7b5cff', M4(s * .165, .80, .232, .13));
  fab.add(rbox(.62, .30, .17, .075, 4, 5, a => { a.z -= Math.pow(Math.abs(a.x) / .31, 2) * .075; }), F, M4(0, 1.255, .385, .13));
  hd.add(rbox(.47, .225, .03, .014, 3, 5, a => { a.z -= Math.pow(Math.abs(a.x) / .31, 2) * .075; }), '#c9c1f5', M4(0, 1.27, .296, .13)); hd.add(rbox(.475, .022, .032, .008, 2, 5, a => { a.z -= Math.pow(Math.abs(a.x) / .31, 2) * .075; }), '#17ffc0', M4(0, 1.178, .283, .13));
  sh.add(rbox(.71, 1.02, .07, .034, 3, 4, a => { a.x *= 1 - .08 * clamp((a.y + .1) / .6); a.z -= Math.pow(Math.abs(a.x) / .35, 4) * .05; }), SH, M4(0, .79, .435, .13));
  sh.add(rbox(.74, .10, .60, .045, 3), '#3d376e', M4(0, .185, -.03)); for (const x of [-.25, .25]) { sh.box(.05, .16, .46, .015, '#2c2750', x, .08, .02); }
  sh.add(rbox(.50, .275, .026, .012, 2), TR, M4(0, .835, .487, .13)); sh.add(rbox(.075, .03, .03, .01, 2), '#a9a2d6', M4(0, .985, .515, .13)); sh.add(rbox(.42, .19, .008, .004, 1), '#625b9b', M4(0, .825, .5015, .13));
  sh.add(rbox(.40, .245, .03, .014, 2), '#15122b', M4(0, 1.135, .533, .13)); sh.box(.052, .03, .014, .005, '#0c0a1c', .15, 1.0, .53, .13);
  for (const s of [-1, 1]) { sh.add(rbox(.075, .05, .46, .024, 3), '#433c7c', M4(s * .40, .60, .02, .03)); sh.box(.045, .30, .10, .02, '#352f66', s * .40, .44, .16); }
  so.add(rbox(.56, .20, .045, .02, 3), '#1c1650', M4(0, .50, .475, .16)); so.add(rbox(.565, .014, .05, .006, 1), '#7b5cff', M4(0, .60, .492, .16));
  const t = list.map(s => { const p = seat(s); return M4(p.x, 0, p.z); });
  const o = [fab.inst(P.matte, t), sh.inst(P.satin, t), so.inst(P.matte, t), hd.inst(P.matte, t)]; return o;
}

export class Cabin {
  constructor({ light = false, film = false } = {}) {
    const S = this.scene = new THREE.Scene(), P = plastics(), R = rng(7); this.light = light; this.t = 0;
    const seats = this.seats = ROWS.flatMap(r => ['A', 'C', 'D', 'F'].map(l => r + l));
    // ---- hull ----
    const skin = mat({ color: '#8580b4', roughness: .52, side: THREE.FrontSide }, PANEL), ceilM = mat({ color: '#9a94c8', roughness: .62 }, PANELB), floorM = mat({ color: '#19124a', roughness: .9 }, FLOOR);
    const add = (g, m, r = true) => { const o = new THREE.Mesh(g, m); o.receiveShadow = r; S.add(o); return o; };
    add(extrude(WALL, GZ, RZ, { seg: 1 }), skin); add(extrude(mir(WALL), GZ, RZ, { flip: true }), skin);
    add(extrude(CEIL, GZ, RZ), ceilM); const fl = add(extrude([[2.0, 0], [-2.0, 0]], GZ, RZ, { flip: true }), floorM); fl.geometry.computeVertexNormals(); const fn = fl.geometry.attributes.normal; for (let i = 0; i < fn.count; i++) fn.setXYZ(i, 0, 1, 0);
    const psuM = mat({ color: '#77719f', roughness: .5 }, PANELB); add(extrude([[2.02, 1.84], [1.24, 1.765]], Z0, Z1), psuM); add(extrude([[-2.02, 1.84], [-1.24, 1.765]], Z0, Z1, { flip: true }), psuM);
    add(extrude(COVE, Z0, Z1), ceilM); add(extrude(mir(COVE), Z0, Z1, { flip: true }), ceilM);
    // ---- lockers ----
    const binM = mat({ color: '#9b95cb', roughness: .36, side: THREE.DoubleSide }), dark = mat({ color: '#17132f', roughness: .8 }), dg = extrude(DOOR, -PITCH / 2 + .007, PITCH / 2 - .007);
    const dl = [], dr = []; for (const r of ROWS) { const z = rowZ(r); dl.push([r, z]); dr.push([r, z]); }
    const right = new THREE.InstancedMesh(dg, binM, 10), left = new THREE.InstancedMesh(dg, binM, 9); let k = 0; dr.forEach(([, z], i) => right.setMatrixAt(i, M4(0, 0, z))); dl.forEach(([r, z]) => { if (r !== 15) left.setMatrixAt(k++, M4(0, 0, z, 0, 0, 0, [-1, 1, 1])); });
    left.frustumCulled = right.frustumCulled = false; S.add(right, left);
    const inner = DOOR.map(([x, y]) => [x + .025, y + .006]); add(extrude(inner, Z0, Z1), dark); const z15 = rowZ(15); add(extrude(mir(inner), Z0, z15 - PITCH / 2, { flip: true }), dark); add(extrude(mir(inner), z15 + PITCH / 2, Z1, { flip: true }), dark);
    const hb = new Bag(); hb.box(.018, .03, .19, .008, '#4a4477', 0, 0, 0); const hp = []; for (const r of ROWS) for (const s of [-1, 1]) if (!(r === 15 && s < 0)) hp.push(M4(s * 1.012, 1.835, rowZ(r), 0, 0, s * -.5)); S.add(hb.inst(P.satin, hp, { cast: false }));
    const open = this.locker = new THREE.Group(); open.position.set(-1.2, 2.25, z15); S.add(open); const dm = new THREE.Mesh(dg.clone().applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1)), binM); dm.geometry.index.array.reverse(); dm.position.set(1.2, -2.25, 0); dm.castShadow = true; const hh = new THREE.Mesh(new Bag().box(.018, .03, .19, .008, '#4a4477', 0, 0, 0).geo(), P.satin); hh.position.set(1.2 - 1.012, 1.835 - 2.25, 0); hh.rotation.z = .5; open.add(dm, hh);
    const bin = new Bag(); bin.box(.98, .02, 1.22, .008, '#55508a', -1.56, 1.80, z15); bin.box(.02, .46, 1.22, .008, '#3a3566', -2.03, 2.02, z15); bin.box(.9, .02, 1.22, .008, '#3a3566', -1.6, 2.26, z15); for (const s of [-1, 1]) bin.box(.95, .47, .015, .005, '#443f75', -1.55, 2.02, z15 + s * .612); S.add(bin.mesh(P.satin, { cast: false }));
    // ---- light strips (glow) ----
    this.leds = { bin: new THREE.MeshBasicMaterial(), cove: new THREE.MeshBasicMaterial(), aisle: new THREE.MeshBasicMaterial() };
    for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.BoxGeometry(.028, .012, Z1 - Z0), this.leds.bin); a.position.set(s * 1.155, 1.765, (Z0 + Z1) / 2); const b = new THREE.Mesh(new THREE.BoxGeometry(.02, .02, Z1 - Z0), this.leds.cove); b.position.set(s * 1.30, 2.285, (Z0 + Z1) / 2); S.add(a, b); }
    const al = new THREE.InstancedMesh(new THREE.BoxGeometry(.016, .012, .30), this.leds.aisle, 64); let ai = 0; for (const s of [-1, 1]) for (let i = 0; i < 32; i++) al.setMatrixAt(ai++, M4(s * .475, .008, Z0 + .2 + i * .41)); al.frustumCulled = false; S.add(al);
    // ---- windows ----
    const wz = []; for (let z = -.62; z < 12; z += .625) wz.push(z); const follow = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + wallX(1.17) - wallX(1.17 + p.getY(i))); return g; };
    const fr = smoothNormals(follow(loft([[.45, .62, .20, -.004], [.445, .615, .198, .016], [.425, .595, .188, .034], [.395, .565, .175, .040], [.36, .53, .16, .034], [.325, .492, .148, .012], [.31, .475, .142, .004]], 8)));
    const wm = [], pm = []; const sh = new Float32Array(wz.length * 2); wz.forEach((z, i) => { for (const s of [-1, 1]) { const x = s * (wallX(1.17) + .002), y = 1.17; wm.push(M4(x, y, z, 0, -s * Math.PI / 2, 0)); pm.push(M4(x - s * .007, y, z, 0, -s * Math.PI / 2, 0)); } });
    const F = new THREE.InstancedMesh(fr, mat({ color: '#a7a1d2', roughness: .42 }), wm.length); wm.forEach((m, i) => F.setMatrixAt(i, m)); F.frustumCulled = false; S.add(F);
    for (let i = 0; i < sh.length; i++) { const q = R(); sh[i] = q < .30 ? 1 : q < .5 ? .35 + R() * .3 : 0; } const wi = (s, z) => wz.reduce((b, v, i) => Math.abs(v - z) < Math.abs(wz[b] - z) ? i : b, 0) * 2 + (s > 0 ? 1 : 0);
    for (const z of [rowZ(16), rowZ(16) - .5, rowZ(16) + .5, rowZ(17), rowZ(14)]) sh[wi(-1, z)] = 0; sh[wi(1, rowZ(11))] = 0; sh[wi(1, rowZ(19))] = 0; sh[wi(1, rowZ(17))] = .6;
    const pg = follow(plateGrid(.318, .485, .146)); pg.setAttribute('shade', new THREE.InstancedBufferAttribute(sh, 1)); this.shades = pg.attributes.shade;
    this.glass = new THREE.ShaderMaterial({ uniforms: { ...SKY, uTC: LU.uTC, uAmbT: LU.uAmbT }, vertexShader: `attribute float shade; varying vec3 vW; varying vec2 vU; varying float vS; void main(){ vU=uv; vS=shade; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec3 vW; varying vec2 vU; varying float vS; uniform vec3 uTC[4],uAmbT; uniform vec4 uRefl; uniform vec3 uReflC; ${SKYGL}
      void main(){ vec3 rd=normalize(vW-cameraPosition); vec3 c=banks(vW,rd)*1.15; vec3 n=vec3(-sign(vW.x),0.,0.); float fr=.05+.6*pow(1.-abs(dot(rd,n)),4.);
        vec3 rr=reflect(rd,n); c+=(uTC[0]*.10+uTC[2]*.08)*fr*smoothstep(-.4,.5,rr.y)+uAmbT*fr*.6; if(uRefl.w>0.){ vec3 q=normalize(uRefl.xyz-vW); c+=uReflC*uRefl.w*fr*pow(max(dot(q,rr),0.),90.); }
        c+=vec3(.12,.3,1.)*uBlue*(.6+.4*rd.y); float sh=step(1.-vS,vU.y)*step(.01,vS); float e=smoothstep(.0,.03,abs(vU.y-(1.-vS))); vec3 sc=vec3(.25,.235,.40)*(uAmbT*2.6+(uTC[0]+uTC[2])*.045)*(.75+.25*e)*(.94+.06*sin(vU.y*150.)); c=mix(c,sc,sh); vec2 b=abs(vU-.5)*2.; c*=1.-.45*smoothstep(.82,1.,max(b.x,b.y)); gl_FragColor=vec4(c,1.); }` });
    const G = new THREE.InstancedMesh(pg, this.glass, pm.length); pm.forEach((m, i) => G.setMatrixAt(i, m)); G.frustumCulled = false; S.add(G);
    // ---- seats, screens, pocket cards ----
    this.seatObj = seatMeshes(seats); S.add(...this.seatObj);
    this.mapTex = canvasTex(512, 312, (g, w, h) => this.drawMap(g, w, h, 25)); const off = new Set(['10A', '12D', '14F', '15C', '16D', '17A', '18F', '19A', '20C', '11C', '16A', '17D', '15F']); const son = seats.filter(s => !off.has(s));
    const scr = new THREE.InstancedMesh(plate(.352, .205, .012, 3), this.ife = new THREE.MeshBasicMaterial({ map: this.mapTex, color: new THREE.Color(.95, .95, 1.05) }), son.length); son.forEach((s, i) => { const p = seat(s); scr.setMatrixAt(i, M4(p.x, 1.137, p.z + .5495, -.13 * -1, 0, 0)); }); scr.frustumCulled = false; S.add(scr); this.wildList = [...this.seatObj.map(o => [o, seats]), [scr, son]];
    const ct = canvasTex(160, 220, (g, w, h) => { g.fillStyle = '#e9e6ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a2fcb'; g.fillRect(0, 0, w, 62); g.fillStyle = '#17ffc0'; g.font = '700 34px ' + FONT; g.fillText('nimbo', 14, 42); g.fillStyle = '#4a2fcb'; g.font = '700 21px ' + FONT; g.fillText('Nimbo OnAir', 14, 98); g.fillStyle = '#8c86b5'; for (let i = 0; i < 5; i++) g.fillRect(14, 118 + i * 16, 100 + (i % 3) * 14, 5); });
    const cards = new THREE.InstancedMesh(plate(.115, .158, .008, 2), mat({ map: ct, roughness: .5 }), seats.length); seats.forEach((s, i) => { const p = seat(s); cards.setMatrixAt(i, M4(p.x - .13 + R() * .1, .635 + R() * .012, p.z + .508, .16, 0, (R() - .5) * .16)); }); cards.frustumCulled = false; S.add(cards); this.wildList.push([cards, seats]);
    this.psu(S, P, R); this.galley(S, P); this.rear(S, P); this.haze(S, R);
  }
  drawMap(g, w, h, min, lang) {
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#0f0a3a'); bg.addColorStop(1, '#1c1262'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2184'; for (const [x, y, a, b] of [[90, 120, 120, 60], [160, 190, 100, 50], [360, 110, 130, 70], [420, 200, 110, 60], [250, 60, 60, 26]]) { g.beginPath(); g.ellipse(x, y, a, b, .3, 0, 7); g.fill(); }
    g.lineWidth = 5; g.setLineDash([2, 12]); g.lineCap = 'round'; g.strokeStyle = '#6b5fd6'; g.beginPath(); g.moveTo(60, 200); g.quadraticCurveTo(250, 40, 450, 130); g.stroke(); g.setLineDash([]);
    const f = 1 - min / 110, q = (a, b, c) => (1 - f) * (1 - f) * a + 2 * (1 - f) * f * b + f * f * c, x = q(60, 250, 450), y = q(200, 40, 130); g.strokeStyle = '#17ffc0'; g.beginPath(); g.moveTo(60, 200); for (let i = 1; i <= 40; i++) { const u = f * i / 40; g.lineTo((1 - u) * (1 - u) * 60 + 2 * (1 - u) * u * 250 + u * u * 450, (1 - u) * (1 - u) * 200 + 2 * (1 - u) * u * 40 + u * u * 130); } g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.fillStyle = '#17ffc0'; g.beginPath(); g.arc(450, 130, 8, 0, 7); g.fill(); g.beginPath(); g.arc(60, 200, 8, 0, 7); g.fill();
    g.fillStyle = '#0a0628'; g.fillRect(0, h - 74, w, 74); g.fillStyle = '#fff'; g.font = '700 38px ' + FONT; g.fillText('NB 417', 26, h - 26); g.fillStyle = '#17ffc0'; g.textAlign = 'right'; g.fillText((this.minText || (m => m + ' min'))(min), w - 26, h - 26); g.textAlign = 'left';
  }
  // film only: take seats out of the way of the camera
  wild(list = []) {
    const key = list.join(); if (key === (this._wild || '')) return; this._wild = key; const z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const [o, ids] of this.wildList) { o.userData.m ||= o.instanceMatrix.array.slice(); o.instanceMatrix.array.set(o.userData.m); for (const s of list) { const i = ids.indexOf(s); if (i >= 0) o.setMatrixAt(i, z); } o.instanceMatrix.needsUpdate = true; }
  }
  landing(min) { if (min === this._min) return; this._min = min; this.mapTex.redraw((g, w, h) => this.drawMap(g, w, h, min)); }
  psu(S, P, R) {
    const b = new Bag(), gl = new Bag(), sign = [], tilt = Math.atan2(.075, .78);
    this.cones = []; this.reading = {}; const lit = new Set(['11A', '12F', '18D', '20F', '19D']);
    const icon = canvasTex(256, 128, (g) => { g.fillStyle = '#1b1638'; g.fillRect(0, 0, 256, 128); g.strokeStyle = g.fillStyle = '#ffd9a0'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.arc(46, 34, 12, 0, 7); g.fill(); g.beginPath(); g.moveTo(36, 62); g.lineTo(38, 98); g.lineTo(76, 98); g.moveTo(30, 84); g.lineTo(66, 66); g.stroke(); g.strokeStyle = '#ff5a5a'; g.beginPath(); g.arc(190, 64, 38, 0, 7); g.stroke(); g.beginPath(); g.moveTo(163, 91); g.lineTo(217, 37); g.stroke(); g.fillStyle = '#ffd9a0'; g.fillRect(168, 58, 44, 11); });
    for (const r of ROWS) for (const s of [-1, 1]) {
      const z = rowZ(r) - .12, y = x => 1.765 + (x - 1.24) * .0962 - .006; b.add(rbox(.62, .018, .46, .008, 2), '#5d5788', M4(s * 1.62, y(1.62), z, 0, 0, s * tilt));
      for (const [x, l] of [[1.46, s < 0 ? 'C' : 'D'], [1.80, s < 0 ? 'A' : 'F']]) { const id = r + l, on = lit.has(id); b.add(torus(.036, .010), '#3a3560', M4(s * x, y(x) - .012, z - .12, Math.PI / 2)); b.add(cyl(.026, .034, .016), '#2a2648', M4(s * x, y(x) - .014, z + .02)); if (on) gl.add(cyl(.024, .024, .006), '#ffe6c4', M4(s * x, y(x) - .0245, z + .02), 5); else gl.add(cyl(.02, .02, .004), '#322d55', M4(s * x, y(x) - .0235, z + .02)); this.reading[id] = { x: s * x, y: y(x) - .03, z: z + .02, on }; }
      b.add(rbox(.075, .012, .075, .006, 2), '#8f88bf', M4(s * 1.63, y(1.63) - .010, z - .12, 0, 0, s * tilt)); sign.push(M4(s * 1.63, y(1.63) - .0115, z + .12, Math.PI / 2, 0, 0));
    }
    S.add(b.mesh(P.satin, { cast: false }), gl.mesh(P.glow, { cast: false, receive: false })); const im = new THREE.InstancedMesh(plate(.2, .1, .012, 3), new THREE.MeshBasicMaterial({ map: icon, side: THREE.DoubleSide, color: new THREE.Color(1.1, 1.1, 1.1) }), sign.length); sign.forEach((m, i) => im.setMatrixAt(i, m)); im.frustumCulled = false; S.add(im);
    // call button above 16A / 16C: the button that would have changed everything
    const ct = canvasTex(96, 96, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(48, 28, 13, 0, 7); g.fill(); g.beginPath(); g.moveTo(24, 82); g.quadraticCurveTo(26, 48, 48, 48); g.quadraticCurveTo(70, 48, 72, 82); g.closePath(); g.fill(); });
    const z = rowZ(16) - .24, x = -1.63; this.call = new THREE.Mesh(plate(.062, .062, .012, 4), new THREE.MeshBasicMaterial({ map: ct, transparent: true, side: THREE.DoubleSide })); this.call.position.set(x, 1.765 + (1.63 - 1.24) * .0962 - .0245, z); this.call.rotation.set(Math.PI / 2, Math.PI, 0, 'YXZ'); S.add(this.call); this.callOn(0);
    // seat numbers on the lockers
    const lt = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#d8d4ff'; g.font = '700 74px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; ROWS.forEach((r, i) => { g.fillText(r + '  A C', 256, i * 102 + 51); g.fillText(r + '  D F', 768, i * 102 + 51); }); }); const pl = [];
    ROWS.forEach((r, i) => [-1, 1].forEach((s, q) => { const g = new THREE.PlaneGeometry(.24, .048), u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, (u.getX(k) * .5 + q * .5), 1 - ((1 - u.getY(k)) * 102 + i * 102) / 1024); g.applyMatrix4(M4(s * 1.043, 1.795, rowZ(r) - .33, 0, -s * Math.PI / 2, 0)); g.applyMatrix4(new THREE.Matrix4()); if (r === 15 && s < 0) this.tag15 = g; else pl.push(g); }));
    const g = mergePlain(pl); const lm = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false, opacity: .8 })); lm.renderOrder = 1; S.add(lm); const l15 = new THREE.Mesh(this.tag15, lm.material); l15.position.set(1.2, -2.25, -rowZ(15)); l15.renderOrder = 1; this.locker.add(l15);
  }
  callOn(k) { this.call.material.color.set(k > 0 ? '#17ffc0' : '#6f68a8').multiplyScalar(k > 0 ? 1 + 2.2 * k : .8); }
  haze(S, R) {   // soft cones under the reading lights
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: SKY.uTime, k: { value: 1 } }, vertexShader: `varying vec3 vN,vV; varying float vY; varying vec3 vP; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal); vV=normalize(cameraPosition-w.xyz); vY=uv.y; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec3 vN,vV; varying float vY; varying vec3 vP; uniform float uTime,k; void main(){ float f=pow(abs(dot(normalize(vN),normalize(vV))),2.2); float n=.8+.2*sin(vP.y*9.+uTime*.6+vP.x*7.)*sin(vP.z*8.-uTime*.4); gl_FragColor=vec4(vec3(1.,.80,.58)*f*vY*vY*.085*n*k,1.); }` });
    const g = new THREE.CylinderGeometry(.03, .34, 1.25, 28, 6, true); g.translate(0, -.625, 0); const on = Object.values(this.reading).filter(r => r.on); const c = this.coneMesh = new THREE.InstancedMesh(g, m, on.length); on.forEach((r, i) => c.setMatrixAt(i, M4(r.x, r.y, r.z, .12))); c.frustumCulled = false; c.renderOrder = 5; S.add(c); this.coneU = m.uniforms.k;
  }
  galley(S, P) {
    const b = new Bag(), m = new Bag(), g = new Bag(), W = '#8d87bd', D = '#3c3670'; const wall = (x0, x1, y0, y1, z, t, c) => b.add(rbox(Math.abs(x1 - x0), y1 - y0, t, .012, 2), c, M4((x0 + x1) / 2, (y0 + y1) / 2, z));
    for (const s of [-1, 1]) { wall(s * .62, s * 2.25, 0, 2.5, Z0 - .05, .07, '#6f69a4'); b.add(rbox(.05, 2.4, .11, .02, 2), '#a49ed2', M4(s * .63, 1.2, Z0 - .05)); }
    wall(-1.3, 1.3, 2.2, 2.52, Z0 - .05, .07, '#6f69a4'); wall(-2.3, 2.3, 0, 2.52, GZ + .03, .06, '#6a64a0');
    // cockpit door
    b.add(rbox(.86, 2.02, .05, .02, 2), '#7f79b3', M4(0, 1.01, GZ + .09)); b.add(rbox(.74, 1.86, .03, .015, 2), '#8f89c2', M4(0, 1.0, GZ + .115)); b.add(rbox(.2, .3, .03, .012, 2), '#2a2550', M4(.0, 1.5, GZ + .13)); m.add(rbox(.13, .035, .05, .012, 2), '#c9c5e8', M4(.28, 1.0, GZ + .15)); g.add(rbox(.05, .02, .01, .004, 1), '#ff3355', M4(.28, 1.12, GZ + .135), 3);
    // left block: trolleys, counter niche, ovens
    const X = -.86; b.add(rbox(1.3, .96, 2.62, .02, 2), D, M4(X - .65, .48, -2.62)); b.add(rbox(1.3, .82, 2.62, .02, 2), W, M4(X - .65, 1.90, -2.62)); b.add(rbox(.5, .6, 2.62, .01, 1), '#241f4a', M4(X - 1.05, 1.22, -2.62)); b.add(rbox(1.32, .035, 2.64, .012, 2), '#b9b4e2', M4(X - .65, .968, -2.62));
    for (let i = 0; i < 4; i++) { const z = -3.58 + i * .64; b.add(rbox(.03, .84, .58, .012, 2), i === 2 ? '#7d76b5' : '#8a83be', M4(X + .012, .47, z)); m.add(rbox(.03, .03, .34, .01, 2), '#cfcbea', M4(X + .04, .80, z)); b.add(rbox(.018, .05, .09, .006, 1), i % 2 ? '#ff2d87' : '#17d9a8', M4(X + .035, .90, z)); b.add(rbox(.03, .74, .60, .012, 2), '#9a94c9', M4(X + .012, 1.90, z)); m.add(rbox(.025, .10, .03, .008, 1), '#cfcbea', M4(X + .035, 1.62, z + .2)); }
    g.add(new THREE.BoxGeometry(.02, .012, 2.5), '#dcd2ff', M4(X - .06, 1.478, -2.62), 2.6);
    for (const [z, c] of [[-3.2, '#2b2753'], [-2.78, '#2b2753']]) { b.add(rbox(.24, .34, .30, .03, 2), c, M4(X - .5, 1.15, z)); m.add(cyl(.075, .085, .17), '#b7b3d8', M4(X - .34, 1.07, z)); g.add(rbox(.01, .02, .06, .003, 1), '#17ffc0', M4(X - .375, 1.27, z), 2.5); }
    for (let i = 0; i < 5; i++) b.add(cyl(.036, .028, .095, 16), i % 2 ? '#ff5aa0' : '#e9e6ff', M4(X - .22 - (i % 2) * .09, 1.035, -2.32 + i * .088)); for (let i = 0; i < 4; i++) b.add(cyl(.036, .029, .02, 16), '#e9e6ff', M4(X - .24, 1.0 + i * .021 + .0, -1.72)); b.add(rbox(.2, .16, .28, .02, 2), '#c0437f', M4(X - .32, 1.066, -1.48));
    // right: door with window, jump seat, crew phone
    const dx = wallX(1.1) - .02; b.add(rbox(.07, 1.95, 1.05, .06, 3), '#a29bd0', M4(dx - .04, 1.0, -2.85)); b.add(rbox(.04, .5, .72, .03, 3), '#8680b8', M4(dx - .085, .55, -2.85)); m.add(rbox(.05, .07, .42, .02, 2), '#ff5a5a', M4(dx - .11, 1.02, -2.85)); g.add(rbox(.02, .11, .34, .005, 1), '#17ffc0', M4(1.9, 2.02, -2.85, 0, 0, .3), 1.6);
    b.add(rbox(.06, .74, .5, .05, 3), '#2f2585', M4(2.12, .95, -1.62)); b.add(rbox(.36, .08, .5, .035, 3), '#2f2585', M4(1.95, .55, -1.62)); b.add(rbox(.05, .24, .10, .02, 2), '#e4e1f7', M4(2.14, 1.5, -1.62)); b.add(rbox(.045, .2, .065, .02, 2), '#4a4480', M4(2.105, 1.5, -1.62));
    S.add(b.mesh(P.satin), m.mesh(P.metal), g.mesh(P.glow, { cast: false, receive: false }));
    // curtains, gathered at both sides
    const cm = mat({ color: '#4a1f7a', roughness: .92, side: THREE.DoubleSide }); for (const s of [-1, 1]) { const q = new THREE.PlaneGeometry(.42, 2.05, 48, 8), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), w = 1 - .28 * Math.exp(-Math.pow((y + .15) / .28, 2)); p.setXYZ(i, s * (.62 - .02) - s * (x + .21) * w * .8, y + 1.12, Z0 + .035 + Math.sin(x * 62) * .032 * w); } q.computeVertexNormals(); const o = new THREE.Mesh(q, cm); o.castShadow = o.receiveShadow = true; S.add(o); }
    const et = canvasTex(256, 96, g => { g.fillStyle = '#04120f'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#17ffc0'; g.font = '800 66px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EXIT', 128, 52); }), em = new THREE.MeshBasicMaterial({ map: et, color: new THREE.Color(1.7, 1.7, 1.7) }); const e1 = new THREE.Mesh(new THREE.PlaneGeometry(.30, .11), em); e1.position.set(0, 2.345, Z0 - .005); const e2 = e1.clone(); e2.position.set(0, 2.345, Z1 + .045 - .1); e2.rotation.y = Math.PI; S.add(e1, e2);
    const wm = new THREE.Mesh(plate(.31, .40, .14, 8), this.glass); // porthole in the door uses the same glass through an instanced mesh
    const one = new THREE.InstancedMesh(plate(.27, .36, .12, 8).setAttribute('shade', new THREE.InstancedBufferAttribute(new Float32Array([0]), 1)), this.glass, 1); one.setMatrixAt(0, M4(dx - .078, 1.42, -2.85, 0, -Math.PI / 2)); one.frustumCulled = false; S.add(one); const f = new THREE.Mesh(loft([[.36, .45, .16, 0], [.35, .44, .155, .02], [.27, .36, .12, .004]], 8), mat({ color: '#bdb7e2', roughness: .4 })); f.applyMatrix4(M4(dx - .08, 1.42, -2.85, 0, -Math.PI / 2)); S.add(f);
  }
  rear(S, P) {
    const b = new Bag(), g = new Bag(), m = new Bag(); for (const s of [-1, 1]) { b.add(rbox(1.66, 2.5, .07, .015, 2), '#6f69a4', M4(s * 1.45, 1.25, Z1 + .03)); b.add(rbox(.05, 2.4, .12, .02, 2), '#a49ed2', M4(s * .62, 1.2, Z1 + .03)); b.add(rbox(.62, 1.86, .03, .015, 2), '#8e88c0', M4(s * 1.32, .98, Z1 - .012)); m.add(rbox(.12, .03, .05, .01, 2), '#cfcbea', M4(s * 1.09, 1.0, Z1 - .045)); g.add(rbox(.09, .03, .012, .004, 1), s < 0 ? '#ff3355' : '#17ffc0', M4(s * 1.09, 1.13, Z1 - .03), 2.4); }
    b.add(rbox(4.5, .34, .07, .012, 2), '#6f69a4', M4(0, 2.38, Z1 + .03)); b.add(rbox(4.5, 2.5, .06, .012, 2), '#524c86', M4(0, 1.25, RZ - .03)); b.add(rbox(.8, 1.9, .05, .02, 2), '#7f79b3', M4(0, .98, RZ - .08)); S.add(b.mesh(P.satin), m.mesh(P.metal), g.mesh(P.glow, { cast: false, receive: false }));
    const t = canvasTex(128, 128, c => { c.fillStyle = '#241f52'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#d8d4ff'; for (const [x, q] of [[40, 0], [88, 1]]) { c.beginPath(); c.arc(x, 30, 11, 0, 7); c.fill(); c.beginPath(); q ? (c.moveTo(x, 44), c.lineTo(x + 19, 88), c.lineTo(x - 19, 88)) : c.rect(x - 13, 45, 26, 40); c.fill(); c.fillRect(x - 9, 86, 7, 26); c.fillRect(x + 2, 86, 7, 26); } c.fillRect(63, 18, 3, 94); });
    for (const s of [-1, 1]) { const o = new THREE.Mesh(plate(.15, .15, .02, 3), new THREE.MeshBasicMaterial({ map: t })); o.position.set(s * 1.32, 1.62, Z1 - .032); o.rotation.y = Math.PI; S.add(o); }
  }
  // mood: colours and strength of the LED strips; everything in the cabin follows
  mood({ bin = '#ff3fa8', binK = .5, cove = '#6a46ff', coveK = .8, aisle = '#17ffc0', aisleK = 1, amb = '#3a2a8c', ambK = .16, low = '#120a3a', lowK = .16, rim = '#5a3fd0', rimK = .22, haze = .014 } = {}) {
    const c = new THREE.Color(), v = (o, x, k) => { c.set(x); o.set(c.r * k, c.g * k, c.b * k); };
    [[1.06, 1.73], [-1.06, 1.73]].forEach(([x, y], i) => { LU.uTA.value[i].set(x, y, Z0, Z1); v(LU.uTC.value[i], bin, binK); }); [[1.14, 2.31], [-1.14, 2.31]].forEach(([x, y], i) => { LU.uTA.value[i + 2].set(x, y, Z0, Z1); v(LU.uTC.value[i + 2], cove, coveK); });
    v(LU.uAmbT.value, amb, ambK); v(LU.uAmbB.value, low, lowK); v(LU.uRim.value, rim, rimK); LU.uCabin.value = 1; c.set('#1b1048'); LU.uFog.value.set(c.r * .9, c.g * .9, c.b * .9, haze);
    this.leds.bin.color.set(bin).lerp(c.set('#ffffff'), .18).multiplyScalar(binK * 6.5); this.leds.cove.color.set(cove).lerp(c.set('#ffffff'), .12).multiplyScalar(coveK * 4); this.leds.aisle.color.set(aisle).multiplyScalar(aisleK * 1.5);
  }
}
export function mergePlain(l) { let n = 0, m = 0; for (const g of l) { n += g.attributes.position.count; m += g.index.count; } const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), I = new Uint16Array(m); let v = 0, i = 0; for (const g of l) { P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); U.set(g.attributes.uv.array, v * 2); for (let k = 0; k < g.index.count; k++) I[i + k] = g.index.getX(k) + v; v += g.attributes.position.count; i += g.index.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g; }
