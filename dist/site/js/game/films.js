// Plays the two films full screen. Under the last second of a film the live scene is already running with the same
// clock and the same camera, so the video only has to fade away. If a video cannot play, the film runs live instead.
import { clamp } from '../engine/gfx.js';
import { crop } from '../film/film.js';
import { INTRO_CUES } from '../film/intro.js';
import { RES_CUES } from '../film/resolution.js';

export const LEN = { intro: 59.1, resolution: 68.4 };
const CUES = { intro: INTRO_CUES, resolution: RES_CUES };
const LEAD = 1.35;                                   // seconds of live picture under the end of a film

export class Films {
  constructor({ ui, snd, T, V, base }) { Object.assign(this, { ui, snd, T, V, base }); this.v = ui.$.film; this.url = {}; this.jobs = {}; this.subs = {}; for (const k in CUES) this.subs[k] = CUES[k].flatMap(([, id, t]) => (V[id][5] || []).map(([a, s], i, l) => [t + a, t + (l[i + 1]?.[0] ?? V[id][1] - V[id][0] + .5), s])); }
  get tall() { return innerWidth / innerHeight < .8; }
  get va() { return this.fmt === 'p' ? 9 / 16 : 16 / 9; }
  // vertical field of view that matches the cropped video
  match(v) { return { ...v, vf: crop(this.fmt === 'p' ? v.pf : v.fov, this.va, innerWidth / innerHeight) }; }
  file(id, tall = this.tall) { return `${this.base}video/${id}-${this.T.lang}-${tall ? 'p' : 'l'}.mp4`; }
  // Always the whole file into memory: Cloudflare sends no byte ranges, so a streamed film could hang or could not
  // jump, and iPhones would refuse it. Without a file (url null) the film runs live in the 3D scene.
  load(id, onk) {
    const f = this.file(id); return this.jobs[f] ||= (async () => { const A = new AbortController(); (this.stops ||= {})[f] = A; try { const r = await fetch(f, { signal: A.signal }); if (!r.ok) throw new Error(r.status); const n = +r.headers.get('content-length') || 0, rd = r.body?.getReader?.(); let b; if (rd) { const l = []; let k = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; l.push(value); k += value.length; this.beat = performance.now(); if (n) onk?.(Math.min(1, k / n)); } b = new Blob(l, { type: 'video/mp4' }); } else b = await r.blob(); this.url[f] = URL.createObjectURL(b); } catch { this.url[f] = null; delete this.jobs[f]; } onk?.(1); return this.url[f]; })();
  }
  // waits for a film while data keeps coming in; stops when nothing arrives for `quiet` ms or after `max` ms
  async patient(id, quiet = 15000, max = 180000) { let over = false; const p = this.load(id).then(() => over = true), t0 = this.beat = performance.now(); while (!over) { await Promise.race([p, new Promise(r => setTimeout(r, 400))]); const t = performance.now(); if (!over && (t - this.beat > quiet || t - t0 > max)) { this.giveUp(id); return; } } }
  // the connection is too slow: stop waiting, the film will run live
  giveUp(id) { const f = this.file(id); if (!this.url[f]) this.stops?.[f]?.abort(); }
  // inside the click on the start button: phones only allow a video that was started by a touch
  unlock() { const v = this.v; this.cue('intro'); v.muted = !this.ui.o.sound; v.play().then(() => { if (!this.busy) { v.pause(); try { v.currentTime = 0; } catch { } } }).catch(() => { }); }
  pause() { this.held = this.busy && !this.v.paused; if (this.held) this.v.pause(); }
  resume() { if (this.held) { this.held = false; this.v.play().catch(() => { }); } }
  // sets the element to the first picture of a film
  cue(id) { let tall = this.tall; if (!this.url[this.file(id)] && this.url[this.file(id, !tall)]) tall = !tall; this.fmt = tall ? 'p' : 'l'; const u = this.url[this.file(id, tall)]; this.id = id; if (!u) return false; const v = this.v; if (v.dataset.u !== u) { v.dataset.u = u; v.src = u; v.load(); } return true; }
  // before(t): live picture until the video shows; under(t): live picture below its last second, t = film time
  async play(id, { under, over } = {}) {
    const { v, ui, snd } = this, len = LEN[id]; const ok = this.cue(id); this.busy = true; ui.cls('film', true); let skip = false; const mv = () => { ui.cls('quiet', false); clearTimeout(this._q); this._q = setTimeout(() => ui.cls('quiet', true), 2600); }; mv(); addEventListener('pointermove', mv); addEventListener('pointerdown', mv); ui.$.skip.onclick = () => { ui.onClick?.(); skip = true; };
    let live = !ok; if (ok) { v.muted = !ui.o.sound; try { v.currentTime = 0; } catch { } try { await this.go(v); } catch { live = true; } }
    if (live) await this.live(id, () => skip, under); else await new Promise(done => {
      let shown = false, out = false; const end = () => { if (out) return; out = true; v.classList.remove('on'); ui.$.sub.textContent = ''; setTimeout(() => { v.pause(); done(); }, 280); }, tick = () => {
        if (out) return; if (this.freeze) { v.pause(); if (this.freeze > 1) under?.(v.currentTime); requestAnimationFrame(tick); return; } if (this.tall !== (this.fmt === 'p') && v.currentTime < len - LEAD - 1) this.swap(id); const t = v.currentTime; if (!shown && t > .02) { shown = true; v.classList.add('on'); over?.(); } if (skip) { skip = false; if (t < len - LEAD - .3) v.currentTime = len - LEAD - .1; } this.sub(id, t); if (t > len - LEAD) { ui.cls('film', false); under?.(t); } if (t >= len - .06 || v.ended) { end(); return; } if (v.paused && !document.hidden && !this.wait) this.go(v).catch(() => end()); requestAnimationFrame(tick);
      }; v.onerror = end; requestAnimationFrame(tick);
    });
    this.busy = false; ui.cls('film', false); ui.cls('quiet', false); ui.$.sub.textContent = ''; removeEventListener('pointermove', mv); removeEventListener('pointerdown', mv); return { live };
  }
  // the phone was turned: the same second of the film in the other shape, as soon as that file is there
  swap(id) { if (!this.url[this.file(id)]) { if (!(this.file(id) in this.url)) this.load(id); return; } const v = this.v, t = v.currentTime, was = v.dataset.u; if (!this.cue(id) || v.dataset.u === was) return; const f = () => { try { v.currentTime = t; } catch { } }; v.addEventListener('loadedmetadata', f, { once: true }); v.play().catch(() => { }); }
  async go(v) { try { await v.play(); } catch (e) { if (e.name === 'NotSupportedError') throw e; this.wait = true; this.ui.cls('tapon', true); await new Promise((ok, no) => this.ui.$.tapon.onclick = () => v.play().then(ok, no)); this.ui.cls('tapon', false); this.wait = false; } }
  sub(id, t) { const l = this.subs[id].find(([a, b]) => t >= a && t < b), s = l ? l[2] : ''; if (this.ui.$.sub.textContent !== s) this.ui.$.sub.textContent = s; }
  // no video: the same film, drawn live, with its sound cues
  async live(id, skipped, under) {
    const { snd, T, V } = this, M = await import('../film/mix.js'), ctx = this.ctx3d(); this.fmt = this.tall ? 'p' : 'l'; const { Outside } = await import('../world/plane.js'), { Room } = await import('../world/room.js'); const S = ctx.S; ctx.W.film = true; if (id === 'intro' && !ctx.light) { S.outside ||= new Outside({ steps: 40 }); if (!S.outside.obj.parent) S.scene.add(S.outside.obj); }
    const { intro } = await import('../film/intro.js'), { resolution } = await import('../film/resolution.js'), room = id === 'resolution' ? (this.room ||= new Room(ctx.g.r)) : null, F = (id === 'intro' ? intro : resolution)({ stage: S, T, V, out: S.outside, room });
    const list = M.needs(id), B = {}; if (snd.ctx) { let there = false; const all = Promise.all(list.map(async ([k, n]) => { try { B[k + n] = await snd.buf(k, n); } catch { } })).then(() => there = true), t = performance.now(); while (!there && !skipped() && performance.now() - t < 12000) await Promise.race([all, new Promise(r => setTimeout(r, 200))]); } let from = 0, H = [], t0 = snd.now + .1; const play = () => { H.forEach(q => snd.fade(q, .1)); H = snd.ctx ? M.schedule(snd.ctx, snd.bus.sfx, id, T.lang, (k, n) => B[k + n], t0, from) : []; }; play();
    // under() puts its own picture in ctx.cut for the last second, so the clock runs in a loop of its own
    const time = () => snd.now - t0 + from; ctx.cut = () => F.live(ctx.g, clamp(time(), 0, LEN[id] - .001), this.va);
    await new Promise(done => { const tick = () => { if (skipped() && time() < LEN[id] - LEAD) { from = LEN[id] - LEAD; t0 = snd.now; play(); } const t = time(); this.sub(id, t); if (t > LEN[id] - LEAD) { this.ui.cls('film', false); under?.(Math.min(t, LEN[id])); } if (t >= LEN[id]) return done(); requestAnimationFrame(tick); }; tick(); });
    H.forEach(q => snd.fade(q, .4)); S.outside && (S.outside.obj.visible = false); ctx.W.film = false;
  }
}
