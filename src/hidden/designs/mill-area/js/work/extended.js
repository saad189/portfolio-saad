// Extended and Super Extended Land at work. The format is at the top of js/work.js, a worked example is current.js; how to check it: node scripts/mill-check/work-check.mjs extended (or super)
import current from './current.js';

const EXT = { extOnly: true }, SUP = { superOnly: true };

// the front gate, wide so that the back wheels clear its pillars; the back gate from and to the villages' road
const IN = ['road', [203.5, 609.9, 35], [211.5, 550], [214, 515]], OUT = [[203, 490], [209, 545], [209, 610.8, 26], 'road'];
const GATE = [[655, -8], [655, -57], [448, -57.2], [424, -61.6], [300, -61.6]], LEAVE = [[470, -56], [651.5, -56, 12], [651.5, -8]];
// the circuit of the flow diagram: down the main road, round the silos, over weighbridge 2. North of the silos the drawn lane has the canopy's posts and the pre-cleaner in it, so all go
// through the canopy over the grate; and nothing as long as a truck gets from there straight onto the scale: it backs out of the gate once
const SOUTH = [[213.5, -178], [300, -180], [422.87, -188], [422.44, -128.58], [432.98, -57.81, 17.07], [403.72, -24.65], 'back', [431.52, -61.6, 62.91], [457.69, -61.6], 'ahead', [300, -61.6]], SCALE = { at: [390, -61.6], wait: 8 };
const TRUCK = { as: 'truck', size: .86 };

// both floors have the same lanes, Super's is 75 ft longer to the south: y = the middle of the tipping band
const paddy = (id, when, start, y, x) => ({ id, ...TRUCK, load: 'paddy sacks', seed: 1, start, when, stops: [SCALE, { at: [177.65, y + 12], wait: 68, full: false }],
  way: [...IN, ...SOUTH, [213.5, -61.6], [x + 1, y + 37], [x, y - 34], 'back', [x, y + 12, 20], [170, y + 12], 'ahead', [212, y + 12], [201.5, y + 67], ...OUT] });
const trolley = (id, when, start, y, out) => ({ id, as: 'tractor', seed: 1, start, when, stops: [SCALE, { at: [150, y], wait: 30, full: false, tip: true }],
  way: [...GATE, [213.5, -61.6], [213.5, -146], [185, -146], [185, y], [133, y], ...out, [201.5, -49.5], [446, -50.8], ...LEAVE] });

// two or three men in a ring between a truck's tail and a stack: take at a (looking at p), out, put at b (looking at q), back; n = how often each man. how: ['low', 'high'] loads, left out unloads.
// till: [vehicle, stop, seconds after it came for the first man; left out 3]. Before and after they stand in a row: rest = the first place, the step to the next, and the lane (an x) by which each comes to his place, where it is narrow
const N = 0, W = Math.PI / 2, S = Math.PI, E = -W;
const gang = (id, load, when, till, n, gap, [x, y, dx, dy, lane], [a, p], out, [b, q], back, how = []) => n.map((times, i) => {
  const at = [x + i * dx, y + i * dy], own = lane ? [[lane, at[1]]] : [];
  return { id, load, when, as: 'worker', seed: 1 + i, at, steps: [['till', [till[0], till[1], (till[2] ?? 3) + i * gap]], ...Array.from({ length: times }, (_, j) => [['go', ...(j ? back : [...own, back.at(-1)]), a], ['take', p, how[0]], ['go', ...out, b], ['put', q, how[1]]]).flat(), ['go', ...back.slice(0, -1), ...own]] };
});
// along a drying row and back beside it
const rake = (id, x, y1, y2, start, more) => ({ id, as: 'worker', seed: 1 + start % 3, at: [x - 2, y1], start, steps: [['rake', [x - 2, y2], .62], ['go', [x + 2.5, y2 + 1]], ['rake', [x + 2.5, y1 + 1], .62]], ...more });
// the sacks of the paddy truck go on the floor behind its tail
const unload = (id, when, y) => gang('unload' + id.at(-1), 'jute', when, [id, 1], [4, 3, 3], 5.7, [147, y + 9, 0, -2.6], [[162.4, y], E], [[160.4, y - 3], [156.6, y - 3]], [[154.6, y - 1], W], [[154, y + 4], [160.4, y + 4.6]]);
// the heap of the trolley: two men, one on each side, step closer as it gets smaller, and a drying layer grows south of it
const spread = (id, when, y) => [1, -1].map((e, i) => { const at = (r) => [169 + e * r, y - r * .4]; return { id: 'spread' + id.at(-1), when, high: i > 0, as: 'worker', seed: 1 + i, at: [169 + e * 12, y - 12], steps: [['till', [id, 1, 35 + i * 4], [169, y]], ...[[5.9, 21], [4.8, 18], [3.4, 13]].flatMap(([r, s]) => [['go', at(r)], ['do', 'shovel', s, [169, y]]])] }; });
const heap = (id, when, y) => [{ id: 'heap' + id.at(-1), as: ['paddyheap', 'heap'], seed: 1, at: [169, y, .3], scale: [.7, .66, .7], from: [id, 1], keep: 26, gone: 58, when }, { id: 'heap' + id.at(-1), as: ['paddyheap', 'spread'], seed: 1, at: [169, y - 9.6, .3], scale: [1.1, 1, .75], from: [id, 1], wait: 42, up: 54, keep: 60, gone: 40, when }];

export default {
  when: { back: true, ultraOff: true },
  floor: [[8, -265, 193, -25, .3], [193, -265, 195.5, -25, 0], [440, -720, 660, 30, .1], [360, -67, 420, -57, .4], [220, 0, 239, 110, .2], [178, 16, 195.5, 110, .3], [68, 192, 184, 388, .3], [.6, 85, 43, 168, 2], [232, -334, 438.5, -329, .5], [242, -363, 436.6, -358, .5],
    [360, 29, 440, 99, .8]],                                                                 // the flour mill's ground floor, for its people of the Current Land,
  routes: [
    // rice and flour go out: loaded at the docks, weighed at the back gate, out in front
    { id: 'riceE', ...TRUCK, load: 'tarpaulin', full: false, seed: 1, start: 224, stops: [{ at: [187.2, 62], wait: 70, full: true }, SCALE], way: [...IN, [214, 133], [187.2, 96], [187.2, 30], [213.5, -12], ...SOUTH, [201.5, -61.6], ...OUT] },
    { id: 'flourE', ...TRUCK, load: 'tarpaulin', full: false, seed: 3, start: 26, stops: [{ at: [228.8, 67], wait: 70, full: true }, SCALE], way: [...IN, [214, 142], [228.8, 105], [228.8, 57], [213.3, 20], ...SOUTH, [201.5, -61.6], ...OUT] },
    // wheat by trolley from the villages into the pit in front of the silos
    { id: 'wheatE', as: 'tractor', seed: 2, start: 214, stops: [SCALE, { at: [420.5, -139], wait: 34, full: false, tip: true }], way: [...GATE, [213.5, -61.6], [213.5, -178], [400, -180], [424, -184], [420.5, -143], [421, -110], [428.5, -84], [428.5, -50.5], [450, -50.5], ...LEAVE] },
    // dried and bagged paddy: a truck of the mill goes to and fro between the drying floor and the godown
    { id: 'bagE', ...TRUCK, load: 'paddy sacks', full: false, seed: 2, start: 230, loop: true, stops: [{ at: [179.8, -51], wait: 45, full: true }, { at: [53.5, 343], wait: 42, full: false }, { at: [179.8, -51], wait: 1 }],
      way: [[189.14, -51], [212, -51], [211, -25], [201.5, 25], [201.5, 402.5], [53.5, 402.5], [53.5, 175], [213.5, 176], [213.5, -97], 'back', [213.5, -51, 20], [172, -51]] },
    // fresh paddy: sacks by truck through the front gate, loose by trolley through the back gate
    paddy('paddyE', EXT, 10, -175, 211), paddy('paddyS', SUP, 18, -252, 204.5),
    trolley('trolleyE', EXT, 84, -178, [[133, -209], [211, -209], [201.5, -165]]), trolley('trolleyS', SUP, 66, -253, [[133, -282], [172, -280], [190, -271], [206, -271], [201.5, -230]]),
  ],
  piles: [
    { id: 'wheat', as: ['paddyheap', 'heap'], seed: 1, at: [420, -153.5, .3], scale: [.6, .35, .5], from: ['wheatE', 1], keep: 6, gone: 24 },
    ...heap('trolleyE', EXT, -178), ...heap('trolleyS', SUP, -253),
    ...[['pallet stack', [181.4, 99.6, .3], 'riceE'], ['flour pallet stack', [236.2, 56.6, .2], 'flourE'], ['jute pallet stack', [155.6, -37.4, .3], 'bagE']].map(([v, at, id]) => ({ id: 'sacksE', as: ['sacks', v], at, from: [id, 0], keep: 25, gone: 60 })),
    { id: 'dry', as: ['sacks', 'jute small pile'], at: [64.6, 371.4, .3], scale: .8, heading: W, from: ['bagE', 1], keep: 30, gone: 20 },
    { id: 'freshE', as: ['sacks', 'jute pallet stack'], at: [150.4, -164, .3], from: ['paddyE', 1], keep: 60, gone: 25, when: EXT },
    { id: 'freshS', as: ['sacks', 'jute pallet stack'], at: [150.4, -241, .3], from: ['paddyS', 1], keep: 60, gone: 25, when: SUP },
  ],
  people: [
    // the guard of the back gate looks at the papers and waves them through; the clerk at the scale writes down each weight
    { id: 'gateE', as: 'guard', seed: 1, at: [432.6, -41.8], steps: [['do', 'stand', 20, E], ['do', 'signal', 6, E], ['do', 'stand', 30, E]] },
    ...['E', 'S'].map(k => ({ id: 'clerk' + k, when: k === 'E' ? EXT : SUP, as: 'man', seed: 3, at: [398, -70.4], steps: ['wheatE', 'riceE', 'flourE', 'trolley' + k, 'paddy' + k].flatMap(id => [['till', [id, id.startsWith('rice') || id.startsWith('flour') ? 1 : 0, .5], N], ['do', 'write', 6, N]]) })),
    // the paddy is turned all day, each man on his own row; the last ones lie on Super's longer floor
    ...[[32, 0], [74, 3], [102, 6]].map(([x, start]) => rake('rakersE', x, -112, -48, start)),
    ...[[60, 2], [88, 5], [130, 1], [144, 4]].map(([x, start]) => rake('rakersE', x, -148, -84, start, { high: true })),
    { id: 'rakersE', high: true, as: 'worker', seed: 2, at: [46, -48], steps: [['rake', [46, -110], .62], ['go', [46, -108]], ['rake', [46, -50], .62]] },
    ...[[32, 3], [60, 0], [102, 5], [130, 2]].map(([x, start]) => rake('rakersS', x, -222, -160, start, { high: true, when: SUP })),
    ...spread('trolleyE', EXT, -178), ...spread('trolleyS', SUP, -253),
    ...unload('paddyE', EXT, -163), ...unload('paddyS', SUP, -240),
    // the belt to the paddy store is fed by hand
    { id: 'beltE', as: 'worker', seed: 2, at: [43.6, -41.4], steps: [['do', 'shovel', 40, [44, -33]], ['go', [47.4, -41.4]], ['do', 'shovel', 34, [47, -33]]] },
    { id: 'beltE', high: true, as: 'worker', seed: 1, at: [58, -47], steps: [['rake', [51, -42.4], .7], ['go', [57.4, -44.6]]] },
    // bagged paddy onto the truck, and off it to the godown's door (a closed shutter: they put the sacks down in front of it)
    ...gang('loadE', 'jute', {}, ['bagE', 0, -3], [2, 2], 9, [167.4, -40.6, 2.8, 0], [[159.4, -37.4], W], [[160, -44]], [[164.4, -51.4], E], [[164, -47], [164.4, -41]], ['low', 'high']),
    ...gang('storeE', 'jute', {}, ['bagE', 1, -1], [1, 2, 1], 9, [65, 352, 0, -2.6, 62.4], [[53.5, 358], S], [[59.8, 359], [60.6, 366]], [[60.4, 371.4], E], [[57, 368], [56.5, 364]]),
    // the wheat that did not fall through the grate
    { id: 'pitE', as: 'worker', seed: 1, at: [411.6, -150.6], steps: [['till', ['wheatE', 1, 28], [420, -153.5]], ['go', [413.6, -152.6]], ['do', 'shovel', 18, [420, -153.5]]] },
    // rice from the docks, flour from the packing hall
    ...gang('dockE', undefined, {}, ['riceE', 0], [2, 2, 2], 7, [180, 83.4, 0, -2.4, 182.6], [[181.3, 95.8], N], [[184.8, 93], [188.4, 84]], [[187.4, 76.6], S], [[185.8, 80.4], [182.4, 88], [180.4, 91.6]], ['low', 'high']),
    ...gang('flourmenE', undefined, {}, ['flourE', 0], [2, 2, 2], 7.4, [237.8, 66, 0, 2.6, 236.2], [[236.2, 60.4], S], [[234, 63], [233.9, 80]], [[229.4, 82.6], S], [[234.6, 83], [236.2, 80], [236.2, 64]], ['low', 'high']),
    // inside the halls, and at the plant: the same work as on the Current Land, it is the same mill
    ...current.people.filter(p => ['hallC', 'millC', 'firemanC', 'plantC'].includes(p.id)),
    // inside the godown: one stacks what comes in, one feeds the hopper of the belt
    { id: 'aisleE', near: true, as: 'worker', load: 'jute', seed: 2, at: [129.6, 318], steps: [['take', S, 'low'], ['go', [129.6, 270]], ['put', S], ['go', [129.6, 318]]] },
    { id: 'aisleE', near: true, as: 'worker', load: 'jute', seed: 3, at: [133.4, 240], start: 9, steps: [['take', N, 'low'], ['go', [133.4, 282]], ['put', N], ['go', [133.4, 240]]] },
    // the smart farms
    { id: 'farmE', when: EXT, high: true, as: 'worker', seed: 1, at: [109, -285, .1], steps: [['go', [109, -345, .1]], ['do', 'stand', 6, W], ['go', [109, -285, .1]], ['do', 'talk', 8, E]] },
    { id: 'farmS', when: SUP, high: true, as: 'worker', seed: 1, at: [329, -455, .2], steps: [['go', [329, -366, .2]], ['do', 'stand', 6, W], ['go', [329, -455, .2]], ['do', 'stand', 6, E]] },
    // past the houses
    { id: 'streetE', as: 'woman', seed: 2, at: [246, -332.4], start: 10, steps: [['go', [404, -332.4]], ['do', 'talk', 8, S], ['go', [246, -332.4]], ['do', 'stand', 6, W]] },
    { id: 'streetE', high: true, as: 'man', seed: 3, at: [430, -360.5], steps: [['go', [250, -360.5]], ['do', 'stand', 8, N], ['go', [430, -360.5]]] },
    // to the mosque: one goes in, one past it
    { id: 'mosqueE', when: { fronts: [0, 4, 5, 6] }, high: true, as: 'man', seed: 1, at: [191.6, 505, .38], steps: [['go', [191.6, 434, .38], [187.4, 434, .38], [182.4, 434, 2.43]], ['do', 'stand', 40, W], ['go', [187.4, 434, .38], [191.6, 434, .38], [191.6, 505, .38]]] },
    { id: 'mosqueE', when: { fronts: [0, 4, 5, 6] }, high: true, as: 'man', seed: 3, at: [193.4, 420, .38], start: 20, steps: [['go', [193.4, 508, .38]], ['do', 'talk', 6, W], ['go', [193.4, 420, .38]], ['do', 'stand', 8, N]] },
    // Super's solar farm: the hens are fed, a man sweeps along the panels
    { id: 'hensS', when: SUP, high: true, as: 'woman', seed: 2, at: [14, -312.6, .1], steps: [['go', [58, -312.6, .1]], ['do', 'stand', 10, S], ['go', [14, -312.6, .1]], ['do', 'stand', 10, S]] },
    { id: 'solarS', when: SUP, high: true, as: 'worker', seed: 1, at: [186, -412.7, .1], steps: [['sweep', [120, -412.7, .1], .9], ['go', [186, -412.7, .1]]] },
  ],
};
