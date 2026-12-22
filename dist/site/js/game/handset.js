// A phone held up in front of the camera: sharp, readable, with real buttons laid over the parts that can be tapped.
import { THREE, LU, clamp, lerp, ease } from '../engine/gfx.js';
import { Phone, PHONE } from '../world/props.js';
import { PW, PH } from '../film/phone-ui.js';

export class Handset {
  constructor(g, T, layer, px) {
    this.g = g; this.T = T; this.layer = layer; this.px = px; this.cam = new THREE.PerspectiveCamera(32, 1, .05, 20); this.scene = new THREE.Scene(); this.k = 0; this.goal = 0; this.pan = 0; this.snap = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); this.full = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: g.light ? 0 : 4 });
    // the cabin behind the phone: a sharp picture that turns into a small, blurred, dark one
    this.back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: this.snap.texture }, f: { value: this.full.texture }, k: { value: 0 }, px: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D t, f; uniform float k; uniform vec2 px; void main(){ vec3 c=vec3(0.); float w=0.; for(int i=0;i<24;i++){ float a=float(i)*2.39996, r=sqrt((float(i)+.5)/24.); vec2 d=vec2(cos(a),sin(a))*r*px*k*7.; c+=min(texture2D(t,u+d).rgb,vec3(3.)); w+=1.; } gl_FragColor=vec4(mix(min(texture2D(f,u).rgb,vec3(60.)),c/w,smoothstep(.02,.45,k))*mix(1.,.34,k),1.); }' })); this.back.frustumCulled = false; this.back.renderOrder = -10; this.scene.add(this.back); this.ph = {}; this.btn = [];
  }
  get open() { return this.k > .001 || this.goal > 0; }
  phone(id) { return this.ph[id] ||= new Phone({ px: this.px, case: id === 'mara' ? '#ff2d87' : '#17b890' }); }
  // which: 'mara' or 'own'; state: function of time -> state object of phone-ui.js
  show(which, state, env, scene, cam) {
    if (this.cur) this.scene.remove(this.cur.obj); this.cur = this.phone(which); this.scene.add(this.cur.obj); this.scene.environment = env; this.scene.environmentIntensity = .35; this.state = state; this.goal = 1; this.t = 0; this.pan = 9; this.moved = false; this.from = [scene, cam]; this.shot(scene, cam, true);
  }
  shot(scene, cam, small) { const G = this.g, r = G.r, to = (t, w, h) => { t.setSize(w, h); r.setRenderTarget(t); r.render(scene, cam); r.setRenderTarget(null); }; to(this.full, G.w, G.h); if (!small) return; const w = Math.max(64, Math.round(G.w / 5)), h = Math.max(64, Math.round(G.h / 5)); this.back.material.uniforms.px.value.set(1 / w * 1.4, 1 / h * 1.4); to(this.snap, w, h); }
  hide() { this.goal = 0; this.buttons([]); }
  // [[key of a rect, label, onTap, text?]]
  buttons(list) { this.layer.textContent = ''; this.btn = list.map(([key, label, fn, text, cls]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'hit ' + (cls || ''); b.setAttribute('aria-label', label); if (text) { const s = document.createElement('span'); s.textContent = text; b.append(s); } b.onclick = () => fn(key, b); this.layer.append(b); return { key, b }; }); }
  scroll(dy) { if (this.over > 0) this.moved = true, this.pan = clamp(this.pan - dy / Math.max(1, this.vh) * 2, -this.over, this.over); }
  // room: free space of the window in css px {l, r, t, b}
  update(dt, w, h, room) {
    this.t += dt; this.k += clamp(this.goal - this.k, -dt * 2.4, dt * 2.0); const e = ease(this.k), c = this.cam, asp = w / h; c.aspect = asp; c.updateProjectionMatrix(); this.vh = h; const aw = w - room.l - room.r, ah = h - room.t - room.b, ratio = PHONE.w / PHONE.h; let H = Math.min(ah, aw / ratio); this.over = 0; const need = Math.min(620, aw / ratio); if (H < need) { H = need; this.over = (H - ah) / h; }
    const d = PHONE.h / (2 * Math.tan(c.fov * Math.PI / 360) * (H / h)), u = 2 * Math.tan(c.fov * Math.PI / 360) * d, cx = ((room.l + aw / 2) / w - .5) * u * asp, st = this.state(this.t); if (!this.moved) { const g = (st.pan ?? -1) * this.over; this.pan = this.pan === 9 ? g : this.pan + (g - this.pan) * Math.min(1, dt * 4); } const cy = (.5 - (room.t + ah / 2) / h) * u + this.pan * u / 2, o = this.cur.obj; o.position.set(cx, cy - (1 - e) * u * 1.1, -d); const s = Math.sin(this.t * .7) * .012, q = Math.sin(this.t * .53 + 1) * .010; o.rotation.set(q - (1 - e) * .8, s + (1 - e) * .4, (1 - e) * -.12); this.cur.show(st, this.T.film); this.cur.bright(1.45); this.back.material.uniforms.k.value = e; this.w = w; this.h = h; this.place();
  }
  place() {
    const o = this.cur.obj, v = this._v ||= new THREE.Vector3(), R = this.cur.rects || {}; o.updateWorldMatrix(true, false); const at = (x, y) => { v.set((x / PW - .5) * (PHONE.w - .006), (.5 - y / PH) * (PHONE.h - .006), PHONE.d / 2 + .0011); o.localToWorld(v); v.project(this.cam); return [(v.x * .5 + .5) * this.w, (.5 - v.y * .5) * this.h]; };
    for (const { key, b } of this.btn) { const r = R[key]; if (!r) { b.style.display = 'none'; continue; } const a = at(r[0], r[1]), z = at(r[0] + r[2], r[1] + r[3]); b.style.display = this.k > .9 ? '' : 'none'; b.style.transform = `translate(${a[0].toFixed(1)}px,${a[1].toFixed(1)}px)`; b.style.width = (z[0] - a[0]).toFixed(1) + 'px'; b.style.height = (z[1] - a[1]).toFixed(1) + 'px'; }
  }
  render() {
    if (!this.goal && this.from) this.shot(...this.from);                   // on the way out the cabin is live again
    const S = LU, T = S.uTC.value, P = S.uPC.value; S.uCabin.value = 0; S.uFog.value.w = 0; for (let i = 0; i < 4; i++) { S.uTA.value[i].set(i % 2 ? .5 : -.5, .45 - (i >> 1) * .7, -3, 3); T[i].set(i % 2 ? .05 : .10, .02, i % 2 ? .13 : .09); P[i].set(0, 0, 0); } S.uAmbT.value.set(.05, .04, .10); S.uAmbB.value.set(.03, .02, .07);
    const G = this.g.grade, o = { ...G }; Object.assign(G, { exposure: 1, bloom: .12, vignette: 0, ca: 0, sat: 1.02, glitch: this.glitch || 0, fade: 0 }); G.gseed = Math.floor(this.t * 24); this.g.render(this.scene, this.cam); Object.assign(G, o);
  }
}
