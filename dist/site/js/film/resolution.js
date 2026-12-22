// Film 2: how he did it, and the one question that would have been enough.
import { THREE, LU, clamp, lerp, ease, ss, noise } from '../engine/gfx.js';
import { Film, path, go, hand } from './film.js';
import { Caption, Waves, Stream, Neon, Mailbox, spaced, fit } from './fx.js';
import { MOOD, mixMood, SKY, seat, SIT, rowZ } from '../world/stage.js';
import { Phone } from '../world/props.js';
import { intro } from './intro.js';
import { VIEW, sway, POV, HOLD } from './views.js';
import { FONT } from '../world/cabin.js';

export const RES_CUES = [['voice', 's5', .9], ['voice', 's6', 7.7], ['voice', 's7', 15.2], ['voice', 's8', 23.4], ['voice', 's9', 30.0], ['voice', 'i1', 37.9], ['voice', 's10', 40.3], ['voice', 's11', 47.8], ['voice', 'n4', 55.2], ['voice', 'n5', 59.8]];
export function resolution(ctx) {
  const { stage: S, T, V, out, room: R } = ctx, A = S.A, C = T.film, F = new Film(ctx), at = Object.fromEntries(RES_CUES.map(([, id, t]) => [id, t])), I = intro(ctx), cap = S.cap;
  F.jit = I.jit; S._pv ||= new THREE.Vector3();
  const X = S.fxo ||= { waves: new Waves(S.scene, 6, '#ff2d87'), data: new Stream(S.scene, 700, '#17ffc0', .0072), neon: new Neon(S.scene, 1.9), phone: new Phone({ px: 1080, case: '#17b890' }), glints: glints(S) };
  const MB = ctx.mailbox ||= mailScene(R), say = (o, who, id) => { o.talk = { [who]: { d: V[id], t: at[id] } }; };
  const off = () => { X.waves.set(0, 0); X.data.set([], 0, 0); X.neon.set(0, 0); X.phone.obj.visible = false; X.glints.set(0, 0); S.cab.locker.visible = true; S.xray = false; S.sender.obj.visible = false; S.wire.visible = S.phone2.obj.visible = true; };
  const base = (t, mood, over = {}, st = {}) => { S.lights(); off(); S.over = over; S.talk = {}; S.fx = null; Object.assign(S.state, { mara: 'a', luca: 'a', theo: 'a', simon: 'a' }, st); S.cones = .8; S.setMood(mood); S.locker(0); if (out) out.obj.visible = false; cap.hide(); SKY.uMoon.value.set(-.72, .34, -.6).normalize(); SKY.uFlash.value.w = 0; SKY.uBlue.value = 0; A.noor.root.visible = false; A.mara.head.visible = true; S.phone.obj.visible = true; S.phone.show({ app: 'off' }, C); S.lap.open(0); S.wild(); };
  const caption = (key, draw, a, k) => cap2().show(F.asp, key + T.lang, draw, a, k), cap2 = () => R.cap ||= new Caption(R.scene);
  const room = (t, over, solo) => { R.cap?.hide(); R.A.inter.root.visible = !solo; R.over = { inter: q => ({ L: [3.0, 12.0, 9.0, 0, 0, .3], R: [-3.0, 12.0, 9.0, 0, 0, -.3], pitch: .04, brow: -.15, smile: -.1 }), simon: over }; R.talk = {}; SKY.uTime.value = t; };
  const TABLE = { L: [3.4, 12.0, 9.4, -.2, 0, .3], R: [-3.0, 12.0, 9.8, -.2, 0, -.3] };
  // the frame of the live scene, turned into the room: same face, same size
  const rs = seat('17C'), toRoom = v => [-(v[0] - rs.x), v[1], -(v[2] - rs.z - .02) - .14];

  // ---- 1. caught: he smiles ----
  F.add('caught', 4.6, (t, T0) => {
    base(T0, MOOD.trap, {}); say(S, 'simon', 's5'); return OPENING(S, t, T0);
  }, { text: 1 });
  // ---- 2. six months later ----
  F.add('later', 3.0, (t, T0) => {
    const k = ease((t - .35) / 2.5); room(T0, () => ({ ...TABLE, ...CAUGHT(4.6 + t), lean: .02 })); R.update(T0); const p0 = toRoom(VIEW.simon.p), l0 = toRoom(VIEW.simon.l); caption('later', (g, w, h) => { g.textAlign = 'center'; g.fillStyle = '#fff'; const z = fit(g, C.later, w * (w < h ? .8 : .5), h * (w < h ? .032 : .052), 700); g.font = `700 ${z}px ${FONT}`; g.shadowColor = 'rgba(5,2,30,.8)'; g.shadowBlur = z; g.fillText(C.later, w / 2, h * .86); g.shadowBlur = 0; g.fillStyle = '#17ffc0'; g.fillRect(w / 2 - z * .9, h * .86 + z * .62, z * 1.8, Math.max(3, z * .08)); }, ss(.6, 1.1, t) * (1 - ss(2.6, 2.95, t)), 1.1);
    return hand({ scene: R.scene, p: go(p0, [-2.05, 1.72, 2.75], k), l: go(l0, [.10, 1.02, .55], k), pp: go(p0, [-1.75, 1.75, 3.1], k), pl: go(l0, [.02, 1.05, .45], k), fov: lerp(40, 46, k), pf: lerp(58, 60, k), ap: .010, focus: lerp(1.42, 3.2, k), grade: { exposure: lerp(1.35, 1.2, k), vignette: .7 } }, T0, .5 * k, 2);
  }, { text: 1 });
  // ---- 3. "I never hacked anyone" ----
  F.add('hacked', 3.6, (t, T0) => { room(T0, q => ({ ...TABLE, lean: .05, brow: .25 + .2 * noise(q * .8, 2), smile: .25, skew: .4, yaw: .04, tilt: .05 * Math.sin(q * 1.1), R: [-4.6, 13.0 + .5 * Math.sin(q * 2.2), 9.0, -.2, 0, -.7] })); say(R, 'simon', 's6'); R.update(T0); return hand({ scene: R.scene, p: go([.78, 1.46, 2.5], [.70, 1.44, 2.35], t / 3.6), l: [-.06, 1.10, 0], pp: [.62, 1.5, 2.55], fov: 38, pf: 50, ap: .034, focus: 2.40, grade: { exposure: 1.25, vignette: .65 } }, T0, .8, 4); }, { text: 1 });
  F.add('name', 3.8, (t, T0) => { room(T0, q => ({ ...TABLE, lean: .10 * ease(t / 1.4), brow: .35, smile: .5, skew: .9 * ss(1, 2.4, t), squint: .25 * ss(1.4, 2.4, t), yaw: -.06, tilt: -.07 * ss(.4, 2, t) }), 1); say(R, 'simon', 's6'); R.update(T0); return hand({ scene: R.scene, p: go([-.30, 1.30, 1.42], [-.24, 1.28, 1.22], t / 3.8), l: [0, 1.17, .02], fov: 36, pf: 48, ap: .022, focus: 1.10, grade: { exposure: 1.25, vignette: .68 } }, T0, .7, 6); }, { text: 1 });
  // ---- 4. reconstruction: the network in the bag ----
  const REC = { ...MOOD.dark, binK: .10, coveK: .16 };
  const xray = (t, k) => { S.xray = true; S.cab.locker.visible = false; S.locker(0); for (const b of Object.values(S.bags)) b.visible = true; const p = .6 + .4 * Math.sin(t * 5.2); S.point(3, -1.12, 2.02, rowZ(15) + .38, '#ff2d87', k * (.42 + .30 * p), .16); X.waves.o.position.set(-1.38, 2.03, rowZ(15) + .40); };
  const lit = t => ({ luca: q => PH(q), '12F': () => PH0, '12A': () => PH0, '14D': () => PH0, '10D': () => PH0, '15D': () => PH0, '16F': () => PH0, '18F': () => PH0, '20C': () => PH0 }), PH0 = { pitch: .22, gy: -.6, L: [2.0, 11.6, 8.2, -.3, 0, .3], R: [-2.0, 11.6, 8.2, -.3, 0, -.3] }, PH = q => ({ ...PH0, brow: .3 });
  F.add('online', 3.4, (t, T0) => {
    base(T0, REC, lit(T0), { mara: 'a', hood: 'z' }); S.update(T0); X.glints.set(clamp(t / 2.6), T0, 1); xray(T0, ss(.8, 2.2, t)); X.waves.set(T0, ss(1.2, 2.6, t) * .8, 3.0, .28); const k = ease(t / 3.6);
    return hand({ p: go([.10, 1.86, 1.2], [.05, 1.66, 2.3], k), l: go([-.05, 1.06, 6.2], [-.42, 1.32, 6.3], k), fov: 48, pf: 66, ap: .010, focus: 3.4, grade: { exposure: 1.35, vignette: .75 } }, T0, .7, 8);
  });
  F.add('neon', 2.7, (t, T0) => {
    base(T0, REC, lit(T0)); S.update(T0); X.glints.set(1, T0, 1); xray(T0, 1); X.waves.set(T0, .9, 3.4, .28); X.neon.text('Nimbo Free WiFi'); const f = t < .12 ? 0 : t < .2 ? .8 : t < .3 ? .15 : t < .38 ? .9 : t < .5 ? .3 : 1; X.neon.m.position.set(-.10, 1.72, 5.3); X.neon.m.rotation.y = Math.PI; X.neon.m.scale.setScalar(F.asp < 1 ? .74 : 1); X.neon.set(f, T0); S.point(2, -.1, 1.55, 5.0, '#ff2d87', .5 * f, .6);
    return hand({ p: go([.05, 1.60, 2.55], [0, 1.58, 3.0], t / 2.7), l: [-.18, 1.55, 5.6], fov: 46, pf: 62, ap: .012, focus: 2.5, grade: { exposure: 1.3, vignette: .72, bloom: .7 } }, T0, .6, 11);
  });
  const q3 = x => Math.round(x * 60) / 60, hold = (who, ph, o = HOLD) => { A[who].root.add(ph.obj); ph.obj.visible = true; return S.holdPhone(who, ph.obj, o); }, PV = (who, ph, x, y, z) => { A[who].head.visible = false; A[who].root.updateWorldMatrix(true, true); return ph.obj.localToWorld(new THREE.Vector3(x, y, z)).toArray(); }, py = Y => (372 - Y) * .304 / 744;
  const heads = () => { for (const n of ['luca', 'theo']) A[n].head.visible = true; };
  F.add('tap', 2.1, (t, T0) => {   // Luca taps the free network
    heads(); base(T0, REC, { luca: () => ({ pitch: .3, ...hold('luca', X.phone) }) }); X.phone.obj.visible = true; S.update(T0); const k = clamp((t - .95) / .4); X.phone.show({ app: 'nets', time: '22:41', head: T.lang === 'de' ? 'WLAN' : 'Wi-Fi', nets: [['Nimbo OnAir', 0, 1], ['Nimbo Free WiFi', 0, 1]], pick: t > 1.0 ? 1 : -1, tap: t > .95 && k < 1 ? [250, 248, q3(k)] : null }, C); X.phone.bright(.80); X.phone.light(0, .3, '#b7b4ff'); const y = py(196);
    return hand({ p: PV('luca', X.phone, .02, y - .035, lerp(.275, .225, t / 2.1)), l: PV('luca', X.phone, 0, y + .002, 0), pp: PV('luca', X.phone, .01, y - .05, .355), pl: PV('luca', X.phone, 0, y - .015, 0), fov: 40, pf: 50, ap: .005, roll: .03, grade: { exposure: 1.0, vignette: .6 } }, T0, .3, 13);
  }, { text: 1 });
  // ---- 5. the page that asks for too much ----
  F.add('page', 4.0, (t, T0) => {
    heads(); base(T0, REC, { luca: () => ({ pitch: .3, ...hold('luca', X.phone) }) }); X.phone.obj.visible = true; S.update(T0); const M = 'luca@mail.example', n = Math.floor(clamp((t - .15) / 1.1) * M.length), d = Math.floor(clamp((t - 1.6) / 1.2) * 11), pr = t > 3.15 && t < 3.4 ? 1 : 0;
    X.phone.show({ app: 'login', time: '22:42', wifi: 1, txt: T.page, mail: M.slice(0, n), pass: d, focus: t < 1.4 ? 'mail' : t < 3 ? 'pass' : '', press: pr, load: t > 3.4 ? 1 : 0, t: t > 3.4 ? q3(t) : 0 }, C); X.phone.bright(.80); X.phone.light(0, .3, '#a9a0ff'); const y = py(lerp(330, 400, ease((t - 1) / 1.6)));
    return hand({ p: PV('luca', X.phone, -.012, y - .035, lerp(.34, .285, ease(t / 4))), l: PV('luca', X.phone, 0, y - .004, 0), pp: PV('luca', X.phone, 0, y - .05, .40), pl: PV('luca', X.phone, 0, y - .01, 0), fov: 40, pf: 50, ap: .005, roll: -.02, grade: { exposure: 1.0, vignette: .6 } }, T0, .3, 15);
  }, { text: 1 });
  const lp = seat('11F'), end = new THREE.Vector3(-1.32, 2.03, rowZ(15) + .40), arcs = [['11F', 0], ['12A', .1], ['14D', .2], ['16A', 0], ['12F', .15], ['16F', .1]].map(([s, h]) => { const p = seat(s); return new THREE.CatmullRomCurve3([new THREE.Vector3(p.x, .82, p.z - .44), new THREE.Vector3(p.x * .85, 1.45, p.z - .50 + (end.z - p.z) * .08), new THREE.Vector3(p.x * .35 - .2, 1.98 - h, lerp(p.z, end.z, .55)), end]); });
  F.add('give', 2.7, (t, T0) => {
    heads(); base(T0, REC, { ...lit(T0), luca: () => ({ pitch: .24, gy: -.5, smile: .4, ...hold('luca', X.phone) }) }); X.phone.obj.visible = true; S.update(T0); X.phone.show({ app: 'login', time: '22:42', wifi: 1, txt: T.page, mail: 'luca@mail.example', pass: 11, load: 1, t: 1 }, C); X.phone.bright(.8); X.glints.set(1, T0, 1); xray(T0, 1); X.waves.set(T0, .5, 1.4, .4); X.data.set(arcs, T0, ss(0, 1.5, t), { speed: .42, spread: .10, to: clamp(.15 + t * .75) }); X.phone.light(0, .5, '#17ffc0'); const k = ease(t / 2.8);
    return hand({ p: go([.32, 1.42, -.05], [.16, 1.74, .42], k), l: go([1.1, 1.12, 1.6], [-.55, 1.62, 5.0], k), fov: 50, pf: 68, ap: .010, focus: lerp(1.5, 4.4, k), grade: { exposure: 1.35, vignette: .72, bloom: .65 } }, T0, .7, 17);
  }, { text: 1 });
  // ---- 6. the mailbox is the key to everything ----
  F.add('mailbox', 7.5, (t, T0) => {
    const h = [3.0, 4.0, 5.0, 5.8].map(a => clamp((t - a) / .55)), tall = F.asp < 1; MB.light(T0); MB.box.set(T0, clamp(t / 1.5), h, tall); MB.dots(T0); const L = [C.bank, C.shop, C.social, C.photos], P = tall ? [[.225, .265], [.775, .265], [.225, .735], [.775, .735]] : [[.235, .335], [.765, .335], [.235, .70], [.765, .70]], a = [3.0, 4.0, 5.0, 5.8].map(x => q3(clamp((t - x - .1) / .3)));
    MB.cap.show(F.asp, 'mail' + T.lang + a.join(), (g, w, H) => { g.textAlign = 'center'; g.textBaseline = 'middle'; a.forEach((k, i) => { if (!k) return; const z = tall ? w * .036 : H * .029, y = H * P[i][1] + (tall ? H * .085 : H * .135) - (1 - ease(k)) * z, s = C.forgot; g.globalAlpha = k; g.font = `700 ${z}px ${FONT}`; const m = Math.min(g.measureText(s).width + z * 1.8, w * .46), x = clamp(w * P[i][0], m / 2 + w * .02, w - m / 2 - w * .02); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - m / 2, y - z * 1.05, m, z * 2.1, z * 1.05); g.fill(); g.fillStyle = '#c0186a'; g.fillText(s, x, y + z * .05, m - z); }); g.globalAlpha = 1; }, 1 - ss(7.1, 7.45, t), 1);
    return hand({ scene: MB.scene, p: go([0, .10, 3.5], [0, .02, 3.05], ease(t / 7.5)), pp: go([0, .06, 3.9], [0, .02, 3.5], ease(t / 7.5)), l: [0, 0, 0], fov: 40, pf: 50, ap: .012, focus: 3.2, grade: { exposure: 1.15, vignette: .7, bloom: .6 } }, T0, 1.4, 19);
  }, { text: 1 });
  // ---- 7. why? ----
  F.add('why', 2.6, (t, T0) => { room(T0, () => ({ ...TABLE, smile: .3, skew: .5, lean: .02 })); R.over.inter = q => ({ L: [3.0, 12.0, 9.0, 0, 0, .3], R: [-3.0, 12.0, 9.0, 0, 0, -.3], pitch: .05, brow: -.2, smile: -.12, lean: .06 * ease(t / 1.2) }); say(R, 'inter', 'i1'); R.update(T0); return hand({ scene: R.scene, p: [-.62, 1.42, -.86], l: [.10, 1.10, 1.5], pp: [-.95, 1.52, -.55], pl: [.06, 1.08, 1.5], fov: 40, pf: 52, ap: .030, focus: 2.35, grade: { exposure: 1.3, vignette: .68 } }, T0, .7, 21); }, { text: 1 });
  F.add('curious', 7.0, (t, T0) => {
    const d = ss(2.6, 3.8, t), u = ss(5.6, 6.6, t); room(T0, q => ({ ...TABLE, lean: lerp(.02, .07, d), pitch: .20 * d * (1 - u) + .02, gy: -.8 * d * (1 - u), smile: lerp(.35, -.15, d), skew: .5 * (1 - d), brow: lerp(.3, .1, d), worry: .45 * d, yaw: .10 * d * (1 - u), blink: (t > 4.6 && t < 4.75) ? 1 : 0 }), 1); say(R, 'simon', 's10'); R.update(T0);
    return hand({ scene: R.scene, p: go([.36, 1.30, 1.60], [.22, 1.24, 1.16], ease(t / 7)), l: go([-.02, 1.13, 0], [0, 1.15, .02], ease(t / 7)), fov: 37, pf: 49, ap: .022, focus: lerp(1.5, 1.06, ease(t / 7)), grade: { exposure: 1.25, vignette: lerp(.62, .8, d) } }, T0, .6, 23);
  }, { text: 1 });
  F.add('one', 4.1, (t, T0) => { const k = ss(.1, .8, t); room(T0, q => ({ ...TABLE, lean: .06, pitch: .10 * (1 - k), gy: -.5 * (1 - k), smile: -.05, brow: .5 * k, worry: .35, yaw: -.12 * k, tilt: .06 * k, gx: -.2 * k }), 1); say(R, 'simon', 's11'); R.update(T0); return hand({ scene: R.scene, p: go([-.86, 1.26, 1.10], [-.78, 1.24, 1.02], t / 4.1), l: [.0, 1.15, .04], pp: [-.70, 1.26, 1.16], fov: 36, pf: 47, ap: .024, focus: 1.12, grade: { exposure: 1.25, vignette: .72 } }, T0, .6, 25); }, { text: 1 });
  // ---- 8. the man who asked ----
  const WIDE = ['18D', '18F'], theoM = { ...MOOD.night, haze: .010 };
  F.add('ask', 4.3, (t, T0) => {
    heads(); const sh = Math.sin(clamp((t - .5) / 1.3) * Math.PI * 3) * (t > .5 && t < 1.8 ? 1 : 0), pr = t > 2.35 && t < 2.6 ? 1 : 0; base(T0, theoM, { theo: () => ({ pitch: .20 - .04 * ss(2.6, 3.2, t), gy: -.6, brow: .7, squint: .3, smile: -.15 + .4 * ss(2.7, 3.4, t), yaw: sh * .12, ...hold('theo', X.phone, { ...HOLD, grip: -.10 }) }) }); X.phone.obj.visible = true; S.book.visible = false; S.wild(WIDE); S.wire.visible = S.phone2.obj.visible = false; S.update(T0); X.phone.show(t < 2.7 ? { app: 'login', time: '21:58', wifi: 1, txt: T.page, mail: '' } : { app: 'nets', time: '21:58', head: T.lang === 'de' ? 'WLAN' : 'Wi-Fi', nets: [['Nimbo OnAir', 0, 1], ['Nimbo Free WiFi', 0, 1]] }, C); X.phone.bright(.85); X.phone.light(0, .6, '#b9b0ff'); S.point(1, 1.5, 1.6, 9.0, '#ffd9b8', .22, .4);
    return hand({ p: go([.42, 1.24, 8.58], [.50, 1.20, 8.72], t / 4.3), l: [.84, 1.10, 9.74], fov: 38, pf: 50, ap: .018, focus: 1.16, grade: { exposure: 1.18, vignette: .6 } }, T0, .8, 27);
  }, { text: 1 });
  F.add('book', 4.2, (t, T0) => {
    heads(); const k = ease((t - .3) / 1.1); base(T0, theoM, { theo: q => ({ pitch: lerp(.12, .22, k) - .16 * ss(2.4, 3.2, t), gy: -.5 + .5 * ss(2.4, 3.2, t), smile: .55, brow: .35, L: [3.0, 10.6, 8.7, -.6, 0, .4], R: [-3.0, 10.6, 8.7, -.6, 0, -.4] }) }); S.book.visible = true; S.wild(WIDE); S.wire.visible = S.phone2.obj.visible = false; S.update(T0); S.point(0, .95, 1.75, 9.2, '#ffe0b8', .40, .3); S.point(1, 1.6, 1.5, 9.2, '#ffd9b8', .16, .4);
    return hand({ p: go([.30, 1.34, 8.50], [.10, 1.46, 8.05], ease(t / 4.2)), l: go([.86, 1.10, 9.74], [.80, 1.10, 9.8], ease(t / 4.2)), fov: 39, pf: 52, ap: .018, focus: lerp(1.38, 1.86, ease(t / 4.2)), grade: { exposure: 1.2, vignette: .62 } }, T0, .8, 29);
  });
  // ---- 9. back to the two missing minutes ----
  const RW = [['faces', 11, 5, .8], ['fear', 1.7, .2, .5], ['ghost', 6.2, .6, 1.2], ['ben', 1.6, .2, .45], ['buzz', 3.4, .5, .75], ['home', 2.4, .4, .9]], RL = RW.reduce((a, r) => a + r[3], 0);
  F.add('rewind', RL, (t, T0) => {
    heads(); off(); S.book.visible = true; let u = t, r = RW[0]; for (const q of RW) { r = q; if (u < q[3]) break; u -= q[3]; } const s = I.shots.find(x => x.id === r[0]), k = clamp(u / r[3]), tl = lerp(r[1], r[2], k); I.asp = F.asp; I.sub = F.sub; const v = s.draw(tl, s.a + tl), n = Math.min(5, Math.floor(t / RL * 6)), cl = ['22:52', '22:51', '22:50', '22:49', '22:48', '22:47'][n], edge = Math.min(u, r[3] - u) < .07 ? 1 : 0;
    cap.show(F.asp, 'rw' + cl, (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'; const z = w < h ? w * .30 : h * .36; g.font = `800 ${z}px ${FONT}`; g.fillStyle = 'rgba(255,255,255,.95)'; g.shadowColor = '#7b5cff'; g.shadowBlur = z * .25; g.fillText(cl, w / 2, h / 2); }, .92, 1.25);
    return { ...v, ap: 0, grade: { ...v.grade, exposure: (v.grade?.exposure || 1) * .72, sat: .72, glitch: .30 + .5 * edge, gseed: Math.floor(T0 * 24), ca: 5, vignette: .85 } };
  }, { text: 1 });
  F.add('pov', 4.2, (t, T0) => {
    heads(); off(); S.book.visible = true; base(T0, MOOD.night, { mara: () => ({ pitch: .3, ...S.holdPhone('mara', S.phone.obj, HOLD) }) }); S.update(T0); MINUTE(S, T, t); const v = POV(S, T0, ease(t / 1.6));
    return { ...v, ap: .004 * (1 - ss(2.6, 3.8, t)), focus: .43, grade: { exposure: 1.0, vignette: .55, glitch: t < .25 ? .6 * (1 - t / .25) : 0, gseed: Math.floor(T0 * 24) } };
  }, { text: 1 });
  return F;
}
// Mara's phone at 22:47; the game goes on with the same function
export function MINUTE(S, T, t, o = {}) { S.phone.show({ app: 'login', time: '22:47', wifi: 1, bat: .60, txt: T.page, mail: 'mara@mail.example', pass: 0, focus: 'pass', caret: Math.floor(t * 1.8) % 2 ? 0 : 1, fill: Math.round(clamp((t - 2.0) / .45) * 60) / 60, fillText: T.back.fill, ...o }, T.film); S.phone.bright(.80); S.phone.light(0, .30, '#b7b0ff'); }
// first shot; the live scene under the video uses it too, so the change from 3D to film cannot be seen
export function OPENING(S, t, T0) {
  const b = ss(.15, .9, t), sw = Math.pow(Math.max(0, Math.sin(t * 4.4)), 3), sw2 = Math.pow(Math.max(0, Math.sin(t * 4.4 + 2.2)), 3); S.setMood(mixMood(MOOD.trap, MOOD.dark, b * .8)); S.over = { simon: () => CAUGHT(t) }; S.lap.open(0); S.update(T0);
  SKY.uBlue.value = b * (sw * 5 + sw2 * 2.4); S.point(1, -1.75, 1.45, 6.55, '#2f6bff', b * (sw * 1.5 + .06), .4); S.point(2, .3, 1.75, 6.3, '#3a5cff', b * (sw2 * 1.1 + .10), .5); S.point(0, .1, 1.7, 6.7, '#ffd9c8', .16, .4);
  return { ...sway(VIEW.simon, T0), ap: .012 * b, focus: 1.42, grade: { exposure: lerp(1.1, 1.18, b), vignette: lerp(.5, .72, b) } };
}
// how he looks when he is found out; t = 0 is the first frame of the film
export function CAUGHT(t) { const k = ss(.1, .9, t); return { yaw: -.46, pitch: .02, tilt: .04 * k, brow: lerp(.75, .25, k), worry: lerp(.55, 0, k), smile: lerp(-.3, .55, k), skew: .8 * k, squint: .18 * k, gx: -.15 }; }

let _halo; const HALO = () => { if (_halo) return _halo; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,255,255,.38)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return _halo = new THREE.CanvasTexture(c); };
// small bright screens in the hands of the others
function glints(S) {
  const list = ['12F', '12A', '14D', '10D', '15D', '16F', '18F', '20C', '11F', '16A'], o = list.map((s, i) => { const p = seat(s), m = new THREE.Mesh(new THREE.PlaneGeometry(.125, .26), new THREE.MeshBasicMaterial({ color: '#000' })), b = new THREE.Mesh(new THREE.BoxGeometry(.14, .275, .012), new THREE.MeshBasicMaterial({ color: '#0a0716' })), g = new THREE.Group(); b.position.z = -.008; g.add(m, b); const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO(), color: '#8fa2ff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); h.scale.setScalar(.95); h.position.set(0, .16, .10); g.add(h); g.userData.h = h; g.position.set(p.x, .77, p.z - .42); g.rotation.set(-1.0, Math.PI, 0, 'YXZ'); g.visible = false; S.scene.add(g); return [g, m, s, i]; });
  return { set(k, t, all) { for (const [g, m, s, i] of o) { const on = k > 0 && s !== '11F' && s !== '16A', q = clamp((k * list.length - i) * 2); g.visible = on; g.userData.h.material.opacity = .30 * q * (.92 + .08 * Math.sin(t * 6 + i)); m.material.color.set('#b9c4ff').multiplyScalar(q * (1.1 + .1 * Math.sin(t * 7 + i * 2))); } if (k > 0) { S.point(1, 1.45, 1.02, 2.0, '#9fb0ff', .28 * clamp(k * 3), .25); S.point(0, -1.5, 1.02, 1.95, '#9fb0ff', .24 * clamp(k * 3 - 1), .25); } } };
}
function mailScene(R) {
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#080421'); sc.environment = R.scene.environment; sc.environmentIntensity = .5; const box = new Mailbox(sc), cap = new Caption(sc), N = 160, d = new THREE.InstancedMesh(new THREE.SphereGeometry(.010, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#6a4fe0').multiplyScalar(1.6) }), N), m = new THREE.Matrix4(); d.frustumCulled = false; sc.add(d);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.ShaderMaterial({ depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; void main(){ float r=length(u); gl_FragColor=vec4(mix(vec3(.10,.045,.34),vec3(.010,.005,.045),smoothstep(0.,.75,r)),1.); }' })); halo.position.z = -2.2; sc.add(halo);
  return { scene: sc, box, cap, light(t) { R.light(1); LU.uTC.value[2].multiplyScalar(.55); LU.uTA.value[2].set(0, 2.6, -1, 3); LU.uTC.value[3].set(0, 0, 0); LU.uPA.value[0].set(.8, 1.2, 2.4, .5); LU.uPC.value[0].multiplyScalar(4); LU.uPA.value[1].set(-1.8, .4, 1.0, .5); LU.uPA.value[2].set(1.8, -.2, 1.0, .5); }, dots(t) { for (let i = 0; i < N; i++) { const a = i * 2.39996, r = .8 + (i * .618 % 1) * 2.6; m.makeTranslation(Math.cos(a + t * .02) * r, Math.sin(a + t * .02) * r * .8 + Math.sin(t * .5 + i) * .05, -1.8 + (i * .37 % 1) * 3.2); d.setMatrixAt(i, m); } d.instanceMatrix.needsUpdate = true; } };
}
