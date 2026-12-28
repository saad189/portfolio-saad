// Sample board for the surface library: one block per material.
import * as THREE from 'three';
import { part, paint, finish, mat } from './kit.js';
import { surf, feet, drift } from './_surfaces.js';

export const variants = ['walls', 'roofs', 'ground'];
const BOARD = {
  walls: [['brick', 'plasterWhite', 'plasterCream', 'sheetWhite', 'sheetBlue', 'wood'], ['concrete', 'plasterPink', 'plasterGreen', 'plasterOchre', 'sheetRust', 'steel']],
  roofs: [['sheetWhite', 'sheetBlue', 'sheetRust'], ['rooftile', 'sheetGreen', 'concrete']],
  ground: [['slabs', 'asphalt', 'earth', 'brick'], ['grass', 'plough', 'concrete', 'wood']],
};

export function build({ variant = 'walls', lod = 0 } = {}) {
  const g = new THREE.Group(), rows = BOARD[variant] ?? BOARD.walls, put = (n, w, h, d, o, seg = 1, off) => part(g, paint(feet(new THREE.BoxGeometry(w, h, d, seg, 1, seg), off), drift(.12)), surf(n), o);
  rows.forEach((row, j) => row.forEach((n, i) => {
    const k = i - (row.length - 1) / 2;
    if (variant === 'walls') {
      const y = j * 12, z = j * 5 - 2.5; put(n, 12, 11, 1.2, { at: [k * 13, y + 5.5 + .5, z] }, 1, [i * 3, 5.5]);
      if (n === 'steel') part(g, feet(new THREE.BoxGeometry(6, 7, .3)), surf('steel'), { at: [k * 13, y + 4, z - .7], color: 0x2f7d6b });
      if (n === 'brick') part(g, feet(new THREE.BoxGeometry(3.4, 7, .3)), surf('steel'), { at: [k * 13, y + 4, z - .7], color: 0x3d6f94 });   // a 7 ft door, for scale
    } else if (variant === 'roofs') put(n, 16, .4, 18, { at: [k * 17.5, 5 + j * 9, j * 14 - 7], rot: [-.5, 0, 0] });
    else put(n, 23, 1, 23, { at: [k * 24, .5, j * 24 - 12] }, 8);
  }));
  if (variant === 'walls') { put('concrete', 80, .5, 14, { at: [0, .25, 0] }); put('concrete', 80, 11.6, 3, { at: [0, 6.2, 4.2] }); }
  if (variant === 'roofs') rows[0].forEach((_, i) => [-1, 1].forEach(s => [[-9, 2.8], [6, 12]].forEach(([z, h]) => put('concrete', .8, h, .8, { at: [(i - 1) * 17.5 + s * 7, h / 2, z - 1] }))));
  if (variant === 'ground') part(g, new THREE.CylinderGeometry(.6, .6, 5.7, 12), mat('matte', { vertexColors: true }), { at: [0, 3.85, 0], color: 0xd8362f });   // 5.7 ft, a person's height
  return finish(g, 'surfaces');
}
