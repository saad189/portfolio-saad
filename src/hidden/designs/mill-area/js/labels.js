// Label clutter (WP3d): of labels whose boxes overlap only the most important stays: the selected place, then major, the highway, room names, tier 1, tier 2, then the nearest.
// Far off only the main places keep a label; the others come in as the camera gets closer (REACH, feet from the camera).
import { Vector3 } from 'three';

const REACH = [Infinity, Infinity, Infinity, 600, 600, 450];                              // by rank, see rank()
const GAP = 8, STAY = 1.12;                                                               // px a label needs free around it to come in; how much further a label already on screen may be. Both stop flicker
const _v = new Vector3();
let dirty = false, last = 0, box = null;
// a click can select or unselect a place (main.js handles the pointerup before it), a new window size moves every label
addEventListener('click', () => { dirty = true; }); addEventListener('resize', () => { dirty = true; });

const rank = (l) => {                                                                     // 0 = the selected place's own label
  const c = l.element.classList;
  return c.contains('major') || c.contains('variant') ? 1 : c.contains('road') && l.userData.tier === 1 ? 2 : c.contains('cut') ? 3 : l.userData.tier === 2 ? 5 : 4;
};
// read every new label's size in one go, once
function measure(labels) {
  const fresh = labels.filter(l => !l.userData.w); if (!fresh.length) return;
  const host = document.createElement('div'); host.style.cssText = 'position:absolute;visibility:hidden'; box.appendChild(host);
  fresh.forEach(l => { const e = l.element; if (e.parentNode === box) return; e.style.position = 'absolute'; e.style.display = ''; host.appendChild(e); });
  fresh.forEach(l => { const u = l.userData; u.w = l.element.offsetWidth; u.h = l.element.offsetHeight; u.rank = rank(l); });
  host.remove();                                                                          // the CSS2D renderer takes each label back when it first shows it
}
// the label that names the selected place: the most important one whose nearest group with a card is that place
function ownLabel(labels, place) {
  let best = null;
  for (const l of labels) {
    if (l.userData.cutOnly || (best && best.userData.rank <= l.userData.rank)) continue;
    let p = l.parent, shown = true; while (p && !p.userData.info) { shown &&= p.visible; p = p.parent; }
    if (p === place && shown) best = l;
  }
  return best;
}

// main.js calls it at the end of updateLabels(), when l.visible is set for every label. selected = the group whose card is open, or null.
// It turns labels off; the next updateLabels() turns them on again. Only the selected place's label is ever turned on
export function declutter(labels, camera, selected) {
  if (!(box ||= document.querySelector('.css2d'))) return;
  measure(labels); camera.updateMatrixWorld();
  const W = parseFloat(box.style.width), H = parseFloat(box.style.height), list = [], kept = [];
  const own = selected && labels.some(l => l.visible) ? ownLabel(labels, selected) : null; if (own) own.visible = true;
  for (const l of labels) {
    const u = l.userData, was = u.kept; u.kept = false; if (!l.visible) continue; l.visible = false;
    l.getWorldPosition(_v); const d = _v.distanceTo(camera.position) / (was ? STAY : 1), r = l === own ? 0 : u.rank; if (d > REACH[r]) continue;
    _v.project(camera); if (_v.z > 1) continue;
    const g = was ? 0 : GAP / 2, x = (_v.x + 1) / 2 * W, y = (1 - _v.y) / 2 * H, a = u.w / 2 + g, b = u.h / 2 + g;
    if (r && (x < a || x > W - a || y < b || y > H - b)) continue;                        // cut off by the edge of the picture
    list.push({ l, r, d, x, y, a, b });
  }
  list.sort((p, q) => p.r - q.r || p.d - q.d);
  for (const p of list) if (!kept.some(k => Math.abs(k.x - p.x) < k.a + p.a && Math.abs(k.y - p.y) < k.b + p.b)) { kept.push(p); p.l.visible = p.l.userData.kept = true; }
}

// once a frame; moved = the camera moved in this frame. Return true to have updateLabels() run now (it never redraws the props or the shadows)
export function due(moved) {
  if (moved) dirty = true; if (!dirty) return false;
  const t = performance.now(); if (moved && t - last < 150) return false;                 // while it moves 6 times a second, and once more when it stops
  last = t; dirty = moved; return true;
}
