// Start: language, settings, loading, the frame loop. The story itself is in game/story.js.
import { Gfx } from './engine/gfx.js';
import { UI, h } from './game/ui.js';
import { Story, CHAPTERS } from './game/story.js';
import { Films } from './game/films.js';
import { Sound, voices } from './audio.js';
import { lms } from './lms.js';

const root = document.getElementById('app'), html = document.documentElement, q = new URLSearchParams(location.search), DEV = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const LANGS = (html.dataset.langs || 'de,en').split(','), KEY = 'mysterious-case-1';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(KEY + k) || 'null'); } catch { return null; } }, set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* private window */ } } };
const pref = store.get('-pref') || {}, pickLang = () => { const w = [q.get('lang'), pref.lang, ...(navigator.languages || [navigator.language || 'de']).map(l => l.slice(0, 2))]; return w.find(l => LANGS.includes(l)) || LANGS[0]; };
const lang = pickLang(), T = (await import(`./content.${lang}.js`)).default, coarse = matchMedia('(pointer: coarse)').matches, small = Math.min(screen.width, screen.height) < 820;
html.lang = lang; document.title = `${T.title} · ${T.name}`;
// phones and tablets: smaller textures, fewer passes; ?light=1 to try it on a computer
const light = q.has('light') ? q.get('light') !== '0' : coarse && (small || /iPad|Android|Macintosh/.test(navigator.userAgent));
const ui = new UI(root, T), snd = new Sound(lang, 'assets/'), V = voices(lang), films = new Films({ ui, snd, T, V, base: 'assets/' });
if (document.fullscreenElement === undefined && !document.fullscreenEnabled) ui.canFull = false; else ui.canFull = !!document.fullscreenEnabled;
grain(ui.$.grain);

// ---- settings --------------------------------------------------------------------------------
const full = on => { try { if (on && !document.fullscreenElement) html.requestFullscreen({ navigationUI: 'hide' }).catch(() => { }); else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => { }); } catch { } };
let started = false;
ui.onOpt = (k, v) => {
  if (k === 'sound') { snd.set('all', v ? 1 : 0); films.v.muted = !v; if (!v && !ui.o.subs) { ui.opt('subs', true); ui.autoSubs = true; } else if (v && ui.autoSubs) { ui.autoSubs = false; ui.opt('subs', false); } } if (k === 'subs') ui.root.querySelectorAll('.tog[data-k=subs]').forEach(b => b.setAttribute('aria-checked', !!v)); if (k === 'music') snd.set('music', v ? 1 : 0); if (k === 'full' && started) full(v);
  if (k !== 'full' || !started) { pref[k] = v; store.set('-pref', pref); }
};
addEventListener('fullscreenchange', () => { ui.o.full = !!document.fullscreenElement; root.querySelectorAll('.tog[data-k=full]').forEach(b => b.setAttribute('aria-checked', ui.o.full)); });
for (const k of ['subs', 'sound', 'music', 'full']) if (pref[k] !== undefined) ui.o[k] = pref[k]; ui.cls('subs', ui.o.subs); ui.$.ccs.textContent = ui.o.subs ? T.ui.on : T.ui.off; ui.onClick = () => snd.sfx('pop', { g: -19, rate: 1.5 }); addEventListener('keydown', e => { ui.keys = e.key === 'Tab' || ui.keys && !/^Arrow|^[wasd]$/i.test(e.key); }); addEventListener('pointerdown', () => ui.keys = false, true);

// ---- saved state -----------------------------------------------------------------------------
const inLms = lms.init(); let state = inLms ? lms.load() : store.get('-state'); if (state && (state.v !== 1 || !CHAPTERS.includes(state.ch))) state = null; if (state?.done) state = null;
const save = s => { const o = { v: 1, ch: s.ch, ev: s.ev, sc: s.sc, first: s.first, done: !!s.done }; if (inLms) lms.save(o, s.ch); else store.set('-state', o); };
const again = () => { if (inLms) lms.save({ v: 1, ch: 'intro', ev: [], sc: {}, first: null }, 'intro'); else store.set('-state', null); lms.keep = true; location.reload(); };
ui.onRestart = again;

// ---- start screen ----------------------------------------------------------------------------
const dev = DEV && q.get('ch') ? { v: 1, ch: q.get('ch'), ev: (q.get('ev') || '').split(',').filter(Boolean), sc: {}, first: 0 } : null;
ui.onGo = () => { started = true; snd.init(); snd.set('all', ui.o.sound ? 1 : 0); snd.set('music', ui.o.music ? 1 : 0); snd.resume(); films.unlock(); if (ui.canFull && ui.o.full) full(true); };
const go = ui.start({ langs: LANGS, resume: !!state && state.ch !== 'intro', onLang: l => { if (l === lang) return; pref.lang = l; store.set('-pref', pref); const u = new URL(location.href); u.searchParams.delete('lang'); if (u.href === location.href) location.reload(); else location.replace(u); } });
const fail = e => { console.error(e); ui.cls('failed', true); ui.$.start?.querySelector('.cta')?.replaceChildren(h('p', { class: 'err' }, T.ui.error)); };

let story = null, g = null, last = 0, avg = 16, calm = 0, step = 0; const fixed = DEV && q.has('fix'), LADDER = [1, .86, .74, .62, .5, .42];
try {
  const P = { film: 0, world: 0 }, show = () => ui.progress(.12 + .55 * P.film + .33 * P.world); show();
  const film = state && state.ch !== 'intro' || dev ? Promise.resolve() : films.load('intro', k => { P.film = k; show(); }); await new Promise(r => setTimeout(r, 60));
  g = new Gfx(ui.$.gl, { light }); size(); P.world = .3; show(); await new Promise(r => setTimeout(r, 30));
  story = window.mc = new Story({ g, ui, T, V, snd, films, light, save, lms }); story.onReplay = again; story.test = DEV && q.has('test'); P.world = .7; show(); await new Promise(r => setTimeout(r, 30));
  await story.warm(); P.world = 1; show(); await Promise.race([film, new Promise(r => setTimeout(r, 45000)).then(() => films.giveUp('intro'))]); ui.ready();
} catch (e) { fail(e); throw e; }

// ---- frame loop with a resolution that follows the speed of the device ------------------------
function size() { const w = innerWidth, H = innerHeight, max = light ? 1.15e6 : 3.3e6, d = Math.min(devicePixelRatio || 1, 2), k = Math.min(1, Math.sqrt(max / (w * H * d * d))); g.size(w, H, d * k * LADDER[step]); }
function loop(now) {
  requestAnimationFrame(loop); if (document.hidden) { last = 0; return; } const raw = last ? now - last : 16; last = now; const dt = Math.min(.1, raw / 1000); if (story.running) { story.frame(dt); if (raw < 200 && !fixed) { avg += (raw - avg) * .05; calm++; if (avg > 25 && calm > 50 && step < LADDER.length - 1) { step++; calm = 0; avg = 18; size(); } else if (avg < 14.5 && calm > 900 && step > 0 && !story.settled) { step--; calm = 0; size(); story.settled = true; } } }
}
addEventListener('resize', () => size()); addEventListener('orientationchange', () => setTimeout(size, 250));
document.addEventListener('visibilitychange', () => { const off = document.hidden; if (!started) return; if (off) { snd.ctx?.suspend?.(); films.pause(); } else { snd.ctx?.resume?.(); films.resume(); } });
requestAnimationFrame(loop);

const how = dev ? (ui.onGo && q.has('auto') ? 'dev' : await go.then(() => 'dev')) : await go; if (dev && q.has('auto')) { started = true; if (!q.has('mute')) snd.init(); }
story.preload(); if (how === 'new') { if (inLms) lms.save({ v: 1, ch: 'intro', ev: [], sc: {}, first: null }, 'intro'); state = null; }
story.run(how === 'resume' ? state : dev).catch(e => { console.error(e); });

// film grain: a small tile of noise, moved in steps
function grain(el) { const n = 220, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() + Math.random() + Math.random() - 1.5) * 150; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); el.style.backgroundImage = `url(${c.toDataURL('image/png')})`; }
