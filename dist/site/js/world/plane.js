// The aeroplane from outside, above a sea of clouds. Used by the film only (and by its live fallback).
// The hull is a real shell around the cabin: its windows are holes, so the camera can fly in through one.
import { THREE, clamp, lerp, rng, ss } from '../engine/gfx.js';
import { SKY, SKYGL } from './sky.js';
import { loft, M4, mergeRings } from './shapes.js';
import { canvasTex, FONT } from './cabin.js';

const CY = .95, R0 = 2.45;                      // centre and radius of the hull
const ZR = [[-13.2, .02, -.42], [-13.05, .34, -.40], [-12.7, .66, -.36], [-12.1, 1.04, -.29], [-11.2, 1.46, -.20], [-10, 1.88, -.10], [-8.6, 2.20, -.03], [-7, 2.40, 0], [-5, R0, 0], [18, R0, 0], [21, 2.40, .03], [24, 2.12, .18], [27, 1.62, .46], [30, 1.02, .80], [32.4, .52, 1.06], [33.6, .24, 1.18], [33.9, .02, 1.2]];
// 3D noise as a repeating texture: r = billows, g = fine detail
export function noise3D(n = 64) {
  const hash = (x, y, z, s) => { const q = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 53.3) * 43758.5453; return q - Math.floor(q); };
  const cells = f => { const p = new Float32Array(f * f * f * 3); for (let i = 0, z = 0; z < f; z++) for (let y = 0; y < f; y++) for (let x = 0; x < f; x++) for (let k = 0; k < 3; k++) p[i++] = hash(x, y, z, k + f); return p; };
  const worley = (P, f, x, y, z) => { x *= f; y *= f; z *= f; const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let d = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const i = (((iz + c + f) % f) * f * f + ((iy + b + f) % f) * f + ((ix + a + f) % f)) * 3, u = ix + a + P[i] - x, v = iy + b + P[i + 1] - y, w = iz + c + P[i + 2] - z, q = u * u + v * v + w * w; if (q < d) d = q; } return 1 - Math.min(1, Math.sqrt(d)); };
  const vals = f => { const p = new Float32Array(f * f * f); for (let i = 0, z = 0; z < f; z++) for (let y = 0; y < f; y++) for (let x = 0; x < f; x++) p[i++] = hash(x, y, z, 9 + f); return p; };
  const value = (P, f, x, y, z) => { x *= f; y *= f; z *= f; const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), s = t => t * t * (3 - 2 * t), u = s(x - ix), v = s(y - iy), w = s(z - iz), g = (a, b, c) => P[((iz + c) % f) * f * f + ((iy + b) % f) * f + ((ix + a) % f)]; return lerp(lerp(lerp(g(0, 0, 0), g(1, 0, 0), u), lerp(g(0, 1, 0), g(1, 1, 0), u), v), lerp(lerp(g(0, 0, 1), g(1, 0, 1), u), lerp(g(0, 1, 1), g(1, 1, 1), u), v), w); };
  const w1 = cells(4), w2 = cells(8), w3 = cells(16), v1 = vals(4), v2 = vals(8), v3 = vals(16), d = new Uint8Array(n * n * n * 2);
  for (let i = 0, z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = x / n, b = y / n, c = z / n, W1 = worley(w1, 4, a, b, c), W2 = worley(w2, 8, a, b, c), W3 = worley(w3, 16, a, b, c), V = value(v1, 4, a, b, c) * .55 + value(v2, 8, a, b, c) * .3 + value(v3, 16, a, b, c) * .15; d[i++] = clamp((V * .55 + (W1 * .6 + W2 * .3 + W3 * .1) * .6)) * 255; d[i++] = clamp(W2 * .55 + W3 * .45) * 255; }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
const SKIN_V = `attribute vec3 color; varying vec3 vN,vW,vC; void main(){ vec4 w=modelMatrix*
#ifdef USE_INSTANCING
instanceMatrix*
#endif
vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*
#ifdef USE_INSTANCING
mat3(instanceMatrix)*
#endif
normal); vC=color; gl_Position=projectionMatrix*viewMatrix*w; }`;
const SKIN = `varying vec3 vN,vW,vC; uniform float uGloss; ${SKYGL}
vec3 paintLit(vec3 base,vec3 n,vec3 v,float gloss){ float d=max(dot(n,uMoon),0.); vec3 amb=mix(vec3(.030,.018,.075),vec3(.045,.045,.12),n.y*.5+.5); vec3 h=normalize(uMoon+v); float sp=pow(max(dot(n,h),0.),mix(18.,220.,gloss)); vec3 rr=reflect(-v,n); float fr=pow(1.-max(dot(n,v),0.),4.);
  vec3 sk=skyBase(rr)*step(0.,rr.y)+mix(vec3(.10,.07,.22),vec3(.03,.02,.08),clamp(-rr.y*2.,0.,1.))*step(rr.y,0.); vec3 c=base*(amb+vec3(.42,.46,.80)*d*.85)+vec3(.6,.65,1.)*sp*(.15+gloss)+sk*(.05+.55*fr)*(.3+gloss); c+=base*vec3(.75,.62,1.2)*uFlash.w*.35*max(dot(n,normalize(uFlash.xyz-vW)),0.); return c; }`;

export class Outside {
  constructor({ steps = 56, noise = 64 } = {}) {
    const S = this.obj = new THREE.Group(); this.u = { ...SKY, tN: { value: noise3D(noise) }, uJit: { value: 0 }, uCam: { value: new THREE.Vector3() }, uDens: { value: 1 } };
    // ---- sky and clouds, painted on a sphere around the camera ----
    const sky = this.sky = new THREE.Mesh(new THREE.SphereGeometry(180, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: this.u, glslVersion: THREE.GLSL3, vertexShader: `out vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); }`,
      fragmentShader: `precision highp sampler3D; in vec3 vD; out vec4 o; uniform sampler3D tN; uniform float uJit,uDens; ${SKYGL}
      const float Y0=-58., Y1=-9.;
      // heaps with flat bottoms: a height field from slow noise, carved by two finer ones
      float cl(vec3 p,bool fine){ float h=(p.y-Y0)/(Y1-Y0); if(h<0.||h>1.) return 0.; vec3 q=p; q.z-=uTime*uSpeed; float big=texture(tN,vec3(q.x*.00155,.37,q.z*.00155)).r*.62+texture(tN,vec3(q.x*.0041,.11,q.z*.0041)).r*.38; float top=.10+1.05*smoothstep(.40,.66,big);
        float m=texture(tN,q*vec3(.0085,.0125,.0085)).r; float d=(top-h)*2.1+(m-.52)*2.3; if(fine&&d>-.4){ d-=(1.-texture(tN,q*vec3(.026,.032,.026)+.2).g)*.62; d-=(1.-texture(tN,q*.071).g)*.26; } else d-=.42; return clamp(d*1.5,0.,1.); }
      float hs(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      void main(){ vec3 rd=normalize(vD), ro=cameraPosition; vec3 col=skyBase(rd)*.62; float cs=max(dot(rd,uMoon),0.); float hz=exp(-abs(rd.y+.01)*13.); vec3 far=vec3(.020,.010,.052)+vec3(.20,.075,.20)*pow(cs,6.)+vec3(.040,.034,.11)*pow(cs,2.); col+=far*hz*.9+vec3(.42,.40,.66)*(pow(cs,120.)*.42+pow(cs,16.)*.07);
        col+=vec3(.5,.42,.95)*uFlash.w*.22*exp(-pow(length(rd-normalize(uFlash.xyz-ro))*2.4,2.));
        if(rd.y<.0){ float iy=1./min(rd.y,-1e-4), t0=max((Y1-ro.y)*iy,0.), t1=min((Y0-ro.y)*iy,1100.);
          if(t0<1000.){ const float n=${steps}.; float T=1.; vec3 L=vec3(0.); float ph=.26+1.5*pow(cs,6.)+2.4*pow(cs,40.); float dt0=clamp((t1-t0)/n,.7,7.), t=t0+dt0*fract(uJit+hs(gl_FragCoord.xy));
            for(float i=0.;i<n;i++){ if(t>t1||T<.012) break; float dt=dt0*(1.+(t-t0)*.004); vec3 p=ro+rd*t; float d=cl(p,true)*uDens; if(d>.004){ float s=cl(p+uMoon*2.5,true)*2.+cl(p+uMoon*7.,false)*4.+cl(p+uMoon*16.,false)*7.; float h=(p.y-Y0)/(Y1-Y0);
                vec3 lit=vec3(.50,.54,.95)*(exp(-s*.42)+.28*exp(-s*.10))*ph*1.25+mix(vec3(.002,.001,.010),vec3(.020,.014,.066),h*h)*(1.2-.6*d); vec3 fp=uFlash.xyz-p; lit+=vec3(1.25,.95,2.1)*uFlash.w*exp(-dot(fp,fp)*.00045)*(.30+.70*exp(-d*1.2)); vec3 bp=p-vec3(0.,-2.,12.); lit+=vec3(1.5,.05,.12)*uBeacon*exp(-dot(bp,bp)*.0016)*.30;
                lit=mix(lit,far*1.05,1.-exp(-t*.0026)); float a=1.-exp(-d*dt*.30); L+=T*a*lit; T*=1.-a; } t+=dt; }
            vec3 deep=mix(vec3(.002,.001,.012),far*1.05,1.-exp(-min(t1,900.)*.0026)); col=L+T*deep; } }
        o=vec4(col,1.); }` })); sky.frustumCulled = false; sky.renderOrder = -10; S.add(sky);
    // ---- hull ----
    const tex = canvasTex(2048, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 360px ' + FONT; g.textBaseline = 'middle'; g.fillText('nimbo', 420, 250); g.fillStyle = '#17ffc0'; g.save(); g.translate(210, 262); g.rotate(-.35); g.scale(165, 165); g.beginPath(); g.moveTo(1, 0); g.bezierCurveTo(1, -.1, .82, -.13, .7, -.13); g.lineTo(.28, -.13); g.lineTo(-.12, -.82); g.lineTo(-.34, -.82); g.lineTo(-.14, -.13); g.lineTo(-.58, -.13); g.lineTo(-.78, -.4); g.lineTo(-.95, -.4); g.lineTo(-.82, 0); g.lineTo(-.95, .4); g.lineTo(-.78, .4); g.lineTo(-.58, .13); g.lineTo(-.14, .13); g.lineTo(-.34, .82); g.lineTo(-.12, .82); g.lineTo(.28, .13); g.lineTo(.7, .13); g.bezierCurveTo(.82, .13, 1, .1, 1, 0); g.fill(); g.restore(); });
    const hull = new THREE.Mesh(mergeRings(ZR.flatMap((a, i) => { const b = ZR[i + 1]; if (!b) return [a]; const n = b[0] - a[0] > 10 ? 24 : 5; return Array.from({ length: n }, (_, k) => { const t = k / n, s = t * t * (3 - 2 * t); return [lerp(a[0], b[0], t), lerp(a[1], b[1], n > 5 ? t : t), lerp(a[2], b[2], t)]; }); }), CY, 84), new THREE.ShaderMaterial({ uniforms: { ...SKY, uGloss: { value: .75 }, tL: { value: tex }, uIn: { value: new THREE.Vector3(1, .5, .9) } }, vertexShader: SKIN_V.replace('attribute vec3 color;', '').replace('vC=color;', 'vC=vec3(1.);'),
      fragmentShader: `uniform sampler2D tL; uniform vec3 uIn; ${SKIN}
      float rr(vec2 p,vec2 b,float r){ p=abs(p)-b+r; return length(max(p,0.))+min(max(p.x,p.y),0.)-r; }
      void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vW); float s=sign(vW.x), y=vW.y, z=vW.z; float wz=mod(z+.62+.3125,.625)-.3125; float w=rr(vec2(wz,y-1.17),vec2(.165,.245),.15); bool row=z>-7.6&&z<20.5&&abs(vW.x)>1.5; bool hole=z>-.95&&z<12.2; if(row&&hole&&w<0.) discard;
        vec3 base=vec3(.74,.72,.90); float wave=sin(z*.16+1.)*.25; vec3 vio=vec3(.095,.035,.42); base=mix(base,vio,smoothstep(.02,-.02,y+.18-wave)); base=mix(base,vec3(.01,.85,.6),smoothstep(.05,.03,abs(y+.10-wave))); float tl=smoothstep(20.,27.,z+y*1.2); base=mix(base,vio,tl);
        vec2 q=vec2(s<0.?(z+6.6)/7.6:(-z+1.0)/7.6,(y-2.05)/1.9+.5); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec4 L=texture2D(tL,vec2(q.x,q.y)); base=mix(base,mix(vio,vec3(.01,.75,.52),step(.4,L.g-L.r+.0)),L.a); }
        float px=fwidth(z); float pl=1.-smoothstep(.005,.010+px,abs(mod(z+.31,1.25)-.625)); pl=max(pl,(1.-smoothstep(.005,.010+fwidth(y),abs(y-2.02)))*.7); pl=max(pl,(1.-smoothstep(.005,.010+fwidth(y),abs(y-.42)))*.7); base*=1.-.35*pl*smoothstep(.2,.02,px);
        base*=1.-.35*smoothstep(.05,.0,abs(w-.03))*float(row); vec3 c=paintLit(base,n,v,.72); if(row){ c+=vec3(.55,.20,.75)*exp(-max(w,0.)*17.)*.20; if(!hole&&w<0.) c=mix(uIn*vec3(.9,.42,1.1),vec3(.02,.015,.05),step(.55,fract(sin(floor((z+.93)/.625)*7.7)*91.))); }
        float ck=rr(vec2((z+10.9)*1.0,y-1.42-(z+10.9)*.42),vec2(.75,.23),.08); if(ck<0.&&z<-9.8) c=vec3(.02,.02,.05)+skyBase(reflect(-v,n))*.5+vec3(.05,.12,.12);
        gl_FragColor=vec4(c,1.); }` })); hull.frustumCulled = false; S.add(hull); this.hull = hull;
    const tun = loft([[.334, .494, .150, 0], [.350, .512, .158, .19]], 8); { const c = new Float32Array(tun.attributes.position.count * 3); for (let i = 0; i < c.length; i++) c[i] = .55; tun.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    const skin = (o = {}) => new THREE.ShaderMaterial({ uniforms: { ...SKY, uGloss: { value: o.gloss ?? .5 } }, vertexShader: SKIN_V, fragmentShader: `${SKIN} void main(){ gl_FragColor=vec4(paintLit(vC,normalize(vN)*(gl_FrontFacing?1.:-1.),normalize(cameraPosition-vW),uGloss)${o.add || ''},1.); }`, side: THREE.DoubleSide });
    const wz = []; for (let z = -.62; z < 12; z += .625) wz.push(z); const T = new THREE.InstancedMesh(tun, skin({ add: '+vec3(.22,.06,.30)*.55' }), wz.length * 2); let k = 0; for (const z of wz) for (const s of [-1, 1]) T.setMatrixAt(k++, M4(s * 2.262, 1.17, z, 0, s * Math.PI / 2, 0)); T.frustumCulled = false; S.add(T);
    // ---- wings, tail, engines: lofted aerofoils ----
    const foil = (sec, col) => { const P = [], C = [], I = [], n = 18, c = new THREE.Color(); sec.forEach(([x, y, z0, z1, th], i) => { for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2, u = .5 - .5 * Math.cos(a), t = th * (.2969 * Math.sqrt(u) - .126 * u - .3516 * u * u + .2843 * u * u * u - .1015 * u ** 4) * 5 * (a < Math.PI ? 1 : -.55); const v = sec.up ? [x + t, y, lerp(z0, z1, u)] : [x, y + t, lerp(z0, z1, u)]; P.push(...v); c.set(typeof col === 'function' ? col(i / (sec.length - 1), u) : col); C.push(c.r, c.g, c.b); } if (i) for (let j = 0; j < n; j++) { const a = (i - 1) * n + j, b = (i - 1) * n + (j + 1) % n; I.push(a, b, a + n, b, b + n, a + n); } }); const m = (sec.length - 1) * n; for (let j = 1; j < n - 1; j++) I.push(m, m + j, m + j + 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return new THREE.Mesh(g, this.wm ||= skin({ gloss: .55 })); };
    const wing = s => { const a = []; for (let i = 0; i <= 10; i++) { const t = i / 10; a.push([s * lerp(1.7, 17.6, t), lerp(-.55, .85, t * t * .55 + t * .45), lerp(3.4, 13.2, t) + (t < .3 ? 0 : 0), lerp(11.4, 15.3, Math.pow(t, .62)), lerp(.95, .20, t) * .42]); } a.push([s * 18.3, 1.25, 13.75, 15.6, .07], [s * 18.65, 2.0, 14.4, 16.0, .05], [s * 18.8, 2.75, 15.1, 16.3, .035]); return foil(a, (t, u) => t > .84 ? '#4a2fcb' : u > .78 ? '#8d89ad' : '#b7b3d2'); };
    S.add(wing(-1), wing(1)); for (const s of [-1, 1]) { const a = []; for (let i = 0; i <= 5; i++) { const t = i / 5; a.push([s * lerp(.5, 6.0, t), lerp(1.75, 2.25, t), lerp(28.4, 31.4, t), lerp(31.9, 32.9, t), lerp(.42, .12, t) * .45]); } S.add(foil(a, '#b7b3d2')); }
    const fin = []; for (let i = 0; i <= 8; i++) { const t = i / 8; fin.push([0, lerp(2.6, 9.3, t), lerp(25.2, 31.4, Math.pow(t, .86)), lerp(31.6, 33.6, t), lerp(.40, .16, t) * .5]); } fin.up = true; S.add(foil(fin, (t) => t > .46 && t < .60 ? '#17d9a8' : '#3a20b8'));
    for (const s of [-1, 1]) { const g = new THREE.LatheGeometry([[.0, 1.6], [.55, 1.5], [.62, .5], [.98, .25], [1.12, .05], [1.20, .20], [1.24, .8], [1.22, 2.0], [1.02, 3.2], [.70, 3.9], [.62, 3.9], [.40, 4.5], [0, 4.9]].map(p => new THREE.Vector2(...p)), 48), c = new Float32Array(g.attributes.position.count * 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), r = Math.hypot(p.getX(i), p.getZ(i)), q = r < .97 && y < 1.7 ? [.03, .03, .05] : y < .3 ? [.75, .74, .82] : y > 3 ? [.25, .24, .32] : [.11, .05, .45]; c.set(q, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Mesh(g, this.wm); m.rotation.x = Math.PI / 2; m.position.set(s * 6.1, -1.45, 3.6); S.add(m); const b = foil([[s * 6.1, -.4, 5.2, 9.4, .05], [s * 6.1, -.1, 5.6, 9.6, .05]], '#8d89ad'); S.add(b); }
    // ---- lights ----
    const gl = (c, r, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); S.add(m); return m; }; this.nav = [gl('#ff2040', .09, -18.8, 2.7, 15.2), gl('#20ff90', .09, 18.8, 2.7, 15.2), gl('#ffffff', .08, 0, 2.2, 33.9)]; this.strobe = [gl('#ffffff', .10, -18.75, 2.0, 16.1), gl('#ffffff', .10, 18.75, 2.0, 16.1)]; this.beacon = [gl('#ff2030', .10, 0, 3.46, 8), gl('#ff2030', .10, 0, -1.56, 9)];
    // ---- shreds of cloud that rush past ----
    const R = rng(5), N = this.nw = 26, w = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...SKY, tN: this.u.tN }, glslVersion: THREE.GLSL3, vertexShader: `out vec2 vU; out float vI,vD; void main(){ vU=uv; vI=float(gl_InstanceID); vec4 c=viewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); vec2 s=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz)); c.xy+=position.xy*s; vD=-c.z; gl_Position=projectionMatrix*c; }`,
      fragmentShader: `precision highp sampler3D; in vec2 vU; in float vI,vD; out vec4 o; uniform sampler3D tN; uniform vec4 uFlash; void main(){ vec2 p=vU-.5; float m=smoothstep(.5,.08,length(p)); float n=texture(tN,vec3(vU*.42+vI*.173,vI*.217)).r, f=texture(tN,vec3(vU*1.3+vI*.31,vI*.11)).g; float a=m*smoothstep(.42,.82,n*.8+f*.35)*.34*smoothstep(1.2,5.,vD); o=vec4(mix(vec3(.05,.035,.13),vec3(.26,.25,.50),n*f*1.4)+vec3(.5,.4,.9)*uFlash.w*.2,a); }` }), N); w.frustumCulled = false; w.renderOrder = 4; this.wisp = w; this.seed = Array.from({ length: N }, () => [(R() * 2 - 1), R(), R(), 5 + R() * 9]); S.add(w);
  }
  // t: seconds of film time
  update(t) {
    const m = M4(), L = 120; this.seed.forEach(([a, b, c, s], i) => { const z = ((c * L + t * SKY.uSpeed.value * 1.6) % L) - 62, x = (a < 0 ? -4 : 4) + a * 26, y = -7 + b * 11; m.makeScale(s * 1.9, s, 1); m.setPosition(x, y, z); this.wisp.setMatrixAt(i, m); }); this.wisp.instanceMatrix.needsUpdate = true;
    const p = (t % 1.25), st = p < .05 || (p > .14 && p < .19) ? 1 : 0, bc = Math.pow(Math.max(0, Math.sin(t * 2.9)), 10); this.strobe.forEach(o => { o.material.color.setScalar(.05 + st * 30); o.scale.setScalar(st ? 1.5 : .7); }); this.beacon.forEach(o => { o.material.color.setRGB(.2 + 22 * bc, .01 + .5 * bc, .02 + 1.0 * bc); }); SKY.uBeacon.value = bc; this.nav[0].material.color.setRGB(7, .3, .6); this.nav[1].material.color.setRGB(.3, 7, 2.4); this.nav[2].material.color.setRGB(3, 3, 3.4);
  }
}
