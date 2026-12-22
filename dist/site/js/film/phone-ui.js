// Everything that is shown on a phone. One painter for the film (as a texture on the 3D phone) and for the
// game (as a sharp canvas with invisible buttons on top), so both always look the same.
// Logical size 360 x 744. paint() returns the rectangles of the parts that can be tapped.
export const PW = 360, PH = 744;
const F = '"Segoe UI Variable Text","Segoe UI",system-ui,-apple-system,"SF Pro Text",Roboto,sans-serif';
const C = { ink: '#120a45', night: '#0b0633', mint: '#17ffc0', pink: '#ff2d87', violet: '#7b5cff', deep: '#4a2fcb', paper: '#f3f1ff', line: '#dcd8f4', grey: '#8c86b5', gold: '#ffcf4a' };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), out = t => 1 - Math.pow(1 - clamp(t), 3), back = t => { t = clamp(t) - 1; return 1 + t * t * (2.4 * t + 1.4); };

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function wrap(g, s, w) { const o = []; let l = ''; for (const q of s.split(' ')) { const n = l ? l + ' ' + q : q; if (g.measureText(n).width > w && l) { o.push(l); l = q; } else l = n; } o.push(l); return o; }
function text(g, s, x, y, size, color, { w = 400, align = 'left', max = 0, lh = 1.3 } = {}) {
  g.font = `${w} ${size}px ${F}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic';
  if (!max) { g.fillText(s, x, y); return 1; } const l = wrap(g, s, max); l.forEach((q, i) => g.fillText(q, x, y + i * size * lh)); return l.length;
}
function wifi(g, x, y, s, color, k = 1) { g.strokeStyle = g.fillStyle = color; g.lineWidth = s * .15; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, s * .11, 0, 7); g.fill(); for (let i = 1; i <= 3; i++) { g.globalAlpha = k * 3 > i - 1 ? 1 : .25; g.beginPath(); g.arc(x, y, s * .30 * i, -Math.PI * .75, -Math.PI * .25); g.stroke(); } g.globalAlpha = 1; }
export function plane(g, x, y, s, color, rot = 0) {   // small aeroplane, seen from above
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.fillStyle = color; g.beginPath(); g.moveTo(1, 0); g.bezierCurveTo(1, -.1, .82, -.13, .7, -.13); g.lineTo(.28, -.13); g.lineTo(-.12, -.82); g.lineTo(-.34, -.82); g.lineTo(-.14, -.13); g.lineTo(-.58, -.13); g.lineTo(-.78, -.40); g.lineTo(-.95, -.40); g.lineTo(-.82, 0); g.lineTo(-.95, .40); g.lineTo(-.78, .40); g.lineTo(-.58, .13); g.lineTo(-.14, .13); g.lineTo(-.34, .82); g.lineTo(-.12, .82); g.lineTo(.28, .13); g.lineTo(.7, .13); g.bezierCurveTo(.82, .13, 1, .1, 1, 0); g.fill(); g.restore();
}
function status(g, s, dark) {
  const c = dark ? '#fff' : C.ink; text(g, s.time, 34, 34, 16, s.timeColor || c, { w: 700 });
  g.fillStyle = '#000'; rr(g, PW / 2 - 44, 13, 88, 25, 13); g.fill();
  let x = 284; if (s.wifi) wifi(g, x, 34, 15, s.wifiColor || c); x = 304; g.strokeStyle = c; g.globalAlpha = .5; g.lineWidth = 1.4; rr(g, x, 22, 25, 13, 4); g.stroke(); g.globalAlpha = 1; g.fillStyle = c; rr(g, x + 2.5, 24.5, 20 * (s.bat ?? .62), 8, 2); g.fill(); rr(g, x + 26.5, 26, 2, 5, 1); g.fill();
}
function home(g, dark) { g.fillStyle = dark ? 'rgba(255,255,255,.55)' : 'rgba(18,10,69,.5)'; rr(g, PW / 2 - 62, PH - 13, 124, 4.5, 3); g.fill(); }
function avatar(g, x, y, r, a, b, ch) { const q = g.createLinearGradient(x - r, y - r, x + r, y + r); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); text(g, ch, x, y + r * .36, r, '#fff', { w: 700, align: 'center' }); }
const night = g => { const b = g.createLinearGradient(0, 0, 0, PH); b.addColorStop(0, '#1b1060'); b.addColorStop(1, C.night); g.fillStyle = b; g.fillRect(0, 0, PW, PH); };

const APP = {
  // s.msgs: [[side 1 me / 0 other, text, k 0..1 appearing, colour?]], s.typed: text in the input, s.typing: 0..1, s.keys: keyboard 0..1
  chat(g, s, T, R) {
    g.fillStyle = '#d9d2f6'; g.fillRect(0, 0, PW, PH); const kb = 226 * (s.keys || 0), base = PH - 74 - kb;
    g.save(); g.beginPath(); g.rect(0, 104, PW, base - 104); g.clip(); g.font = `400 17px ${F}`; let y = base - 14; if (s.typing) { const k = out(s.typing); g.globalAlpha = k; g.fillStyle = '#fff'; rr(g, 16, y - 38, 66, 36, 18); g.fill(); for (let i = 0; i < 3; i++) { g.fillStyle = C.grey; g.beginPath(); g.arc(35 + i * 14, y - 20 + Math.sin((s.t || 0) * 7 - i * .9) * 2.5, 3.6, 0, 7); g.fill(); } g.globalAlpha = 1; y -= 48 * k; }
    for (let i = s.msgs.length - 1; i >= 0; i--) {
      const [me, t, k = 1, bad] = s.msgs[i]; if (k <= 0) continue; g.font = `500 17px ${F}`; const L = wrap(g, t, 224), w = Math.max(...L.map(q => g.measureText(q).width)) + 30, h = L.length * 22 + 18, e = back(k); y -= (h + 9) * out(k); const x = me ? PW - 16 - w : 16;
      g.save(); g.globalAlpha = clamp(k * 3); g.translate(me ? x + w : x, y + h); g.scale(.6 + .4 * e, .6 + .4 * e); g.translate(-(me ? x + w : x), -(y + h)); if (bad) { g.shadowColor = 'rgba(255,45,135,.55)'; g.shadowBlur = 26 * bad; }
      g.fillStyle = me ? C.deep : '#fff'; rr(g, x, y, w, h, [18, 18, me ? 5 : 18, me ? 18 : 5]); g.fill(); g.shadowBlur = 0; L.forEach((q, j) => text(g, q, x + 15, y + 25.5 + j * 22, 17, me ? '#fff' : C.ink, { w: 500 })); g.restore();
    } g.restore();
    g.fillStyle = '#fff'; g.fillRect(0, 0, PW, 104); g.fillStyle = C.line; g.fillRect(0, 103, PW, 1); g.strokeStyle = C.deep; g.lineWidth = 2.8; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(26, 64); g.lineTo(17, 73); g.lineTo(26, 82); g.stroke(); avatar(g, 60, 73, 20, '#ff8278', C.pink, s.name[0]); text(g, s.name, 90, 70, 18, C.ink, { w: 700 }); text(g, s.sub || T.online, 90, 90, 13.5, s.sub ? C.deep : C.grey);
    g.fillStyle = '#fff'; g.fillRect(0, base, PW, PH - base); g.fillStyle = '#edeafb'; rr(g, 16, base + 12, PW - 82, 42, 21); g.fill(); const ty = s.typed; if (ty) { g.save(); g.beginPath(); g.rect(30, base + 12, PW - 112, 42); g.clip(); g.font = `400 17px ${F}`; const tw = g.measureText(ty).width, dx = Math.max(0, tw - (PW - 120)); text(g, ty, 32 - dx, base + 39, 17, C.ink); g.fillStyle = C.deep; g.fillRect(34 - dx + tw, base + 22, 2, 22); g.restore(); } else text(g, T.msg, 32, base + 39, 17, '#a9a4c9');
    g.fillStyle = ty ? C.deep : '#cfcaec'; g.beginPath(); g.arc(PW - 38, base + 33, 21, 0, 7); g.fill(); plane(g, PW - 38, base + 33, 11, '#fff', -Math.PI / 4);
    if (kb > 1) { const ky = PH - 226 + (226 - kb) + 4; g.fillStyle = '#e2def4'; g.fillRect(0, ky - 4, PW, 240); const rows = T.keys; rows.forEach((r, i) => { const n = r.length, w = 32, x0 = (PW - n * 35.2) / 2 + 1.6; [...r].forEach((c, j) => { const hot = s.key === c; g.fillStyle = hot ? '#b9aef5' : '#fff'; rr(g, x0 + j * 35.2, ky + 6 + i * 46, w, 39, 6); g.fill(); text(g, c.toLowerCase(), x0 + j * 35.2 + w / 2, ky + 32 + i * 46, 20, C.ink, { align: 'center' }); }); }); g.fillStyle = '#fff'; rr(g, 92, ky + 144, 176, 39, 6); g.fill(); }
    else home(g);
  },
  // the fake login page. s.mail / s.pass: typed text (pass is shown as dots), s.focus, s.fill: k of the "saved password" chip, s.press: button, s.load
  login(g, s, T, R) {
    const P = s.txt, b = g.createLinearGradient(0, 0, 0, PH); b.addColorStop(0, '#f6f4ff'); b.addColorStop(1, '#e6e1ff'); g.fillStyle = b; g.fillRect(0, 0, PW, PH);
    const h = g.createLinearGradient(0, 0, PW, 260); h.addColorStop(0, '#6a46ff'); h.addColorStop(1, '#3a1fb0'); g.fillStyle = h; g.fillRect(0, 0, PW, 262); g.save(); g.beginPath(); g.rect(0, 0, PW, 262); g.clip(); g.globalAlpha = .16; g.fillStyle = '#fff'; for (const [x, y, r] of [[40, 262, 60], [110, 276, 70], [200, 268, 54], [280, 280, 80], [350, 262, 60]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.globalAlpha = 1; g.restore();
    plane(g, 122, 104, 19, C.mint, -.45); text(g, P.brand, 146, 115, 33, '#fff', { w: 800 }); R.brand = [70, 72, 220, 62];
    text(g, P.head, PW / 2, 172, 23, '#fff', { w: 700, align: 'center' }); text(g, P.sub, PW / 2, 198, 14.5, '#dcd5ff', { align: 'center', max: 320 }); R.head = [20, 144, 320, 74];
    g.shadowColor = 'rgba(40,20,120,.22)'; g.shadowBlur = 26; g.shadowOffsetY = 8; g.fillStyle = '#fff'; rr(g, 18, 232, PW - 36, 312, 24); g.fill(); g.shadowBlur = 0; g.shadowOffsetY = 0;
    const field = (id, y, lab, val, dots) => { const on = s.focus === id; text(g, lab, 38, y, 14, C.ink, { w: 600 }); g.fillStyle = '#f4f2ff'; rr(g, 36, y + 9, PW - 72, 50, 13); g.fill(); g.strokeStyle = on ? C.deep : '#cfc9ef'; g.lineWidth = on ? 2.6 : 1.4; g.stroke(); let x = 52; if (dots) { g.fillStyle = C.ink; for (let i = 0; i < val; i++) { g.beginPath(); g.arc(x + 4 + i * 14, y + 34, 4.3, 0, 7); g.fill(); } x += val * 14; } else if (val) { text(g, val, x, y + 40, 17, C.ink); g.font = `400 17px ${F}`; x += g.measureText(val).width; } if (on && (s.caret ?? 1)) { g.fillStyle = C.deep; g.fillRect(x + 2, y + 23, 2, 22); } R[id] = [28, y - 18, PW - 56, 84]; };
    field('mail', 272, P.mail, s.mail || ''); field('pass', 366, P.pass, s.pass || 0, true);
    const pr = s.press || 0; g.fillStyle = pr ? '#3a1fb0' : C.deep; rr(g, 36 + pr * 3, 456 + pr * 2, PW - 72 - pr * 6, 56 - pr * 4, 28); g.fill(); if (s.load) { g.strokeStyle = '#fff'; g.lineWidth = 3.5; g.lineCap = 'round'; const a = (s.t || 0) * 7; g.beginPath(); g.arc(PW / 2, 484, 12, a, a + 4.2); g.stroke(); } else text(g, P.btn, PW / 2, 491, 19, '#fff', { w: 700, align: 'center' }); R.btn = [30, 450, PW - 60, 68];
    text(g, P.legal, PW / 2, 574, 13, '#7f79a8', { align: 'center', max: 300 }); R.legal = [30, 552, PW - 60, 48];
    text(g, P.cancel, PW / 2, 640, 18, C.deep, { w: 700, align: 'center' }); R.cancel = [90, 612, 180, 48];
    if (s.fill) { const k = out(s.fill), y = PH - 84 * k; g.fillStyle = '#d9d4f0'; g.fillRect(0, y, PW, 90); g.fillStyle = '#fff'; g.shadowColor = 'rgba(40,20,120,.25)'; g.shadowBlur = 12; rr(g, 14, y + 12, PW - 28, 46, 23); g.fill(); g.shadowBlur = 0; g.save(); g.translate(-16, 0); g.strokeStyle = C.deep; g.lineWidth = 2.6; g.beginPath(); g.arc(56, y + 35, 6.5, 0, 7); g.stroke(); g.beginPath(); g.moveTo(63, y + 35); g.lineTo(77, y + 35); g.lineTo(77, y + 41); g.moveTo(71, y + 35); g.lineTo(71, y + 40); g.stroke(); text(g, s.fillText || '', 88, y + 40.5, 15, C.ink, { w: 600 }); g.restore(); R.fill = [8, y + 6, PW - 16, 58]; }
    home(g);
  },
  // list of networks. s.nets: [[name, locked, k signal, state]]
  nets(g, s, T, R) {
    g.fillStyle = C.paper; g.fillRect(0, 0, PW, PH); text(g, 'WLAN' === s.head ? 'WLAN' : s.head, 24, 104, 32, C.ink, { w: 800 }); g.fillStyle = C.mint; rr(g, PW - 78, 80, 54, 31, 16); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(PW - 40, 95.5, 12.5, 0, 7); g.fill();
    g.fillStyle = '#fff'; rr(g, 16, 134, PW - 32, s.nets.length * 74, 20); g.fill(); s.nets.forEach(([n, , k, st], i) => { const y = 134 + i * 74; if (s.pick === i) { g.fillStyle = '#ded6ff'; rr(g, 16, y, PW - 32, 74, 20); g.fill(); } if (i) { g.fillStyle = C.line; g.fillRect(34, y, PW - 52, 1); } text(g, n, 36, y + (st ? 35 : 44), 19, C.ink, { w: 600 }); if (st) text(g, st, 36, y + 56, 13.5, C.grey); wifi(g, PW - 50, y + 46, 24, C.deep, k); R['net' + i] = [16, y, PW - 32, 74]; }); home(g);
  },
  // activity log. s.items: [[time, title, sub]], s.fillAt: index of the filled gap, s.mark
  log(g, s, T, R) {
    night(g); text(g, s.h, 24, 92, 25, '#fff', { w: 800 }); text(g, s.sub, 24, 116, 14.5, '#b9b2ea'); const n = s.items.length, H = n > 4 ? 84 : 98, D = n > 4 ? 114 : 148, y0 = 146; g.strokeStyle = 'rgba(123,92,255,.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(42, y0 + 34); g.lineTo(42, y0 + 34 + (n - 1) * D); g.stroke();
    // s.fresh: [index, k 0..1] an entry that has just been found
    s.items.forEach(([t, a, b, warn], i) => { const y = y0 + i * D, f = s.fresh?.[0] === i ? s.fresh[1] : -1; g.save(); if (f >= 0) { const e = back(f); g.globalAlpha = clamp(f * 3); g.translate(PW / 2, y + H / 2); g.scale(1.3 - .3 * e, 1.3 - .3 * e); g.translate(-PW / 2, -y - H / 2); g.shadowColor = 'rgba(255,45,135,.8)'; g.shadowBlur = 30; } g.fillStyle = f >= 0 ? '#5a1c5c' : warn ? 'rgba(255,45,135,.17)' : 'rgba(255,255,255,.09)'; rr(g, 66, y, PW - 84, H, 16); g.fill(); g.shadowBlur = 0; if (f >= 0) { g.strokeStyle = C.pink; g.lineWidth = 2; g.stroke(); } g.fillStyle = warn ? C.pink : C.violet; g.beginPath(); g.arc(42, y + 34, 9, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(42, y + 34, 3.6, 0, 7); g.fill(); text(g, t, 82, y + 26, 16, warn ? '#ff8cbb' : C.mint, { w: 800 }); const l = text(g, a, 82, y + 48, 15.5, '#fff', { w: 600, max: PW - 116, lh: 1.22 }); if (b && l === 1) text(g, b, 82, y + 68, 13.5, '#b9b2ea', { max: PW - 116, lh: 1.22 }); g.restore(); R['item' + i] = [66, y, PW - 84, H]; if (i < n - 1) R['gap' + i] = [66, y + H + 3, PW - 84, D - H - 6]; });
    home(g, 1);
  },
  // messages over a dark screen: s.lines [[text, k]]
  lost(g, s, T) {
    night(g); const k = out(s.k ?? 1); g.globalAlpha = k; g.fillStyle = 'rgba(255,45,135,.18)'; g.beginPath(); g.arc(PW / 2, 262, 58 + 5 * Math.sin((s.t || 0) * 5), 0, 7); g.fill(); g.fillStyle = C.pink; g.beginPath(); g.arc(PW / 2, 262, 42, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.arc(PW / 2, 254, 11, Math.PI, 0); g.stroke(); g.fillStyle = '#fff'; rr(g, PW / 2 - 17, 254, 34, 26, 6); g.fill();
    text(g, T.changed, PW / 2, 366, 24, '#fff', { w: 700, align: 'center', max: 290 }); g.globalAlpha = out(s.k2 ?? 1); text(g, T.out, PW / 2, 452, 18, '#c9c2f5', { align: 'center', max: 290 }); g.globalAlpha = 1; home(g, 1);
  },
  // lock screen with music, used when the phone wakes up
  lock(g, s, T) { const b = g.createLinearGradient(0, 0, PW, PH); b.addColorStop(0, '#5a37d8'); b.addColorStop(.5, '#2a1580'); b.addColorStop(1, '#0d0738'); g.fillStyle = b; g.fillRect(0, 0, PW, PH); g.globalAlpha = .5; g.fillStyle = C.pink; g.beginPath(); g.arc(310, 640, 130, 0, 7); g.fill(); g.globalAlpha = .28; g.fillStyle = C.mint; g.beginPath(); g.arc(20, 700, 110, 0, 7); g.fill(); g.globalAlpha = 1; text(g, s.time, PW / 2, 236, 82, '#fff', { w: 700, align: 'center' }); home(g, 1); },
  // mailbox: s.items [[icon colour, sender, subject, k]]
  mail(g, s, T) {
    g.fillStyle = C.paper; g.fillRect(0, 0, PW, PH); text(g, T.inbox, 24, 104, 30, C.ink, { w: 800 }); s.items.forEach(([c, a, b, k = 1], i) => { if (k <= 0) return; const e = out(k), y = 132 + i * 92 - (1 - e) * 40; g.globalAlpha = clamp(k * 2); g.shadowColor = 'rgba(40,20,120,.18)'; g.shadowBlur = 14; g.shadowOffsetY = 4; g.fillStyle = '#fff'; rr(g, 16, y, PW - 32, 80, 18); g.fill(); g.shadowBlur = g.shadowOffsetY = 0; avatar(g, 52, y + 40, 21, c, c, a[0]); text(g, a, 88, y + 34, 17, C.ink, { w: 700 }); text(g, b, 88, y + 57, 15, '#5b5487'); g.fillStyle = C.pink; g.beginPath(); g.arc(PW - 38, y + 40, 5.5, 0, 7); g.fill(); g.globalAlpha = 1; }); home(g);
  },
  off(g) { g.fillStyle = '#04020c'; g.fillRect(0, 0, PW, PH); },
};
// banner at the top: s.banner = [[who, text, k, colour]]
function banner(g, s, T) { (s.banner || []).forEach(([who, t, k, c = C.violet], i) => { if (k <= 0) return; const e = back(k), y = -90 + (138 + i * 4) * e; g.save(); g.shadowColor = 'rgba(10,4,50,.45)'; g.shadowBlur = 24; g.shadowOffsetY = 8; g.fillStyle = 'rgba(255,255,255,.97)'; rr(g, 10, y, PW - 20, 84, 24); g.fill(); g.restore(); avatar(g, 48, y + 42, 22, c, '#4a2fcb', who[0]); text(g, who, 82, y + 33, 16.5, C.ink, { w: 700 }); text(g, T.now, PW - 28, y + 32, 13, C.grey, { align: 'right' }); text(g, t, 82, y + 59, 17, C.ink); }); }

export function paint(g, W, H, s, T) {
  const R = {}; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.scale(W / PW, H / PH); APP[s.app](g, s, T, R);
  if (s.app !== 'off') { status(g, s, ['log', 'lost', 'lock', 'login'].includes(s.app)); banner(g, s, T); } if (s.dim) { g.fillStyle = `rgba(4,2,12,${s.dim})`; g.fillRect(0, 0, PW, PH); }
  if (s.tap) { const [x, y, k] = s.tap; g.globalAlpha = (1 - k) * .5; g.fillStyle = C.deep; g.beginPath(); g.arc(x, y, 14 + 30 * k, 0, 7); g.fill(); g.globalAlpha = 1; }
  g.restore(); return R;
}
