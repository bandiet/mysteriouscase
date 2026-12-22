// Night sky and cloud sea, seen through the windows (cheap version) and from outside (film version).
import { THREE } from '../engine/gfx.js';
export const SKY = { uTime: { value: 0 }, uFlash: { value: new THREE.Vector4(0, 0, 0, 0) }, uMoon: { value: new THREE.Vector3(-.72, .34, -.6).normalize() }, uBeacon: { value: 0 }, uSpeed: { value: 26 }, uRefl: { value: new THREE.Vector4(0, 0, 0, 0) }, uReflC: { value: new THREE.Vector3(1, 1, 1) }, uBlue: { value: 0 } };
export const SKYGL = `
uniform float uTime,uSpeed,uBeacon,uBlue; uniform vec4 uFlash; uniform vec3 uMoon;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
vec3 skyBase(vec3 rd){
  float y=max(rd.y,0.); vec3 c=mix(vec3(.060,.040,.150),vec3(.006,.005,.028),pow(y,.45));
  c+=vec3(.10,.035,.12)*exp(-y*9.)*(.5+.5*dot(normalize(rd.xz+1e-4),normalize(uMoon.xz)));
  float m=max(dot(rd,uMoon),0.); c+=vec3(.55,.60,.95)*(pow(m,900.)*.9+pow(m,60.)*.07+pow(m,8.)*.035); c+=vec3(2.6,2.7,3.2)*smoothstep(.99966,.99976,m);
  vec2 q=rd.xz/(abs(rd.y)+.35)*38.; vec2 id=floor(q); float s=h21(id); vec2 o=fract(q)-.5-(vec2(h21(id+7.),h21(id+3.))-.5)*.7; float tw=.75+.25*sin(uTime*2.+s*50.);
  c+=vec3(.75,.8,1.)*step(.86,s)*smoothstep(.055,.0,length(o))*tw*(s-.8)*5.*smoothstep(.02,.25,rd.y); return c; }
vec3 cloudSea(vec3 ro,vec3 rd,vec3 c){
  if(rd.y>-.002) return c; float t=95./-rd.y; vec2 p=(ro.xz+rd.xz*t)*.0085+vec2(0.,-uTime*uSpeed*.0085*.35); float far=exp(-t*.0011), soft=clamp(1.-fwidth(p.x)*1.1-fwidth(p.y)*1.1,0.,1.);
  float d=mix(.5,fbm(p),soft), e=mix(.5,fbm(p+normalize(uMoon.xz)*.24),soft); float cov=smoothstep(.32,.62,d), lit=clamp((d-e)*3.4+.40,0.,1.);
  vec3 k=mix(vec3(.022,.017,.075),vec3(.34,.35,.62),lit*lit*cov); k+=vec3(.05,.012,.09)*cov; k=mix(vec3(.010,.008,.036),k,cov);
  float fl=uFlash.w*exp(-pow(length(ro.xz+rd.xz*t-uFlash.xz)*.006,2.)); k+=vec3(.9,.75,1.5)*fl*(.25+cov);
  k+=vec3(.5,.03,.05)*uBeacon*exp(-t*.012)*cov*.25; return mix(vec3(.060,.040,.150)+vec3(.05,.018,.06),k,clamp(far*1.1,0.,1.)); }
// clouds as seen from a window seat: four banks with parallax, lit from above by the moon
float puff(vec2 p){ float a=.52,s=0.; for(int i=0;i<4;i++){ float n=vn(p); s+=a*pow(abs(2.*n-1.),.75)*1.35; p=p*2.07+vec2(17.3,9.1); a*=.46; } return s; }
vec3 banks(vec3 ro,vec3 rd){
  float u=rd.z/max(abs(rd.x),.12), v=rd.y/length(rd.xz); float sy=max(rd.y,0.); vec3 c=max(skyBase(rd)-mix(vec3(.060,.040,.150),vec3(.006,.005,.028),pow(sy,.45))-vec3(.08,.03,.10)*exp(-sy*9.),0.)+mix(vec3(.036,.034,.128),vec3(.006,.007,.040),pow(sy,.42)); float mo=.75+.45*exp(-pow((u+.8)*.9,2.));
  for(int i=0;i<4;i++){ float k=float(i), am=.020+.022*k+.008*k*k, b=-.014-.050*k-.036*k*k, f=4.4-.85*k; vec2 q=vec2((u+ro.z*(.004+.014*k))*f+uTime*(.010+.018*k*k*.6)+k*13.7,k*7.3);
    float h=b+am*(puff(q)-.52)*2.3, e=h-v, w=fwidth(v)*1.5+.0015+.002*k; float a=smoothstep(-w,w,e); if(a>0.){ float d=(b+am*(vn(q*.8)*1.5-.05)-v)/am, bl=puff(vec2(q.x*1.55,v/am*1.25+k*3.1)); float l=exp(-max(d+.35,0.)*.55)*(.50+.62*bl)*mo; vec3 col=mix(vec3(.016,.013,.062)+vec3(.012,.003,.02)*k,vec3(.250,.262,.520),clamp(l,0.,1.)); col=mix(vec3(.045,.032,.120),col,.45+.18*k);
      col+=vec3(.9,.75,1.5)*uFlash.w*(.10+.5*l)*exp(-pow((u*8.-uFlash.z*.05)*.16,2.)); c=mix(c,col,a); } }
  return c+vec3(.5,.45,.9)*uFlash.w*.05*exp(-abs(v)*5.); }
vec3 skyCol(vec3 ro,vec3 rd){ vec3 c=skyBase(rd); c+=vec3(.5,.45,.9)*uFlash.w*.10*exp(-abs(rd.y)*4.); return cloudSea(ro,rd,c); }`;
