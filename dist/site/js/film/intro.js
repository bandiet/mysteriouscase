// Film 1: what happened, seen by the victim. It must not give away how.
import { THREE, clamp, lerp, ease, ss, noise } from '../engine/gfx.js';
import { Film, path, go, hand } from './film.js';
import { Caption, spaced, fit } from './fx.js';
import { MOOD, mixMood, SKY, seat, SIT, STAND } from '../world/stage.js';
import { FONT } from '../world/cabin.js';

const MOON_OUT = new THREE.Vector3(.55, .16, .80).normalize(), MOON_IN = new THREE.Vector3(-.72, .34, -.6).normalize();
export const INTRO_CUES = [   // seconds of film time; see mix.js
  ['voice', 'n1', .9], ['voice', 'n2', 10.2], ['voice', 'm1', 23.2], ['voice', 'm2', 29.7], ['voice', 'n3', 37.7], ['voice', 'o1', 55.0],
];
export function intro(ctx) {
  const { stage: S, T, V, out } = ctx, A = S.A, C = T.film, F = new Film(ctx), cap = S.cap ||= new Caption(S.scene), at = Object.fromEntries(INTRO_CUES.map(([, id, t]) => [id, t]));
  F.jit = j => { if (out) out.u.uJit.value = j; };
  const base = (t, mood, over = {}, st = {}) => { S.lights(); S.over = over; S.talk = {}; S.fx = null; Object.assign(S.state, { mara: 'a', luca: 'a', theo: 'a', simon: 'a' }, st); S.cones = .8; S.setMood(mood); S.locker(0); if (out) out.obj.visible = false; cap.hide(); SKY.uMoon.value.copy(MOON_IN); SKY.uFlash.value.w = 0; SKY.uBlue.value = 0; A.noor.root.visible = false; S.phone.obj.visible = true; A.mara.head.visible = true; S.lap.open(1); S.wild(); };
  const FRONT = ['15A', '15C'];                   // seats taken out while the camera looks Mara in the face
  const flash = (t, list) => { let w = 0; for (const [a, x, y, z, k] of list) { const u = t - a; if (u > 0 && u < .9) { const f = (Math.exp(-u * 9) + .7 * Math.exp(-Math.pow((u - .22) * 16, 2)) + .3 * Math.exp(-Math.pow((u - .42) * 13, 2))) * k; if (f > w) { w = f; SKY.uFlash.value.set(x, y, z, f); } } } return w; };
  const hold = (o = {}) => S.holdPhone('mara', S.phone.obj, o), scr = (s, k = 1, l = .42, c = '#a9b4ff') => { S.phone.show(s, C); S.phone.bright(k * .74); A.mara.root.updateWorldMatrix(true, true); S.phone.light(0, l, c); };
  const near = { y: .60, grip: -.165, back: -.02 };          // hands low, for pictures of the screen
  const PV = (x, y, z) => { A.mara.head.visible = false; A.mara.root.updateWorldMatrix(true, true); return S.phone.obj.localToWorld(new THREE.Vector3(x, y, z)).toArray(); }, py = Y => (372 - Y) * .304 / 744;
  const simonWorks = t => ({ pitch: .16 + noise(t * .4, 3) * .03, yaw: noise(t * .3, 5) * .06, gy: -.5, brow: -.2, L: [4.6, 12.4 + Math.sin(t * 9) * .12, 9.6, -.3, 0, .2], R: [-4.4, 12.4 + Math.sin(t * 8.1 + 1) * .12, 9.6, -.3, 0, -.2] });
  const chat = (msgs, o = {}) => ({ app: 'chat', name: C.mum, time: '22:46', msgs, ...o }), q3 = x => Math.round(x * 60) / 60;

  // ---- 1. over the clouds, through the window, down the aisle: one single take ----
  const K = [[0, [-47, 15, -44], [4, 0, 12], 36], [3.2, [-24, 6.8, -23], [0, .9, 6], 40], [5.5, [-9.8, 2.5, -5.4], [-2.2, 1.2, 1.3], 46], [6.9, [-4.1, 1.42, .05], [-2.0, 1.2, .82], 52], [7.55, [-2.62, 1.27, .70], [-1.2, 1.26, .90], 58], [8.1, [-1.68, 1.40, .66], [-.1, 1.42, .95], 60], [8.9, [-.42, 1.62, .70], [.22, 1.45, 2.6], 58], [9.9, [.02, 1.66, 1.55], [-.05, 1.36, 5.4], 54], [11.4, [.06, 1.58, 3.7], [-.35, 1.24, 6.9], 50], [13.1, [-.26, 1.42, 5.60], [-1.56, 1.17, 6.04], 42]];
  F.add('sky', 13.0, (t, T0) => {
    base(T0, MOOD.night, { mara: () => ({ pitch: .30, gy: -.7, smile: .35, ...hold() }), simon: simonWorks }); const v = path(K, t), inside = ss(-2.75, -2.15, v.p[0]); if (out) { out.obj.visible = v.p[0] < -2.0; out.update(T0); } SKY.uMoon.value.copy(v.p[0] < -2.2 ? MOON_OUT : MOON_IN); flash(t, [[2.1, 260, -30, 230, .9], [4.6, 150, -34, 260, .7]]);
    if (v.p[0] < -2.35) S.setMood(mixMood({ ...MOOD.cabin, haze: 0 }, MOOD.night, 0)); else S.setMood(mixMood(MOOD.cabin, MOOD.night, ss(8, 10.5, t))); S.update(T0); scr(chat([], { typed: '', keys: 1 }), 1.2, .5); S.lap.light(1, .34);
    return { ...v, pf: v.fov * 1.36, ap: lerp(.02, .012, inside) * ss(7.2, 9.5, t), grade: { exposure: lerp(.80, 1.12, inside), fade: 1 - ss(0, 1.5, t), vignette: .62 } };
  });
  // ---- 2. Mara writes home ----
  F.add('type', 2.1, (t, T0) => { base(T0, MOOD.night, { mara: q => ({ pitch: .26 + noise(q * .6, 2) * .02, yaw: -.05, gy: -.7, smile: .55, brow: .25, ...hold({ y: .605 + Math.sin(q * 11) * .0012 }) }), simon: simonWorks }); S.wild(FRONT); S.update(T0); scr(chat([], { typed: C.home, keys: 1 }), 1.2, .62, '#b7b4ff'); S.point(1, -2.4, 1.5, 5.2, '#5b6cff', .20, .5); return hand({ p: go([-1.02, 1.12, 4.86], [-1.12, 1.11, 4.96], ease(t / 2.1)), l: [-1.62, 1.13, 6.0], fov: 39, pf: 50, ap: .020, focus: 1.08, grade: { exposure: 1.12 } }, T0, .6); });
  F.add('home', 2.5, (t, T0) => {
    base(T0, MOOD.night, { mara: () => ({ pitch: .3, ...hold(near) }) }); S.update(T0); const n = Math.floor(clamp((t + .15) / .85) * [...C.home].length), s = t > .92, u = [...C.home].slice(0, n).join('');
    scr(chat([[1, C.home, q3(clamp((t - .92) / .3))], [0, C.light, q3(clamp((t - 1.75) / .35))]], { typed: s ? '' : u, keys: 1, key: s ? '' : (u.slice(-1) || '').toUpperCase(), typing: q3(clamp((t - 1.2) / .2) * (t < 1.72 ? 1 : 0)), t: q3(t) }), 1.25, .3); const y = py(430);
    return hand({ p: PV(.012, y - .040, lerp(.285, .262, t / 2.5)), l: PV(0, y - .006, 0), pp: PV(.006, y - .04, .37), pl: PV(0, y - .012, 0), fov: 40, pf: 50, ap: .005, roll: .03, grade: { exposure: 1.0, vignette: .55 } }, T0, .22, 3);
  }, { text: 1 });
  // ---- 3. four minutes later: only the clock and one small new symbol ----
  F.add('clock', 1.9, (t, T0) => {
    base(T0, MOOD.night, { mara: () => ({ pitch: .3, ...hold(near) }) }); S.update(T0); const g = t < .42 ? 0 : t < .98 ? 1 : 0, late = t > .74, tm = g ? (['22:47', '22:46', '22:4_', '22:48', '22:49', '22:50'][Math.floor((t - .42) / .1)] || '22:50').replace('_', '▮') : late ? '22:50' : '22:46';
    scr(chat([[1, C.home], [0, C.light]], { time: tm, wifi: late ? 1 : 0, bat: late ? .55 : .62 }), 1.25, .2); return hand({ p: PV(.006, .085, lerp(.205, .185, t / 1.9)), l: PV(0, .120, 0), pp: PV(0, .06, .47), pl: PV(0, .092, 0), fov: 34, pf: 34, ap: .004, roll: .05, grade: { exposure: .95, glitch: g * (.55 + .45 * Math.abs(noise(t * 19, 1))), gseed: Math.floor(T0 * 24), ca: 1 + g * 5, fade: g && Math.floor(t * 30) % 7 === 0 ? .75 : 0 } }, T0, .15, 8);
  }, { text: 1 });
  // ---- 4. the phone will not stop ----
  const buzz = t => { let b = 0; for (const a of [.45, 1.75]) { const u = t - a; if (u > 0 && u < .55) b = Math.sin(u * 190) * .0022 * (u < .25 || u > .32 ? 1 : 0); } return b; };
  F.add('buzz', 3.6, (t, T0) => {
    const up = ease((t - 1.35) / .95), look = ease((t - .75) / .5); base(T0, MOOD.night, { mara: q => ({ yaw: lerp(.62, -.02, look), pitch: lerp(-.02, .27, look), tilt: lerp(.10, 0, look), gx: lerp(.6, 0, look), gy: lerp(0, -.7, look), brow: lerp(0, .5, ss(1.2, 2, t)), smile: lerp(.2, -.1, look), ...hold({ x: buzz(t), y: lerp(.44, .60, up), z: lerp(.40, .47, up), rx: lerp(-1.45, -1.05, up) }) }), simon: simonWorks }); S.wild(FRONT); S.update(T0); const on = ss(.42, .5, t);
    scr({ app: on ? 'lock' : 'off', time: '22:50', wifi: 1, banner: [[C.ben, C.ok, q3(clamp((t - .45) / .3) * (t < 1.7 ? 1 : 0))], [C.ben, C.money, q3(clamp((t - 1.75) / .3))]] }, 1.25, .62 * on, '#c0a8ff'); S.point(1, -2.5, 1.5, 5.4, '#5b6cff', .22, .5);
    return hand({ p: go([-.62, 1.26, 4.72], [-.86, 1.18, 4.84], ease(t / 3.6)), l: go([-1.58, 1.02, 5.96], [-1.62, 1.09, 5.98], ease(t / 3.6)), fov: 41, pf: 54, ap: .014, focus: 1.40, grade: { exposure: 1.14 } }, T0, .8, 4);
  }, { text: 1 });
  F.add('ben', 1.9, (t, T0) => {   // insert: what Ben writes; the start of her line lies over it
    base(T0, MOOD.night, { mara: () => ({ pitch: .3, ...hold(near) }) }); S.update(T0); scr({ app: 'lock', time: '22:50', wifi: 1, banner: [[C.ben, C.money, 1]] }, 1.25, .3, '#c0a8ff'); return hand({ p: PV(.008, .055, lerp(.27, .25, t / 1.9)), l: PV(0, .092, 0), pp: PV(0, .03, .37), pl: PV(0, .072, 0), fov: 38, pf: 46, ap: .005, roll: -.03, grade: { exposure: .98 } }, T0, .3, 6);
  }, { text: 1 });
  F.add('what', 2.6, (t, T0) => {
    base(T0, MOOD.night, { mara: q => ({ pitch: .20 - .10 * ss(.9, 1.4, t), yaw: .04 + noise(q, 1) * .03, gy: -.6 + .3 * ss(.9, 1.4, t), brow: .9, worry: .55, smile: -.25, ...hold({ y: .615 }) }), simon: simonWorks }); S.talk = { mara: { d: V.m1, t0: 0, t: at.m1 } }; S.wild(FRONT); S.update(T0); scr({ app: 'lock', time: '22:50', wifi: 1, banner: [[C.ben, C.money, 1]] }, 1.25, .66, '#c0a8ff'); S.point(1, -2.5, 1.5, 5.4, '#5b6cff', .22, .5);
    return hand({ p: go([-1.20, 1.10, 4.94], [-1.26, 1.10, 5.00], t / 2.6), l: [-1.64, 1.15, 6.0], fov: 38, pf: 49, ap: .020, focus: 1.02, grade: { exposure: 1.12 } }, T0, 1, 9);
  }, { text: 1 });
  // ---- 5. messages that write themselves ----
  F.add('ghost', 6.4, (t, T0) => {
    const sh = ss(2.2, 5, t); base(T0, MOOD.night, { mara: () => ({ pitch: .3, ...hold({ grip: -.165, y: .60 + noise(T0 * 9, 2) * .0016 * sh, x: noise(T0 * 10, 4) * .0016 * sh }) }) }); S.update(T0); const m = [[1, C.home], [0, C.light], [1, C.stuck[0], q3(clamp((t - .7) / .3)), 1], [1, C.stuck[1], q3(clamp((t - 1.9) / .3)), 1], [1, C.nobody, q3(clamp((t - 3.3) / .3)), 1], [0, C.sent, q3(clamp((t - 5.0) / .3))]];
    scr(chat(m, { time: t > 5.6 ? '22:52' : t > 4 ? '22:51' : '22:50', wifi: 1, typing: q3(clamp((t - 4.1) / .2) * (t < 4.95 ? 1 : 0)), t: q3(t), bat: .54 }), 1.25, .3); const y = py(lerp(545, 520, ss(3, 5.5, t))), k = ease(t / 6.4);
    return hand({ p: PV(lerp(-.05, .0, k), y - .05, lerp(.315, .262, k)), l: PV(0, y + .010, 0), pp: PV(lerp(-.03, 0, k), y - .05, lerp(.42, .365, k)), pl: PV(0, y + .01, 0), fov: 40, pf: 48, ap: .0055, roll: lerp(-.07, .02, k), grade: { exposure: 1.0, vignette: .55 + .3 * sh, glitch: Math.abs(t - .7) < .05 || Math.abs(t - 1.9) < .05 || Math.abs(t - 3.3) < .05 ? .35 : 0, gseed: Math.floor(T0 * 30) } }, T0, .35 + sh * .6, 12);
  }, { text: 1 });
  F.add('lost', 1.35, (t, T0) => { base(T0, MOOD.dark, { mara: () => ({ pitch: .3, ...hold(near) }) }); S.update(T0); scr({ app: 'lost', time: '22:52', wifi: 1, k: q3(clamp(t / .25)), k2: q3(clamp((t - .45) / .3)), t: q3(t) }, 1.3, .25, '#ff2d87'); return hand({ p: PV(0, -.02, lerp(.30, .28, t / 1.35)), l: PV(0, .012, 0), pp: PV(0, -.03, .40), pl: PV(0, .01, 0), fov: 41, pf: 50, ap: .006, grade: { exposure: .95, vignette: .8 } }, T0, .5, 14); }, { text: 1 });
  F.add('fear', 2.0, (t, T0) => {
    const off = ss(.95, 1.25, t); base(T0, mixMood(MOOD.night, MOOD.dark, .7), { mara: q => ({ pitch: .14 - .12 * off, yaw: lerp(.02, .30, ease((t - 1.1) / .7)), gy: lerp(-.6, 0, off), gx: lerp(0, .45, ss(1.1, 1.6, t)), brow: 1.1, worry: .9, smile: -.35, open: .16 + .05 * off, wide: .8, blink: t > .5 && t < .6 ? 1 : 0, ...hold({ y: .61 }) }), simon: q => ({ pitch: .1 }) }); S.wild(FRONT); S.update(T0); scr(off > .5 ? { app: 'off' } : { app: 'lost', time: '22:52' }, 1.3, 0); S.point(0, -1.62, .96, 5.72, '#ff2d87', .62 * (1 - off), .2); S.point(1, -2.45, 1.45, 5.4, '#6c86ff', .34, .5);
    return hand({ p: go([-1.36, 1.10, 5.00], [-1.40, 1.11, 5.10], t / 2), l: [-1.65, 1.17, 6.0], fov: 38, pf: 48, ap: .020, focus: .92, grade: { exposure: 1.15, vignette: .75 } }, T0, 1.4, 17);
  });
  // ---- 6. nobody got on, nobody got off: every face a question ----
  const RP = [[0, [-.72, 1.34, 5.02], [-1.62, 1.22, 6.05], 54], [2.2, [-.02, 1.60, 4.7], [-1.25, 1.18, 6.3], 56], [4.4, [.26, 1.52, 6.1], [-.92, 1.14, 7.4], 58], [6.8, [-.24, 1.52, 6.2], [.92, 1.14, 7.4], 58], [9.2, [-.20, 1.56, 7.7], [.86, 1.16, 9.0], 58], [12.4, [0, 1.78, 8.0], [.1, 1.30, 12.2], 60]];
  const R = [[0, [-.72, 1.34, 5.02], [-1.62, 1.22, 6.05], 38], [2.6, [-.10, 1.72, 4.35], [-1.10, 1.22, 6.6], 42], [5.6, [.02, 1.90, 5.1], [.10, 1.14, 8.6], 40], [9.0, [.0, 1.86, 6.35], [.05, 1.12, 10.0], 38], [12.4, [.0, 1.80, 7.35], [0, 1.22, 12.4], 36]];
  F.add('faces', 12.35, (t, T0) => {
    const w = q => ({ blink: 0 }); base(T0, MOOD.dark, { mara: q => ({ pitch: .1, yaw: .25 * Math.sin(t * .9), gx: Math.sin(t * .9) * .8, brow: 1, worry: .8, ...hold({ y: .50, rx: -1.3 }) }), simon: simonWorks, laptop: () => ({ yaw: .0, pitch: .02 }), theo: () => ({ pitch: .26, gy: -.6 }) }); S.wild(FRONT); S.cones = 1.1; S.update(T0); S.phone.show({ app: 'off' }, C); S.lap.light(1, .30); const f = flash(t, [[2.9, -150, -20, 20, 1.0], [6.6, -160, -20, 60, .8], [10.3, -140, -20, 40, 1.1]]);
    S.point(0, -2.05, 1.32, 6.3 + t * .3, '#9fb0ff', .10 + f * 1.6, .5); S.point(2, .86, 1.55, 8.42, '#8f7bff', .16, .4); const v = path(R, t), foc = [[0, 1.3], [2.4, 2.3], [4.2, 3.1], [6.4, 3.2], [8.6, 2.6], [10.4, 4.0], [12.4, 4.6]]; let i = 0; while (i < foc.length - 2 && t > foc[i + 1][0]) i++; const u = ease((t - foc[i][0]) / (foc[i + 1][0] - foc[i][0]));
    const w9 = path(RP, t); return hand({ ...v, pp: w9.p, pl: w9.l, pf: w9.fov, ap: .026, focus: lerp(foc[i][1], foc[i + 1][1], u), grade: { exposure: 1.25, vignette: .8, fade: ss(11.75, 12.3, t) } }, T0, .8, 20);
  });
  // ---- 7. title ----
  F.add('title', 3.9, (t, T0) => {
    base(T0, { ...MOOD.cabin, haze: 0 }); if (out) { out.obj.visible = true; out.update(T0); } SKY.uMoon.value.set(.35, .30, .9).normalize(); const f = flash(t, [[.02, 60, -26, 150, 2.6], [1.9, -90, -28, 190, 1.0]]); S.update(T0); const k = ease(t / .5), tall = F.asp < 1;
    cap.show(F.asp, 'title' + T.lang, (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const m = w * (tall ? .84 : .74); g.fillStyle = '#fff'; g.shadowColor = 'rgba(8,2,40,.75)'; g.shadowBlur = h * .03; if (tall) { const z = fit(g, 'MYSTERIOUS', m, w * .3, 800, .02), y = h * .20; g.font = `800 ${z}px ${FONT}`; ['THE', 'MYSTERIOUS', 'CASE'].forEach((s, i) => spaced(g, s, w / 2, y + i * z * 1.08, z * .02)); g.fillStyle = '#17ffc0'; g.fillRect(w / 2 - w * .09, y + z * 2.62, w * .18, h * .003); g.font = `700 ${w * .042}px ${FONT}`; spaced(g, C.ep.toUpperCase(), w / 2, y + z * 3.2, w * .012); g.fillStyle = '#fff'; g.font = `600 ${fit(g, C.name, m, w * .062, 600)}px ${FONT}`; g.fillText(C.name, w / 2, y + z * 3.85); }
      else { const s = 'THE MYSTERIOUS CASE', z = fit(g, s, m, h * .16, 800, .05), y = h * .36; g.font = `800 ${z}px ${FONT}`; spaced(g, s, w / 2, y, z * .05); g.fillStyle = '#17ffc0'; g.fillRect(w / 2 - w * .04, y + z * .55, w * .08, h * .005); g.font = `800 ${h * .036}px ${FONT}`; spaced(g, C.ep.toUpperCase(), w / 2, y + z * 1.26, h * .012); g.fillStyle = '#fff'; g.font = `600 ${h * .046}px ${FONT}`; g.fillText(C.name, w / 2, y + z * 1.92); } }, k * (1 - ss(3.4, 3.8, t)), 1.15 + 2.2 * Math.exp(-t * 5));
    return { p: go([-70, 26, -78], [-62, 24, -70], t / 3.9), l: [16, 21, 26], pl: [2, 25, 10], fov: 42, pf: 58, grade: { exposure: .62, vignette: .75, ca: .6 + 3 * Math.exp(-t * 6), fade: ss(3.4, 3.85, t) } };
  }, { text: 1 });
  // ---- 8. you ----
  F.add('you', 5.5, (t, T0) => {
    const b = 1 - ease((t - .15) / .55) * (1 - .55 * Math.max(0, Math.sin(clamp((t - .85) / .35) * Math.PI))); base(T0, MOOD.cabin, { ...ctx.wake?.(T0) }); A.noor.root.visible = true; NOOR(S, t); S.talk = { noor: { d: V.o1, t: at.o1 } }; S.update(T0); S.point(0, -.25, 1.95, 2.95, '#ffdcc0', .42, .4); const v = YOU(t);
    return { ...v, ap: .010 * (1 - ss(4.2, 5.2, t)), focus: 1.0, grade: { exposure: 1.1, bars: clamp(b), vignette: .55 } };
  }, { text: 1 });
  return F;
}
// the last shot and the first live picture share these
export function NOOR(S, t) {
  const n = S.A.noor, k = ease((t - .5) / 1.0); n.root.position.set(lerp(.22, .02, k), STAND, lerp(2.55, 2.98, k)); n.root.rotation.y = lerp(.1, -.98, k); S.over.noor = q => ({ lean: .20 * k, pitch: .10 * k, yaw: -.12 * k, brow: .55, worry: .45, smile: 0, L: [3.6, 9.6, 5.4, 0, 0, .3], R: [-3.4, 9.9, 5.4, 0, 0, -.3] });
}
export const EYE = [-.80, 1.30, 3.62];          // the learner's eyes in seat 14C
export function YOU(t) { const a = ease((t - .55) / 1.05), s = noise(t * .4, 3) * .012, q = noise(t * .33, 7) * .010; return { p: [EYE[0] + q, EYE[1] + s, EYE[2]], l: go([-.62, 1.18, 2.4], [-.03, 1.46, 2.90], a).map((x, i) => x + [q, s, 0][i]), fov: 52, pf: 66 }; }
