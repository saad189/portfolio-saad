// Ultra and Super Ultra Extended Land at work. The format is at the top of js/work.js, a worked example is current.js; how to check it: node scripts/mill-check/work-check.mjs ultra
import current from './current.js';

const SUPER = { superOnly: true }, CUT = { extOnly: true };
// rice gate → waiting lane → in-scale → spine, a little wide where the back wheels cut in; spine → out-scale → gate
const IN = ['road', [64, 571.5, 30], [66, 545], [78.3, 518], [78.3, 408], [62.8, 380]], OUT = [[50.6, 420], [50.6, 498], [55.5, 538], [57, 569.6, 30], 'road'];
const HUB = [[62, 22], [60.5, -13], [92, -10.5], [135, -4], [200.6, -4]], HOME = [[12, -22, 22], [54.5, 10, 22], [50.6, 80]];                // spine → north lane → east lane; west lane → spine
// what lies between them: the short loop on the old south lane (y), or the long one round the floor that runs on to the back wall
// who unloads stands on the floor's side of the lane, who only passes keeps to the wall's side
const short = (y) => [[200.6, y], [12, y]], long = { superOnly: [[200.6, -305, 30], [178, -331, 30], [178, -384, 30], [200.6, -410, 30], [200.6, -595.4], [12, -595.4]], extOnly: [[200.6, -305, 30], [178, -331, 30], [178, -381.4], [12, -381.4]] };
const EAST = [[232, -330], [229, -347, 14], [256, -341], [410, -341], [450, -346], [560, -346]];                                       // round the chowk to the village
const FIN = ['road', [419.5, 669.3, 34], [424, 649.5], [431.5, 628], [431, 560], [430.8, 166]], FOUT = [[425, 119, 28], [413.2, 190], [413.8, 606], [415.5, 642.5], [410, 666.7, 27.5], 'road'];

// highway block, designs a car can drive through: t = ft along its frontage, d = ft behind it
const at = (t, d, r) => [.9642 * t + .2652 * d, 528 + .2652 * t - .9642 * d, ...(r ? [r] : [])];
const pump = (k, start, inn, points, out, stop) => ({ id: 'pump' + k, when: { hw: [k] }, as: 'car', load: 'sedan', seed: k, start, way: ['road', at(inn + 9, -25, 18), at(inn, -2), ...points, at(out, -2), at(out - 9, -25, 16), 'road'], stops: [{ at: stop, wait: 45 }] });

const paddy = (id, when, seed, start, loop, at) => ({ id, when, as: 'truck', load: 'paddy sacks', seed, start, way: [...IN, ...HUB, ...loop, ...HOME, ...OUT],
  stops: [{ at: [78.6, 498], wait: 12 }, { at: [78.3, 450], wait: 8 }, { at, wait: 95, full: false }, { at: [50.5, 455], wait: 8 }] });
// from the villages: houses street → roundabout → main road → hub gate → tipped on the floor; round the hub, out of the same gate and home
const trolley = (id, when, start, y, yf) => ({ id, when, as: 'tractor', seed: 1, start,
  way: [[560, -346], [450, -346], [410, -351], [247, -351, 20], [247, -379, 20], [205, -379, 20], [205, -352, 18], [222, -328, 18], [223, y + 2], [198, y + 1], [176, y - 4], [130, y - 4], [100, yf + 15], [56, yf + 15], [34, yf - 5], [12, yf - 5], [12, -20, 18], [34, -4, 18], [100, -4], [200.6, -4], [198, y + 2], [232, y + 2], ...EAST],
  stops: [{ at: [75, yf + 15], wait: 50, full: false, tip: true }] });
// bagged dry paddy from the floor's north-east corner to the paddy godown, day in day out
const bagged = (id, when, start, y) => ({ id, when, as: 'truck', load: 'paddy sacks', seed: 2, start, loop: true, full: false,
  way: [[171, -18], [200.6, -18], ...short(y - 5), ...HOME, [50.6, 256], [75, 299], [75, 325], [62.5, 389, 23], [208, 389, 22], [205, 333], [205, 191, 22], [150, 197], [62.6, 197], ...HUB.slice(0, 2), [100, -16], [130, -18], [171, -18]],
  stops: [{ at: [159.97, -18], wait: 75, full: true }, { at: [75, 308], wait: 75, full: false }, { at: [159.97, -18], wait: 1 }] });

// three men in a ring between a truck's tail and a stack: take at a (looking at p), out, put at b (looking at q), back. In between they stand in a row at rest, near b, or near a: `near` = the way from there, home = what he goes before it after the last sack, left out: back. n = how often each man goes, or one number for all; a and b can be functions of i. till: [vehicle, stop, seconds after it came for the first man; left out 3]. how: ['low', 'high'] loads, left out unloads
const N = 0, W = Math.PI / 2, S = Math.PI, E = -W;
const gang = (id, load, when, till, n, gap, rest, [a, p], out, [b, q], back, how = [], near, home = back) => [0, 1, 2].map(i => ({ id, load, when, as: 'worker', seed: 1 + i, at: [rest[0] + i * (rest[2] ?? 2.6), rest[1] + i * (rest[3] ?? 0)],
  steps: [['till', [till[0], till[1], (till[2] ?? 3) + i * gap]], ...Array.from({ length: n[i] ?? n }, (_, j) => [['go', ...(j || !near ? back : near.toReversed()), a.call ? a(i) : a], ['take', p, how[0]], ['go', ...out, b.call ? b(i) : b], ['put', q, how[1]]]).flat(), ...(near ? [['go', ...home, ...near]] : [])] }));
// a paddy truck that looks west with its middle at x, y: the sacks go on the floor's edge, up north of the lane, and they wait behind it
// Each man has his own place at the tail and at the stack; they are so close behind each other that `work-check` finds any other numbers here too tight
const unload = (id, when, x, y, up) => gang(id + ' gang', 'jute', when, [id, 2], up > 14 ? 4 : 5, up > 14 ? 6.7 : up > 12 ? 6.2 : 6, [x + 14, y + up + 6], [(i) => [x + 16.9, y + 3.4 - i * 1.4], W], [[x + 19.5, y + 3]], [(i) => [x + 19.3 + i * 1.7, y + up - 3.6], N],
  [[x + 24, y + up - 5], [x + 23, y + 1]], [], [[x + 16.2, y + up - 4.5], [x + 16.2, y + up + 3.6]], []);
const stack = (id, when, x, y, up) => ({ id: id + ' stack', when, as: ['sacks', 'jute pallet stack'], seed: 1, at: [x + 21, y + up, .3], from: [id, 2], keep: 60, gone: 25 });
// one man all day between two places: takes at a (looking at p), puts down at b (looking at q); z = the floor he works on
const carry = (id, when, start, z, [a, p], out, [b, q], back, more) => ({ id, when, as: 'worker', seed: 1 + start % 3, at: [...a, z], start, steps: [['take', p, 'low'], ['go', ...out.map(o => [...o, z]), [...b, z]], ['put', q], ['go', ...back.map(o => [...o, z]), [...a, z]]], ...more });
// the hall is the one of the Current Land, 10.6 ft further east
const eastward = (p) => { const to = (v) => Array.isArray(v) ? [v[0] + 10.6, ...v.slice(1)] : v; return { ...p, at: to(p.at), steps: p.steps.map(s => s.map(to)) }; };
// along a drying row and back beside it
const rake = (id, when, x, y1, y2, start, high) => ({ id, when, high, as: 'worker', seed: 1 + start % 3, at: [x, y1], start, steps: [['rake', [x, y2], .62], ['go', [x + 5, y2 + 1]], ['rake', [x + 5, y1 + 1], .62]] });
// the heap a trolley leaves on the floor's tipping band, and who spreads it
const heap = (id, when, yf) => [{ id: id + ' heap', when, as: ['paddyheap', 'heap'], seed: 1, at: [96.5, yf + 15, .3], scale: [.72, .68, .72], from: [id, 0], keep: 38, gone: 82 }, { id: id + ' heap', when, as: ['paddyheap', 'spread'], seed: 1, at: [95, yf + 28.6, .3], scale: [.95, 1, .74], from: [id, 0], wait: 68, up: 76, keep: 40, gone: 40 }];
// one on each side of it: they step closer as it gets smaller, and a drying layer grows north of it
const spread = (id, when, yf) => [1, -1].map((e, i) => { const at = (r) => [96.5 + e * r, yf + 15 + r * .4]; return { id: id + ' spread', when, high: i > 0, as: 'worker', seed: 1 + i, at: [95.5 + e * 9.5, yf + 27], steps: [['till', [id, 0, 58 + i * 4], [96.5, yf + 15]], ...[[6, 31], [4.9, 27], [3.5, 20]].flatMap(([r, s]) => [['go', at(r)], ['do', 'shovel', s, [96.5, yf + 15]]])] }; });

export default {
  when: { ultraOnly: true },
  floor: [[360, 29, 440, 99, .8], [68.6, 185, 212.6, 396.4, .3], [73, 420, 83.5, 480, .42], [45.1, 425, 55.6, 485, .42], [68.6, 12, 212.6, 140, .26], [0.6, -608, 212.6, 12, .24], [28, -265, 186, -25, .3], [194, -390, 258, -326, .36],
    [239.6, 99, 404, 220, .22], [425.5, 190, 436, 250, .42], [408, 190, 418.5, 250, .42], [240.4, 220.6, 402.4, 400, .34], [440, -352, 652, -340, .15]],
  routes: [
    paddy('paddyS', { ...SUPER, dx: 'off' }, 1, 218, short(-271), [160, -271]), paddy('paddySL', { ...SUPER, dx: 'on' }, 1, 79, long.superOnly, [134, -595.4]),
    paddy('paddyC', { ...CUT, dx: 'off' }, 1, 29, short(-195), [160, -195]), paddy('paddyCL', { ...CUT, dx: 'on' }, 1, 89, long.extOnly, [134, -381.4]),
    trolley('trolleyS', SUPER, 231, -278, -265), trolley('trolleyC', CUT, 83, -202, -190),
    bagged('baggedS', SUPER, 59, -278), bagged('baggedC', CUT, 79, -202),
    // rice out: the empty truck loads at the hall's east docks and leaves by the truck strip
    { id: 'riceU', as: 'truck', load: 'tarpaulin', full: false, seed: 1, start: 9, way: [...IN, ...HUB.slice(0, 3), [204, -9], [202, 22], [197.5, 48], [197.5, 80], [202, 131, 26], [50.6, 129, 26], ...OUT],
      stops: [{ at: [78.3, 450], wait: 8 }, { at: [197.5, 60], wait: 80, full: true }, { at: [50.5, 455], wait: 8 }] },
    // wheat in by trolley, tipped on the grate of the pit; flour out from the mill's north docks
    { id: 'wheatU', as: 'tractor', seed: 2, start: 102, way: [...FIN, [336, 166], [312, 171, 40], [288, 171, 28], [288, 113, 28], [320, 119], ...FOUT], stops: [{ at: [431, 290], wait: 12 }, { at: [430.8, 220], wait: 8 }, { at: [332.5, 166], wait: 34, full: false, tip: true }, { at: [413.2, 220], wait: 8 }] },
    { id: 'flourU', as: 'truck', load: 'tarpaulin', full: false, seed: 3, start: 202, way: [...FIN, [336, 166], [312, 171, 40], [288, 171, 28], [288, 113, 28], [319, 108.5], [360, 108.5], [385, 119], ...FOUT], stops: [{ at: [430.8, 220], wait: 8 }, { at: [330, 108.5], wait: 95, full: true }, { at: [413.2, 220], wait: 8 }] },
    // cars: a visitor to the head office, someone of the family to the houses
    { id: 'visitorU', as: 'car', load: 'sedan', seed: 1, start: 223, way: ['road', [114, 585.3, 18], [116, 550], [116, 416.5, 14], [302.3, 419, 16], [301.5, 379.5, 11], [376, 379.5, 11], [376, 407, 11], [104, 406], [104, 582.5, 16], 'road'], stops: [{ at: [325, 379.5], wait: 40 }] },
    pump(1, 239, 311, [at(306, 40), at(260, 38.4), at(145, 38.4)], 145, at(214.5, 38.4)), pump(4, 143, 223, [at(223, 20), [230, 531], [150, 531]], 144, [192, 531]), pump(5, 140, 253, [at(256, 53, 15), at(220, 48), at(144, 48)], 144, at(162, 48)), pump(7, 18, 208, [at(208, 20, 20), [173.5, 540, 18], [176, 469.5], [144, 469.5], [144, 540]], 144, [173.6, 503]),
    pump(6, 15, 300, [[301, 554.5], [228, 553]], 228, [262, 553.7]),                                 // no pump: guests of the karahi house get out in the car park
    { id: 'familyU', as: 'car', load: 'sedan', seed: 5, start: 199, way: ['road', [114, 585.3, 18], [116, 550], [116, 416.5, 14], [230.6, 418], [230.6, -300], ...EAST] },
  ],
  piles: [stack('paddyS', { ...SUPER, dx: 'off' }, 160, -271, 13), stack('paddyC', { ...CUT, dx: 'off' }, 160, -195, 12), stack('paddySL', { ...SUPER, dx: 'on' }, 134, -595.4, 16), stack('paddyCL', { ...CUT, dx: 'on' }, 134, -381.4, 16),
    ...heap('trolleyS', SUPER, -265), ...heap('trolleyC', CUT, -190), { id: 'wheat', as: ['paddyheap', 'heap'], seed: 2, at: [347.6, 166, .32], scale: [.55, .42, .55], from: ['wheatU', 2], keep: 2, gone: 25 },
    // what waits at the docks and at the floor's corner gets less while a truck is loaded
    { id: 'sacksU', as: ['sacks', 'pallet stack'], at: [190.7, 40, .26], scale: .8, from: ['riceU', 1], keep: 25, gone: 60 }, { id: 'sacksU', as: ['sacks', 'flour pallet stack'], at: [302.6, 101.6, .24], from: ['flourU', 1], keep: 20, gone: 60 },
    ...[['S', SUPER], ['C', CUT]].map(([k, when]) => ({ id: 'sacksU', when, as: ['sacks', 'jute pallet stack'], at: [164, -32, .3], from: ['bagged' + k, 0], keep: 25, gone: 60 }))],
  people: [
    ...unload('paddyS', { ...SUPER, dx: 'off' }, 160, -271, 13), ...unload('paddyC', { ...CUT, dx: 'off' }, 160, -195, 12), ...unload('paddySL', { ...SUPER, dx: 'on' }, 134, -595.4, 16), ...unload('paddyCL', { ...CUT, dx: 'on' }, 134, -381.4, 16),
    ...spread('trolleyS', SUPER, -265), ...spread('trolleyC', CUT, -190),
    // the drying rows, in both lands and all day; Super's floor is longer, and with the option there is a second one
    ...[[38, 0], [52, 5], [94, 2], [122, 7]].map(([x, t]) => rake('rakersU', {}, x, -146, -80, t)), rake('rakersU', {}, 150, -128, -62, 4, true),
    ...[[80, 3], [108, 6], [150, 1]].map(([x, t]) => rake('rakersS', SUPER, x, -226, -160, t, true)),
    ...[[52, 1], [94, 4], [122, 8]].map(([x, t]) => rake('rakersSL', { ...SUPER, dx: 'on' }, x, -500, -434, t)), ...[[52, 1], [94, 4], [122, 8]].map(([x, t]) => rake('rakersCL', { ...CUT, dx: 'on' }, x, -320, -254, t)),
    // bagged paddy: from the stacks at the floor's corner on to the truck, at the godown's west door off it again
    ...['S', 'C'].flatMap(k => [...gang('bagged' + k + ' load', 'jute', k === 'S' ? SUPER : CUT, ['bagged' + k, 0, -1], [2, 2, 1], 9, [135, -27, -2.6], [[163, -28.4], S], [[160, -25.8], [146, -25.4], [142.6, -23]], [[143.1, -18], E], [[140.5, -16.8], [138, -20], [138.5, -28.4], [148, -29]], ['low', 'high'], [[144, -28.4], [139, -32.4]], [[140.5, -16.8], [138, -20]]),
      ...gang('bagged' + k + ' unload', 'jute', k === 'S' ? SUPER : CUT, ['bagged' + k, 1], 4, 4.9, [82.5, 279.5, -2.6], [[75, 291.1], N], [[77.8, 291.4]], [[82, 290.5], E], [[81.6, 285.5], [75, 285.5]])]),
    // rice from the east docks, flour from the north docks
    ...gang('riceU load', undefined, {}, ['riceU', 1], [3, 3, 2], 5.1, [184, 9.6, -2.4], [[191, 35.8], N], [[194.4, 37.4], [196.8, 40]], [[197, 43.1], N], [[199.6, 41], [199, 34], [192.5, 32.6]], ['low', 'high'], [[192, 30], [192.2, 15], [189.5, 9], [183.5, 5.6]], [[199.6, 41], [198, 34]]),
    ...gang('flourU load', undefined, {}, ['flourU', 1], [5, 4], 8, [299.6, 102.8, -1.8], [[302.8, 106.2], S], [[307, 110.4]], [[312.6, 112.5], E], [[312.4, 108.4], [306.6, 105.4]], ['low', 'high'], [[300, 107]]).slice(0, 2),
    // and on the older heaps of the band one man shovels all day
    ...[[SUPER, -265], [CUT, -190]].map(([when, yf]) => ({ id: 'heaps', when, as: 'worker', seed: 2, at: [112, yf + 25], steps: [['do', 'shovel', 60, [117, yf + 20]], ['go', [121, yf + 27]], ['do', 'shovel', 40, [118.5, yf + 21]]] })),
    // the farms: vegetables to the packhouse, compost turned
    carry('farm', SUPER, 2, .25, [[279.5, -539], N], [[283, -551], [271, -556]], [[267.5, -565], S], [[264.5, -556], [274, -548]], { high: true }),
    { id: 'compost', when: SUPER, as: 'worker', seed: 1, at: [398.5, -573.8], steps: [['do', 'shovel', 50, S], ['go', [409.5, -573.8]], ['do', 'shovel', 50, S], ['go', [420.5, -573.8]], ['do', 'shovel', 50, S]] },
    carry('farm', { ...CUT, dx: 'off' }, 2, .28, [[122, -264.4], N], [[126, -270]], [[136, -277.4], S], [[131, -274], [120, -269]], { high: true }),
    { id: 'compost', when: { ...CUT, dx: 'off' }, as: 'worker', seed: 1, at: [6, -361.6], steps: [['do', 'shovel', 50, S], ['go', [13.5, -361.6]], ['do', 'shovel', 50, S], ['go', [21, -361.6]], ['do', 'shovel', 50, S]] },
    carry('farm', { ...CUT, dx: 'on' }, 2, .28, [[360, -185.8], N], [[364, -182], [371, -180]], [[371, -174.6], N], [[368.5, -178], [365, -183.5]], { high: true }),
    { id: 'compost', when: { ...CUT, dx: 'on' }, as: 'worker', seed: 1, at: [321.5, -70.6], steps: [['do', 'shovel', 50, S], ['go', [329, -70.6]], ['do', 'shovel', 50, S], ['go', [336.5, -70.6]], ['do', 'shovel', 50, S]] },
    // indoors, for the cut-away: in the hall and at the flour mill the same people as on the Current Land; sacks in the paddy godown, wheat to the grate of the flour mill
    ...current.people.filter(p => p.id === 'hallC').map(eastward), ...current.people.filter(p => p.id === 'millC').slice(2), ...current.people.filter(p => p.id === 'firemanC'), { id: 'plantU', high: true, as: 'worker', seed: 2, at: [30.5, 98.8, 2], steps: [['do', 'rake', 239, 2.4]] },
    ...[0, 14].map(t => carry('godown', {}, t, .4, [[103, 306.6], N], [[107, 302], [120, 291]], [[143, 290], E], [[138, 286], [118, 286], [103, 298]], { near: true, high: t > 0, load: 'jute' })),
    carry('wheat store', {}, 5, .35, [[320, 78.6], S], [[322, 90], [334, 93]], [[342.6, 92], [346, 88]], [[334, 95.4], [318, 92], [317, 84]], { near: true, load: 'jute' }),
    // wheat: two men shovel through the grate what lies on it
    ...[[350, 160.6, 349.4, 162], [353.6, 163, 352.4, 163.8]].map(([x, y, x2, y2], i) => ({ id: 'pit', as: 'worker', seed: 1 + i, high: i > 0, at: [348 + i * 4.6, 152], steps: [['till', ['wheatU', 2, 9 + i], [347.6, 166]], ['go', [x, y, .32]], ['do', 'shovel', 16, [347.6, 166]], ['go', [x2, y2, .32]], ['do', 'shovel', 9, [347.6, 166]]] })),
    // the list at the weighbridge, one truck after the other; somebody from the office meets the visitor
    { id: 'list', as: 'man', seed: 2, at: [71.6, 458], start: 88, steps: [['go', [71.6, 452]], ['do', 'write', 14, [78, 452]], ['go', [71.6, 446]], ['do', 'talk', 8, [78, 466]]] },
    { id: 'host', as: 'man', seed: 3, at: [313, 392], steps: [['till', ['visitorU', 0, 3], [325, 382]], ['go', [321, 385.6]], ['do', 'talk', 20, [325, 380]]] },
  ],
};
