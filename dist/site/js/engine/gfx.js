// Renderer, shared lighting and post-processing.
// The same code renders the live 3D and, sub-frame by sub-frame, the film (see tools/render_film.py),
// which is why a video can end on exactly the picture the live scene starts with.
import * as THREE from '../../vendor/three/build/three.module.js';
export { THREE };

export const NT = 4, NP = 4;                         // LED tubes along the cabin, soft point lights
const v4 = () => new THREE.Vector4(0, 0, 0, 1), v3 = () => new THREE.Vector3();
export const LU = {                                   // light uniforms, shared by every material
  uTA: { value: Array.from({ length: NT }, v4) }, uTC: { value: Array.from({ length: NT }, v3) },
  uPA: { value: Array.from({ length: NP }, v4) }, uPC: { value: Array.from({ length: NP }, v3) },
  uAmbT: { value: new THREE.Vector3(.05, .04, .1) }, uAmbB: { value: new THREE.Vector3(.02, .015, .05) },
  uRim: { value: new THREE.Vector3(.1, .06, .2) }, uFill: { value: new THREE.Vector3(.16, .15, .2) }, uCharSat: { value: .42 }, uCabin: { value: 1 }, uFog: { value: new THREE.Vector4(.02, .012, .05, 0) },
};
const PARS = `
uniform vec4 uTA[${NT}]; uniform vec3 uTC[${NT}]; uniform vec4 uPA[${NP}]; uniform vec3 uPC[${NP}];
uniform vec3 uAmbT,uAmbB,uRim,uFill; uniform float uCharSat; uniform float uCabin; uniform vec4 uFog; varying vec3 vWP;
vec3 cs(vec3 c){
  #ifdef CHAR
  return mix(vec3(dot(c,vec3(.45,.35,.2)))*vec3(1.12,.98,1.16),c,uCharSat);
  #else
  return c;
  #endif
}
float cabinAO(vec3 p,vec3 n){
  float ax=abs(p.x), h=smoothstep(-.15,1.3,p.y);
  float inS=smoothstep(.30,.62,ax)*smoothstep(-.75,-.2,p.z)*(1.-smoothstep(11.6,12.2,p.z));
  float a=mix(1.,mix(.10,1.,h),inS);
  a*=mix(1.,.62+.38*smoothstep(.0,.5,p.y),smoothstep(.1,.45,ax)*(1.-inS*.5));
  a*=1.-.45*smoothstep(1.25,1.8,p.y)*smoothstep(1.3,2.1,ax);          // under the lockers
  return a;
}`;
const LIGHTS = `
{
  vec3 wn=inverseTransformDirection(normal,viewMatrix), wv=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
  float ao=mix(1.,cabinAO(vWP,wn),uCabin); vec3 alb=material.diffuseColor; float rg=max(material.roughness,.12);
  vec3 dif=vec3(0.), spc=vec3(0.), wr=reflect(-wv,wn); float gl=1.-rg; float sp=mix(6.,160.,gl*gl);
  for(int i=0;i<${NT};i++){
    vec2 d=uTA[i].xy-vWP.xy; float d2=dot(d,d)+.004, z0=uTA[i].z-vWP.z, z1=uTA[i].w-vWP.z;
    float r0=sqrt(d2+z0*z0), r1=sqrt(d2+z1*z1), nd=dot(wn.xy,d);
    float e=(nd/d2)*(z1/r1-z0/r0)+wn.z*(1./r0-1./r1);
    float wrap=.12*sqrt(d2)/d2; dif+=cs(uTC[i])*max(e*.9+wrap,0.);
    // specular: closest point of the tube to the reflected ray
    vec3 a=vec3(d,z0); float la=uTA[i].w-uTA[i].z; float rz=wr.z; vec3 L0=a; float t=(dot(wr,L0)*rz-L0.z)/max(1.-rz*rz,.02);
    vec3 q=normalize(a+vec3(0.,0.,clamp(t,0.,la))); vec3 tc=cs(uTC[i]); spc+=tc*pow(max(dot(wr,q),0.),sp)*(sp+2.)*.04/(1.+d2);
  }
  for(int i=0;i<${NP};i++){
    vec3 d=uPA[i].xyz-vWP; float l2=dot(d,d); vec3 l=d/sqrt(l2+1e-5); float f=1./(l2+uPA[i].w*uPA[i].w);
    float nl=dot(wn,l); dif+=uPC[i]*max(nl*.85+.15,0.)*f; spc+=uPC[i]*pow(max(dot(wr,l),0.),sp)*(sp+2.)*.05*f;
  }
  vec3 amb=mix(uAmbB,uAmbT,wn.y*.5+.5);
  float fr=pow(1.-max(dot(wn,wv),0.),3.);
  #ifdef CHAR
  amb=cs(amb)*1.15; vec3 fd=normalize(wv+vec3(0.,.75,0.)); float fk=max(dot(wn,fd)*.6+.4,0.); amb+=uFill*fk*fk;
  #endif
  reflectedLight.directDiffuse+=alb*(dif*ao*.3183+amb*mix(ao,1.,.25));
  reflectedLight.directSpecular+=(spc*ao*(.04+.5*fr)+uRim*fr*(.35+.65*smoothstep(-.3,.8,wn.y))*mix(ao,1.,.4))*mix(vec3(1.),alb*6.,metalnessFactor);
}`;
export const OPT = { hull: false };                    // hull: cut off what sticks out of the aeroplane (only seen from outside, in the film)
export function patch(m, extra) {
  if (OPT.hull) m.defines = { ...m.defines, HULL: 1 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, LU, m.userData.u || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;\n' + (extra?.vPars || ''))
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvWP=(modelMatrix*q).xyz; }`);
    if (extra?.vert) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + extra.vert);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARS + (extra?.fPars || ''))
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n#ifdef HULL\nif(uCabin>.5&&length(vWP.xy-vec2(0.,.95))>2.40) discard;\n#endif')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + LIGHTS)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n{ float fd=length(vViewPosition); gl_FragColor.rgb=mix(gl_FragColor.rgb,uFog.rgb,1.-exp(-fd*uFog.w)); }');
    if (extra?.color) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + extra.color);
    if (extra?.rough) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + extra.rough);
    if (extra?.emis) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + extra.emis);
  };
  m.customProgramCacheKey = () => 'mc' + (extra?.key || '') + (m.defines?.CHAR ? 'c' : '');
  return m;
}
export function mat(o = {}, extra) {
  const { u, char, ...r } = o; const m = new THREE.MeshStandardMaterial({ roughness: .7, metalness: 0, envMapIntensity: .5, ...r }); if (char) m.defines = { ...m.defines, CHAR: 1 };
  if (u) m.userData.u = u; return patch(m, extra);
}
// glowing surfaces: colour above 1 blooms
export function glow(color, k = 1, o = {}) { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false, ...o }); m.color.multiplyScalar(k); return m; }

const FS = `varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
class Pass {
  constructor(frag, uniforms, o = {}) {
    this.m = new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...o });
    this.s = new THREE.Scene(); const q = new THREE.Mesh(tri, this.m); q.frustumCulled = false; this.s.add(q); this.u = uniforms;
  }
  run(r, rt) { r.setRenderTarget(rt); r.render(this.s, Pass.cam); }
}
Pass.cam = new THREE.Camera();

export class Gfx {
  constructor(canvas, { film = false, light = false } = {}) {
    this.film = film; this.light = light;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: film, alpha: false, stencil: false });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.autoClear = true; r.setClearColor(0x05020f, 1);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = true;
    this.grade = { exposure: 1, bloom: .55, vignette: .5, ca: .6, sat: 1.06, fade: 0, fadeCol: new THREE.Vector3(0, 0, 0), lift: new THREE.Vector3(.004, .0, .012), glitch: 0, gseed: 0, bars: 0 };
    const hf = { type: THREE.HalfFloatType, depthBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: film ? 0 : light ? 2 : 4 });
    if (film) { this.acc = new THREE.WebGLRenderTarget(4, 4, { type: THREE.FloatType, depthBuffer: false }); this.add = new Pass(`uniform sampler2D t; uniform float w; varying vec2 vUv; void main(){ gl_FragColor=vec4(min(texture2D(t,vUv).rgb,vec3(60.))*w,1.); }`, { t: { value: null }, w: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true }); }
    this.levels = light ? 4 : 6; this.down = []; this.up = [];
    for (let i = 0; i < this.levels; i++) { this.down.push(new THREE.WebGLRenderTarget(4, 4, hf)); this.up.push(new THREE.WebGLRenderTarget(4, 4, hf)); }
    this.pDown = new Pass(`uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 vUv;
      vec3 s(float x,float y){ vec3 c=texture2D(t,vUv+vec2(x,y)*px).rgb; return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c; }
      void main(){ vec3 a=s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.); vec3 b=s(-2.,-2.)+s(2.,-2.)+s(-2.,2.)+s(2.,2.); vec3 c=s(0.,-2.)+s(-2.,0.)+s(2.,0.)+s(0.,2.);
        vec3 o=a*.125+b*.03125+c*.0625+s(0.,0.)*.125; if(first>.5){ float l=max(o.r,max(o.g,o.b)); o*=smoothstep(.35,1.6,l)*.9+.1; } gl_FragColor=vec4(max(o,0.),1.); }`,
      { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } });
    this.pUp = new Pass(`uniform sampler2D t,h; uniform vec2 px; uniform float k; varying vec2 vUv; vec3 s(float x,float y){ return texture2D(t,vUv+vec2(x,y)*px).rgb; }
      void main(){ vec3 c=s(0.,0.)*4.+(s(-1.,0.)+s(1.,0.)+s(0.,1.)+s(0.,-1.))*2.+s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.); gl_FragColor=vec4(texture2D(h,vUv).rgb+c/16.*k,1.); }`,
      { t: { value: null }, h: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } });
    this.pOut = new Pass(`uniform sampler2D t,b; uniform float exposure,bloom,vignette,ca,sat,fade,asp,glitch,gseed,bars; uniform vec3 fadeCol,lift; varying vec2 vUv;
      float h1(float n){ return fract(sin(n)*43758.5453); }
      vec3 tm(vec3 x){ x*=.72; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec2 uv=vUv; float sh=0.;
        if(glitch>0.){ float ln=floor(uv.y*26.); float g=step(1.-glitch*.55,h1(ln+gseed*17.)); uv.x+=g*(h1(ln*3.1+gseed)-.5)*.16*glitch; float l2=floor(uv.y*140.); uv.x+=(h1(l2+gseed*7.)-.5)*.012*glitch; sh=g*glitch; }
        vec2 d=(uv-.5); vec2 o=d*dot(d,d)*.011*ca+vec2(sh*.018,0.);
        vec3 c=vec3(texture2D(t,uv+o).r,texture2D(t,uv).g,texture2D(t,uv-o).b);
        vec3 bl=vec3(texture2D(b,uv+o).r,texture2D(b,uv).g,texture2D(b,uv-o).b);
        c=c+bl*bloom*.22; c*=exposure;
        float v=dot(d*vec2(mix(1.,asp,.5),1.),d*vec2(mix(1.,asp,.5),1.)); c*=1.-vignette*smoothstep(.08,.75,v);
        float l=dot(c,vec3(.25,.6,.15)); c=max(mix(vec3(l),c,sat),0.)+lift;
        c=tm(c); c=mix(c,fadeCol,fade); if(bars>0.){ float e=abs(vUv.y-.5)*2.; c*=1.-smoothstep(1.-bars,1.-bars+.001,e); }
        c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c,1.); }`,
      { t: { value: null }, b: { value: null }, asp: { value: 1 }, ...Object.fromEntries(Object.entries(this.grade).map(([k, v]) => [k, { value: v }])) });
    this.w = this.h = 0;
  }
  size(w, h, dpr = 1) {
    this.r.setPixelRatio(1); const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); if (W === this.w && H === this.h) return;
    this.w = W; this.h = H; this.r.setSize(W, H, false); this.rt.setSize(W, H); this.acc?.setSize(W, H);
    let a = W, b = H; for (let i = 0; i < this.levels; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.down[i].setSize(a, b); this.up[i].setSize(a, b); }
  }
  // live: one render; film: accumulate sub-frames first with begin()/sub()/end()
  render(scene, cam) { const r = this.r; r.setRenderTarget(this.rt); r.render(scene, cam); this.post(this.rt); }
  // the canvas black, for example before a film starts
  black() { const r = this.r, c = new THREE.Color(), a = r.getClearAlpha(); r.getClearColor(c); r.setRenderTarget(null); r.setClearColor(0, 1); r.clear(); r.setClearColor(c, a); }
  begin() { const r = this.r, c = new THREE.Color(), a = r.getClearAlpha(); r.getClearColor(c); r.setRenderTarget(this.acc); r.setClearColor(0, 1); r.clear(); r.setClearColor(c, a); }
  sub(scene, cam, w) { const r = this.r; r.setRenderTarget(this.rt); r.render(scene, cam); this.add.u.t.value = this.rt.texture; this.add.u.w.value = w; r.autoClear = false; this.add.run(r, this.acc); r.autoClear = true; }
  end() { this.post(this.acc); }
  post(src) {
    const r = this.r, sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; let t = src, w = this.w, h = this.h;
    for (let i = 0; i < this.levels; i++) { const u = this.pDown.u; u.t.value = t.texture; u.px.value.set(1 / w, 1 / h); u.first.value = i ? 0 : 1; this.pDown.run(r, this.down[i]); t = this.down[i]; w = t.width; h = t.height; }
    for (let i = this.levels - 2; i >= 0; i--) { const u = this.pUp.u; u.t.value = t.texture; u.h.value = this.down[i].texture; u.px.value.set(1 / t.width, 1 / t.height); u.k.value = .92; this.pUp.run(r, this.up[i]); t = this.up[i]; }
    const u = this.pOut.u; for (const k in this.grade) u[k].value = this.grade[k]; u.t.value = src.texture; u.b.value = t.texture; u.asp.value = this.w / this.h; this.pOut.run(r, null); r.shadowMap.autoUpdate = sh;
  }
}
// small environment for reflections on plastic, glass and phones
export function makeEnv(r) {
  const s = new THREE.Scene(), g = new THREE.BoxGeometry(1, 1, 1);
  const add = (c, k, x, y, z, a, b, d) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.scale.set(a, b, d); s.add(m); };
  add('#1a0f3f', .5, 0, 0, 0, 12, 7, 30); add('#ff3fa8', 6, -2.6, 2.4, 0, .25, .25, 26); add('#7b5cff', 6, 2.6, 2.4, 0, .25, .25, 26); add('#cfc6ff', 2.2, 0, 3.3, 0, 1.6, .05, 22); add('#17ffc0', 1.2, -1.2, -3.2, 0, .1, .1, 22); add('#17ffc0', 1.2, 1.2, -3.2, 0, .1, .1, 22);
  const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const ease = t => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };
// smooth value noise, for hand-held cameras and breathing
export function noise(t, s = 0) { const i = Math.floor(t), f = t - i, h = n => { const x = Math.sin((n + s * 57.31) * 127.1) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; }; const u = f * f * f * (f * (6 * f - 15) + 10); return lerp(h(i), h(i + 1), u); }
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
