// SCORM 1.2 and SCORM 2004 in one. Without an LMS (website, preview) nothing happens.
// Every call is guarded: a difficult LMS must never stop the episode.
let api = null, ver = null, ended = false, finished = false, count = 0; const t0 = Date.now();
const KEY = {
  '1.2': { place: 'cmi.core.lesson_location', data: 'cmi.suspend_data', status: 'cmi.core.lesson_status', raw: 'cmi.core.score.raw', min: 'cmi.core.score.min', max: 'cmi.core.score.max', exit: 'cmi.core.exit', time: 'cmi.core.session_time' },
  '2004': { place: 'cmi.location', data: 'cmi.suspend_data', status: 'cmi.completion_status', success: 'cmi.success_status', raw: 'cmi.score.raw', min: 'cmi.score.min', max: 'cmi.score.max', scaled: 'cmi.score.scaled', exit: 'cmi.exit', time: 'cmi.session_time' },
};
function search(w) { for (let n = 0; w && n < 20; n++) { try { if (w.API_1484_11) { ver = '2004'; return w.API_1484_11; } if (w.API) { ver = '1.2'; return w.API; } } catch { /* other origin */ } try { if (w.parent && w.parent !== w) w = w.parent; else break; } catch { break; } } return null; }
const get = k => { if (!api) return ''; try { return String((ver === '2004' ? api.GetValue(k) : api.LMSGetValue(k)) || ''); } catch { return ''; } };
const set = (k, v) => { if (!api) return; try { ver === '2004' ? api.SetValue(k, String(v)) : api.LMSSetValue(k, String(v)); } catch { } };
const commit = () => { if (!api) return; try { ver === '2004' ? api.Commit('') : api.LMSCommit(''); } catch { } };
const pad = (x, n = 2) => String(x).padStart(n, '0');
export const lms = {
  init() {
    api = search(window); if (!api) try { if (window.opener) api = search(window.opener); } catch { } if (!api) return false;
    try { const r = ver === '2004' ? api.Initialize('') : api.LMSInitialize(''); if (r !== true && r !== 'true') { const e = +(ver === '2004' ? api.GetLastError() : api.LMSGetLastError()); if (e !== 103 && e !== 101) { api = null; return false; } }   // 103/101: still open after a restart inside the course
      } catch { api = null; return false; }
    const k = KEY[ver], st = get(k.status); finished = /passed|completed/.test(st); if (!finished && (ver === '2004' || /^(|not attempted|unknown)$/.test(st))) set(k.status, 'incomplete'); set(k.exit, 'suspend'); count = parseInt(get('cmi.interactions._count'), 10) || 0; commit(); addEventListener('pagehide', () => { if (!lms.keep) lms.close(); }); return true;
  },
  get active() { return !!api; },
  load() { if (!api) return null; try { return JSON.parse(get(KEY[ver].data) || 'null'); } catch { return null; } },
  save(state, place) { if (!api) return; set(KEY[ver].data, JSON.stringify(state)); if (place) set(KEY[ver].place, place); commit(); },
  answer(id, given, right, ok) {   // one decision, for reports in the LMS
    if (!api) return; const p = `cmi.interactions.${count++}.`; set(p + 'id', id); set(p + 'type', 'choice'); set(p + 'correct_responses.0.pattern', right);
    if (ver === '2004') { set(p + 'learner_response', given); set(p + 'result', ok ? 'correct' : 'incorrect'); set(p + 'timestamp', new Date().toISOString().slice(0, 19)); } else { set(p + 'student_response', given); set(p + 'result', ok ? 'correct' : 'wrong'); set(p + 'time', new Date().toTimeString().slice(0, 8)); } commit();
  },
  progress(k) { if (api && ver === '2004') { set('cmi.progress_measure', Math.round(k * 100) / 100); commit(); } },
  // the case is solved: score and completion. An earlier result never gets worse.
  complete(percent) { if (!api) return; const k = KEY[ver], p = Math.round(percent), old = parseFloat(get(k.raw)); if (!(finished && old > p)) { set(k.min, 0); set(k.max, 100); set(k.raw, p); if (k.scaled) set(k.scaled, p / 100); } if (ver === '2004') { set(k.status, 'completed'); set(k.success, 'passed'); } else set(k.status, 'completed'); finished = true; set(k.exit, ver === '2004' ? 'normal' : ''); commit(); },
  close() { if (!api || ended) return; ended = true; const s = Math.floor((Date.now() - t0) / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); set(KEY[ver].time, ver === '2004' ? `PT${h}H${m}M${s % 60}S` : `${pad(h, 4)}:${pad(m)}:${pad(s % 60)}`); commit(); try { ver === '2004' ? api.Terminate('') : api.LMSFinish(''); } catch { } },
};
