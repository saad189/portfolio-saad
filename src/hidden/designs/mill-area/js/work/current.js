// Current Land at work. The format is at the top of js/work.js; how to check it: node scripts/mill-check/work-check.mjs current

// The lanes round the rice mill hall are 15 ft wide. The full 29.6 ft truck cannot get round the hall's south-west corner (0.88 of it cannot either), 23 ft can, so all trucks here are that long
const SMALL = { as: 'truck', size: .77 };
// in and out go a little wide at the gate, so that the back wheels clear its pillars. Everybody stops at the boom, the paddy and the wheat go straight onto the scale
const IN = ['road', [203.5, 609.9, 35], [211.5, 550], [214.3, 515], [214.3, 140]], SCALE = [[209.5, 110]], OUT = [[203, 490], [209, 545], [209, 610.8, 26], 'road'];
const gate = { at: [207.7, 586], wait: 4 }, weigh = { at: [209.5, 58], wait: 8 };
// a trolley round the rice mill hall, as drawn: back lane, west lane, office strip
const ROUND = [[209.5, 5.5, 18], [62, 5.5], [47.5, 5.5, 14], [48, 34], [50.6, 60], [49.5, 100], [49.5, 126, 14], [78, 122], [100, 118], [201.5, 118, 14]];
// the same for a truck: a foot from the back wall, wide round the chimney, wide into the open yard; then to the main road or the branch road, or over the scale once more
const LANES = [[82.8, 5.3, 31], [56.2, 4.7, 28], [52.2, 4.6, 10.6], [46.1, 13.7, 35], [51.9, 70.9, 37], [47.5, 124.8, 19], [71.4, 127.3, 23], [93.6, 116, 40]], BACK = [[209, 6.9, 16.3], ...LANES];
const HOME = [[202, 118, 18], ...OUT];
// the drying loop is one-way: along the top, down the shed side, out along the bottom
const loop = (x, r) => [[x, 402.5, r], [x, 174.5, r], [203, 176, r]];

// one sack after the other, n times: take it here, along this way, put it down, back along that way, after the last one to where he waits
const trips = (n, take, there, put, back, home = back) => Array.from({ length: n }, (_, i) => [['take', ...take], ['go', ...there], ['put', ...put], ['go', ...i < n - 1 ? back : home]]).flat();
// each call of a gang gives man i. The store: from the truck's tail to its door (a closed shutter: they put the sacks down in front of it). In along the truck's side, out nearer the wall
const store = (i) => {
  const tail = [[52.5, 316], [52.5, 313.4]], side = [[48, 313.7], [47.8, 301.8, .6]], out = [[45, 302.7, 1.1], [45, 310], [46, 315.6]];
  return [['till', ['paddy', 2, 3 + i * 6.8], [53, 306]], ['go', [59, 316], ...tail], ...trips(4, [Math.PI], side, [Math.PI / 2], [...out, ...tail], [...out, [53, 317.4], [60, 317.4]])];
};
// the rice docks: from the pallets by the third door up onto the tail of the truck. Flour: the same at the south door of the packing hall
const docks = (i) => [['till', ['riceC', 1, 3 + i * 5.7], 0], ['go', [181.3, 95.8]], ...trips(i < 2 ? 3 : 2, [0, true], [[186, 92.6], [188.8, 84], [188.4, 75.6]], [Math.PI, true], [[185.8, 79], [182.4, 88], [181.3, 95.8]], [[185.8, 79], [182.8, 84], [182.8, 90.8 - i * 2.4]])];
const flour = (i) => [['till', ['flourC', 1, 3 + i * 7.5], Math.PI], ['go', [234.6, 17], [236.2, 13.7]], ...trips(4 - i, [Math.PI, true], [[234, 16.2], [229.8, 16.2]], [0, true], [[231, 13.2], [236.2, 13.7]])];
// wheat by hand off the truck: two from its tail to the near door, the third over its side to the far one
const wheat = (i) => i < 2 ? [['till', ['wheatC', 2, 3 + i * 6.7], -Math.PI / 2], ['go', [316, 107.4]], ...trips(5, [-Math.PI / 2], [[314.8, 104], [311.8, 103.3]], [Math.PI], [[312.4, 107], [316, 107.4]], [[311.6, 107]])]
  : [['till', ['wheatC', 2, 4], 0], ['go', [326, 102.9]], ...trips(3, [0], [[328, 101.2], [345.2, 101]], [-Math.PI / 2], [[328, 101], [326, 102.9]], [[343.4, 100.4]])];
// the clerks at the gate and on the scale go up to each vehicle, in the order in which they come
const visit = (list, at, look, what, s, back) => list.flatMap(([id, n]) => [['till', [id, n, .5], look], ['go', at], ['do', what, s, look], ['go', back]]);

export default {
  when: { backOff: true },
  floor: [[43.2, 169, 195, 410, .22], [59, 185, 195, 394, .35], [195.5, 20, 219.5, 96, .28], [204, 28, 215, 88, .4], [0, 169, 43.2, 410, 1.5], [.6, 85, 43, 168, 2], [178, 16, 195.5, 110, .3],
    [360, 29, 440, 99, .8], [280, 165.5, 398, 226.5, .42], [399, 181.5, 429.4, 195.6, .8]],
  routes: [
    // paddy from the villages: gate → weighbridge → round the hall → round the drying yard, at the store's door
    { id: 'paddy', ...SMALL, load: 'paddy sacks', seed: 1, start: 30, stops: [gate, weigh, { at: [53, 300], wait: 95, full: false }],
      way: [...IN, ...SCALE, ...BACK, [202, 118, 18], [202, 402, 22], ...loop(53, 22), ...OUT] },
    // fresh paddy by trolley, tipped on the drying yard
    { id: 'trolley', as: 'tractor', seed: 1, start: 84, stops: [gate, weigh, { at: [153, 372], wait: 30, full: false, tip: true }],
      way: [...IN, ...SCALE, ...ROUND, [201.5, 372, 14], [124, 372, 20], [112, 402, 18], ...loop(51, 15), ...OUT] },
    // rice out: empty truck in → the east docks → round the hall → over the scale → round the hall → gate
    { id: 'riceC', ...SMALL, load: 'tarpaulin', full: false, seed: 2, start: 12, stops: [gate, { at: [187.5, 62], wait: 80, full: true }, weigh],
      way: [...IN.slice(0, -1), [214.3, 139.9, 16], [201.3, 114, 19], [187, 103, 18], [187.5, 60], [195.2, 36.6, 50], [207.8, 6.3, 17], ...LANES, [185.7, 120.7, 26], [209.4, 127.4, 16], [209.8, 94.2, 19], ...BACK, ...HOME] },
    // wheat in: over the scale, round the hall, across the main road to the flour mill's apron; it turns in the branch road and leaves empty
    { id: 'wheatC', ...SMALL, load: 'paddy sacks', seed: 2, start: 238, stops: [gate, weigh, { at: [330, 106.5], wait: 80, full: false }],
      way: [...IN, ...SCALE, ...BACK, [226, 124], [300, 124, 20], [318, 106.5, 20], [345, 106.5], [378.1, 107.4, 14.3], [410.9, 129.5, 13.5], 'back', [388.5, 115.9, 21], [388.8, 107.6, 11.5], 'ahead', [380, 130.9, 26.7], [330, 116], [249.5, 116.7, 19], [203.8, 114.3, 14.5], [203.5, 141.2, 12], ...OUT] },
    // flour out: empty truck in, backs into the west strip from the branch road; loaded it drives north out of it, round onto the scale, round the hall, gate
    { id: 'flourC', ...SMALL, load: 'tarpaulin', full: false, seed: 1, start: 152, stops: [gate, { at: [229.5, 30], wait: 70, full: true }, weigh],
      way: [...IN.slice(0, -1), [214.3, 120, 20], [272.3, 119.9, 18], 'back', [228, 122.5, 17], [227.2, 90, 20], [229.5, 23.2], 'ahead', [229.5, 90], [234.3, 124.3, 10.3], [202.5, 146.1, 24.7], [176.7, 117.4, 31.4], [198.1, 102.8, 23.6], [219.2, 91, 22.8], [209.5, 68], ...BACK, ...HOME] },
  ],
  piles: [{ id: 'fresh', as: ['paddyheap', 'heap'], seed: 2, at: [170, 372, .35], scale: [.62, .75, .62], from: ['trolley', 2], keep: 30, gone: 88 }, { id: 'fresh', as: ['paddyheap', 'spread'], seed: 1, at: [158.5, 372, .35], scale: [.8, 1, .85], from: ['trolley', 2], wait: 50, up: 70, keep: 40, gone: 40 },
    { id: 'unloaded', as: ['sacks', 'jute small pile'], at: [44.9, 297.5, 1.15], heading: Math.PI / 2, from: ['paddy', 2], keep: 12, gone: 20 },
    { id: 'unloadedC', as: ['sacks', 'jute small pile'], seed: 1, at: [311.6, 100, .2], scale: .7, from: ['wheatC', 2], keep: 30, gone: 20 }, { id: 'unloadedC', as: ['sacks', 'jute small pile'], seed: 2, at: [348.4, 101, .2], scale: .5, heading: Math.PI / 2, from: ['wheatC', 2], keep: 30, gone: 20 },
    { id: 'waitingC', as: ['sacks', 'pallet stack'], at: [180.9, 100.2], from: ['riceC', 1], keep: 25, gone: 60 }, { id: 'waitingC', as: ['sacks', 'flour pallet stack'], at: [236.2, 9.2], from: ['flourC', 1], keep: 25, gone: 60 }],
  people: [
    ...[[81, 0], [96, 3], [111, 6]].map(([x, start], i) => ({ id: 'rakers', as: 'worker', seed: 1 + i % 2, at: [x, 203], start, steps: [['rake', [x, 270], .62], ['go', [x + 5, 271]], ['rake', [x + 5, 204], .62]] })),
    // when the trolley has gone two men come from the shed side and spread its heap
    ...[0, 1].map(i => ({ id: 'spread', high: true, as: 'worker', seed: 1 + i, at: [184, 362 + i * 20], steps: [['till', ['trolley', 2, 44 + i * 2], [170, 372]], ...[[6.3, 30], [5.2, 26], [4, 20]].flatMap(([r, s]) => [['go', [172, 372 + (i * 2 - 1) * r]], ['do', 'shovel', s, [170, 372]]])] })),
    // the other bays, the last windrow and the heaps
    ...[[131, 1], [147, 4], [163, 7]].map(([x, start], i) => ({ id: 'rakersC', high: true, as: 'worker', seed: 1 + (i + 1) % 3, at: [x, 200], start, steps: [['rake', [x, 257], .6], ['go', [x + 6, 258]], ['rake', [x + 6, 201], .6]] })),
    ...[[74, 20], [88, 26]].map(([x, start], i) => ({ id: 'rakersC', high: true, as: 'worker', seed: 1 + i, at: [x, 297], start, steps: [['rake', [x, 362], .65], ['go', [x + 5, 363]], ['rake', [x + 5, 298], .65]] })),
    ...[[176, 40], [160, 46]].map(([x, start], i) => ({ id: 'rakersC', high: true, as: 'worker', seed: 2 + i, at: [x, 304], start, steps: [['rake', [x, 352], .6], ['go', [x - 6, 353]], ['rake', [x - 6, 305], .6]] })),
    { id: 'rakersC', high: true, as: 'worker', seed: 3, at: [134, 345], steps: [['rake', [100, 345], .5], ['go', [101, 347]], ['go', [133, 347]]] },
    { id: 'heapsC', high: true, as: 'worker', seed: 2, at: [142.6, 270.6], steps: [['do', 'shovel', 45, [150, 278]], ['go', [141.2, 274.5]], ['do', 'shovel', 40, [150, 278]], ['go', [139.6, 279]], ['do', 'shovel', 30, [150, 279]]] },
    // the farmer waves his trolley to the heap
    { id: 'waverC', as: 'man', seed: 1, at: [160, 380], steps: [['till', ['trolley', 2, -14], [150, 373]], ['do', 'signal', 14, [150, 373]], ['do', 'talk', 12, [150, 373]]] },
    // the bagging point: sacks from the pallets over the lane to the store, while no truck is in it
    ...[0, 1].map(i => ({ id: 'baggersC', high: true, as: 'worker', load: 'jute', seed: 2 + i, at: [68.6 + i * 2, 258 - i * 2.6], steps: [['till', ['trolley', 2, 72 + i * 9], Math.PI / 2], ['go', [68, 252.2], [64.4, 252.2]], ...trips(4, [0], [[61, 253.2], [56, 254], [48.3, 253.5]], [Math.PI / 2], [[49, 249], [58.5, 248.8], [60, 250.2], [62, 252], [64.4, 252.2]], [[49, 249], [58.5, 248.8], [60, 250.2], [62, 252], [67.6, 252]])] })),
    // loading and unloading by hand
    ...[0, 1, 2].map(i => ({ id: 'gang', as: 'worker', load: 'jute', seed: 1 + i, at: [64 + i % 2 * 2.4, 309 + i * 7], steps: store(i) })),
    ...[0, 1, 2].map(i => ({ id: 'docksC', as: 'worker', seed: 1 + i, at: [180.3, 90.8 - i * 2.4], steps: docks(i) })),
    ...[0, 1].map(i => ({ id: 'flourmenC', as: 'worker', seed: 2 + i, at: [236.6, 16.6 + i * 2.4], steps: flour(i) })),
    ...[0, 1, 2].map(i => ({ id: 'wheatmenC', as: 'worker', load: 'jute', seed: 1 + i, at: [[300.7, 105.4], [303, 102.4], [343.4, 100.4]][i], steps: wheat(i) })),
    // inside the store, up and down its aisle
    ...[0, 1].map(i => ({ id: 'storeC', near: true, as: 'worker', load: 'jute', seed: 1 + i, at: [20.6 + i * 2.8, 254], start: i * 14, steps: trips(2, [i ? -Math.PI / 2 : Math.PI / 2], [[20.6 + i * 2.8, 297]], [i ? -Math.PI / 2 : Math.PI / 2], [[20.6 + i * 2.8, 254]]) })),
    // clerks: at the boom, on the scale, one with a list at each loading place
    { id: 'clerksC', as: 'man', seed: 3, at: [199.8, 566.4], steps: visit([['wheatC', 0], ['riceC', 0], ['paddy', 0], ['trolley', 0], ['flourC', 0]], [203, 567], [207.5, 575], 'talk', 2, [199.8, 566.4]) },
    { id: 'clerksC', as: 'man', seed: 1, at: [199.4, 47.4], steps: visit([['trolley', 1], ['riceC', 2], ['wheatC', 1], ['paddy', 1], ['flourC', 2]], [202, 49.4], [209.5, 52], 'write', 4.5, [199.4, 47.4]) },
    ...[['riceC', 1, 76, [181.2, 71.8], [187.5, 74]], ['flourC', 1, 66, [235.6, 24], [231, 18]], ['wheatC', 2, 76, [322.8, 100.1], [316, 104]]].map(([id, n, s, at, look], i) => ({ id: 'clerksC', high: true, as: 'man', seed: 1 + i, at, steps: [['till', [id, n, 2], look], ['do', 'write', s, look]] })),
    // the saila plant: one sweeps up spilt paddy, one goes round the blower, the dryer and the bins; the fireman feeds the boiler; a mill hand crosses the yard
    { id: 'plantC', high: true, as: 'worker', seed: 2, at: [35, 87.6], steps: [['sweep', [35, 96.4], .8], ['do', 'sweep', 6], ['sweep', [35, 87.8], .8]] },
    { id: 'plantC', high: true, as: 'worker', seed: 1, at: [36.2, 98], steps: [['do', 'check', 10, Math.PI / 2], ['go', [36.2, 123.5], [40.4, 125.2]], ['do', 'check', 9, Math.PI], ['go', [40.6, 134.6], [33, 141]], ['do', 'valve', 9, Math.PI / 2], ['go', [40.6, 134.6], [40.4, 125.2], [36.2, 123.5]]] },
    { id: 'firemanC', near: true, as: 'worker', seed: 1, at: [21, 45], steps: [['do', 'shovel', 40, [15, 45]], ['go', [22, 36]], ['do', 'check', 9, Math.PI / 2], ['go', [22, 28]], ['do', 'valve', 6, Math.PI / 2]] },
    { id: 'plantC', high: true, as: 'man', seed: 2, at: [47, 135], steps: [['go', [47, 164]], ['do', 'talk', 8, [30, 157]], ['go', [47, 135]], ['do', 'stand', 6, [22, 140]]] },
    // inside the rice mill hall: the miller along his machines, one with a broom, two take the filled sacks to the stacks
    { id: 'hallC', near: true, as: 'man', seed: 1, at: [66, 89.6], steps: [['go', [88.5, 89.6], [88.5, 97]], ['do', 'check', 9, 0], ['go', [88.5, 89.6], [117, 89.6], [117, 93.2]], ['do', 'check', 9, 0], ['go', [117, 84.6]], ['do', 'valve', 5, Math.PI], ['go', [104, 84.6], [101, 89.6], [94, 89.6], [87.4, 84.4]], ['do', 'check', 7, Math.PI], ['go', [84, 89.6]]] },
    { id: 'hallC', near: true, as: 'man', seed: 2, at: [102, 74.2], steps: [['do', 'check', 14, 0], ['go', [110, 74.2]], ['do', 'check', 12, 0], ['go', [118, 74.2]], ['do', 'valve', 8, 0], ['go', [110, 73]], ['do', 'write', 9, 0]] },
    { id: 'hallC', near: true, as: 'man', seed: 3, at: [85, 54], steps: [['do', 'check', 16, 0], ['go', [94, 54]], ['do', 'check', 14, 0], ['go', [106.4, 50]], ['do', 'valve', 7, -Math.PI / 2], ['go', [106.4, 43.4]], ['do', 'valve', 7, -Math.PI / 2], ['go', [94, 51]]] },
    { id: 'hallC', near: true, as: 'worker', seed: 3, at: [66, 67.6], steps: [['sweep', [120, 67.6], .9], ['go', [120, 70.4]], ['sweep', [67, 70.4], .9]] },
    ...[0, 1].map(i => ({ id: 'hallC', near: true, as: 'worker', seed: 1 + i, at: [146 + i * 3, 52.6], start: i * 11, steps: [['go', [143, 46.4], [142.6, 42.4]], ...trips(3, [Math.PI / 2], [[145.6, 47], [159, 48.6], [159, 53.4]], [0], [[161, 51], [150, 50], [143, 47.4], [142.6, 42.4]], [[161, 52]])] })),
    // the flour mill: sacks cut open over the wheat pit, wheat from the stacks, the miller on the ground floor, a man between the packers and the flour stacks
    { id: 'millC', near: true, as: 'worker', seed: 1, at: [346, 81.8], steps: [['do', 'shovel', 40, [346, 89]], ['go', [343, 81.8]], ['do', 'shovel', 30, [343, 89]]] },
    { id: 'millC', near: true, as: 'worker', load: 'jute', seed: 2, at: [328, 52], steps: trips(4, [Math.PI / 2], [[328.4, 80], [333.2, 86.4]], [-Math.PI / 2], [[327.6, 82], [328, 52]]) },
    { id: 'millC', near: true, as: 'man', seed: 3, at: [366, 57], steps: [['go', [386, 57]], ['do', 'valve', 7, 0], ['go', [414, 57], [418, 41]], ['do', 'check', 12, -Math.PI / 2], ['go', [414, 56], [400, 57]], ['do', 'valve', 7, Math.PI], ['go', [368, 57]]] },
    { id: 'millC', near: true, as: 'worker', seed: 2, at: [280.9, 28], steps: trips(4, [Math.PI, true], [[277, 28], [277, 21], [269, 21.4]], [0], [[270, 20.4], [277, 20.4], [277, 28.6], [280.9, 28]]) },
    // the farms: a man hoes along his beds, another feeds the buffaloes
    ...[[308.2, 172], [333.2, 202]].map(([x, y], i) => ({ id: 'farmC', high: true, as: 'worker', seed: 1 + i, at: [x, y], steps: [['do', 'shovel', 26, Math.PI / 2], ['go', [x, y + 6]], ['do', 'shovel', 26, -Math.PI / 2], ['go', [x, y + 12]], ['do', 'shovel', 26, Math.PI / 2], ['go', [x, y + 18]], ['do', 'shovel', 22, -Math.PI / 2]] })),
    { id: 'farmC', high: true, as: 'worker', seed: 2, at: [414.6, 176.2], steps: [['do', 'shovel', 35, [413.6, 172]], ['go', [413.6, 180], [405.4, 181]], ['do', 'shovel', 20, [402, 176.8]], ['go', [413.6, 180]]] },
  ],
};
