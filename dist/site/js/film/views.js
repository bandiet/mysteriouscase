// Camera positions shared by the films and the game, so that a video can end where the game goes on.
import { lerp, noise, ease } from '../engine/gfx.js';
export const VIEW = {   // from the aisle, face to face
  mara: { p: [-.10, 1.40, 5.62], l: [-1.58, 1.13, 5.98], fov: 40, pf: 58 },
  luca: { p: [.18, 1.42, .62], l: [1.56, 1.14, .98], fov: 40, pf: 58 },
  theo: { p: [-.16, 1.42, 9.06], l: [.80, 1.14, 9.74], fov: 40, pf: 58 },
  simon: { p: [.30, 1.42, 6.42], l: [-.80, 1.20, 7.28], fov: 40, pf: 58 },
  noor: { p: [-.05, 1.55, -1.25], l: [.42, 1.40, -2.45], fov: 46, pf: 62 },
};
// slow drift of a standing person
export const sway = (v, t, k = 1) => ({ ...v, p: v.p.map((x, i) => x + noise(t * .32, 20 + i) * .010 * k), l: v.l.map((x, i) => x + noise(t * .27, 30 + i) * .008 * k) });
// the two missing minutes, through Mara's eyes: phone in both hands
export const HOLD = { y: .60, z: .47, rx: -1.05, grip: -.118, back: -.060, side: .088 };   // hands behind the phone: nothing on the screen is covered
export function POV(S, t, k = 1) {   // k: 0 slightly farther, 1 settled
  S.A.mara.head.visible = false; S.A.mara.root.updateWorldMatrix(true, true); const w = (x, y, z) => S.phone.obj.localToWorld(S._pv.set(x, y, z)).toArray(), n = (a, s) => noise(t * .3, s) * a;
  return { p: w(n(.004, 1), -.004 + n(.004, 2), lerp(.50, .425, ease(k))), l: w(n(.002, 3), .002 + n(.002, 4), 0), fov: 46, pf: 46 };
}
