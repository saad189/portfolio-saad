// Mill project tracker: the only file to edit when something changes.
//   status : 'done' | 'doing' | 'todo' | 'decide' | 'option'      ('option' steps are left out of the totals)
//   cost   : [low, high] in crore rupees (1 crore = 100 lakh)
//   paid   : what was really paid, one line per payment, e.g. [{ date: '2027-02-10', cr: 0.12, for: 'Soil test' }]
export const UPDATED = '28 December 2026';

export const NOW = {
  stage: 'Stage 1, records and permits. Not started: every item on both checklists is still open.',
  next: 'Show both roadmaps to the family and get Stage 1 approved (Rs 25–80 lakh for both mills).',
};

export const TODAY = [
  ['Where', 'MashAllah Rice Mill and Al-Sadiq Flour Mills share one compound in Mangowal Gharbi, on the Sargodha–Gujrat road.'],
  ['Land', 'About 184,500 sq ft: 33.9 kanal, or 4.24 acres. 228 ft of road frontage.'],
  ['Rice mill', 'A working 20 tonnes-a-day sheller in the old buildings at the front, on about 5.2 kanal of the best road frontage.'],
  ['Saila plant', 'A second-hand parboiling plant, being installed. There is no colour sorter or mechanical dryer yet.'],
  ['Flour mill', 'One building, 201 × 99 ft, with a five-storey milling section. It stays where it is.'],
  ['Storage and drying', 'One paddy store of about 900 tonnes, and an open drying yard.'],
  ['Power', '350–400 kW of solar is already in place.'],
  ['Also on site', 'Weighbridge, solar shed and the farmer’s house.'],
];

export const STAGES = [
  { name: 'Planning', when: '2026', steps: [
    { name: 'Measure the site and draw the first plan', status: 'done' },
    { name: 'Roadmaps for both mills', status: 'done', note: 'MashAllah 2026–2033 and Al-Sadiq 2026–2031.' },
    { name: '2D plans and 3D model', status: 'done', note: 'Version 63, covering five land sizes.' },
  ] },
  { name: 'Stage 1 · Records and permits', when: 'First 6 months', go: 'Every truck at the gate has gone through the system for 8 weeks, rice recovery is known for each batch, and the boiler and food authority papers are on file.', steps: [
    { name: 'Rice mill: put all stock and yield on Mill Manager', status: 'todo', cost: [0.02, 0.08], paid: [] },
    { name: 'Rice mill: moisture meters', status: 'todo', cost: [0.015, 0.04], paid: [] },
    { name: 'Rice mill: licences and boiler papers', status: 'todo', cost: [0.01, 0.05], paid: [] },
    { name: 'Rice mill: basic online presence', status: 'todo', cost: [0.005, 0.02], paid: [] },
    { name: 'Flour mill: position book, clean ledger, licences', status: 'todo', cost: [0.2, 0.6], paid: [] },
  ] },
  { name: 'Stage 2 · Survey and final layout', when: 'By March 2027', go: 'The boundary is marked, the soil is tested, and one layout is signed off.', steps: [
    { name: 'Boundary survey, soil test and design', status: 'todo', cost: [0.45, 0.95], paid: [], note: 'Includes engineering, approvals and site supervision for the whole move. Survey the road edge first: the drawing says 228 ft, the site record says 231 ft.' },
    { name: 'Choose where the saila plant goes', status: 'decide', note: 'If it is not fully installed yet, put it at the back now and pay for installation once.' },
  ] },
  { name: 'Stage 3 · Get the back of the site ready, better rice and flour', when: '2027 dry season', go: 'One full season of even-coloured saila rice, with the higher price showing in the books.', steps: [
    { name: 'Level and fill the back; later demolish the old mill', status: 'todo', cost: [0.3, 0.8], paid: [], note: 'One estimate covers both jobs. The old mill comes down only in Stage 5.' },
    { name: 'New electricity connection, transformer and panels', status: 'todo', cost: [0.6, 1.5], paid: [] },
    { name: 'Move the saila plant', status: 'todo', cost: [0.4, 1.0], paid: [] },
    { name: 'Boiler house, with the boiler repaired and certified', status: 'todo', cost: [0.5, 1.1], paid: [] },
    { name: 'Husk-fired dryer', status: 'todo', cost: [0.8, 2.0], paid: [] },
    { name: 'Colour sorter', status: 'todo', cost: [0.5, 1.0], paid: [] },
    { name: 'Rice testing lab', status: 'todo', cost: [0.05, 0.1], paid: [] },
    { name: 'Move the weighbridge', status: 'todo', cost: [0.15, 0.3], paid: [], note: 'Position settled: the end of the main road. A new 80-tonne scale instead would be Rs 45–65 lakh.' },
    { name: 'Truck loop, paving and drains', status: 'todo', cost: [0.4, 0.6], paid: [] },
    { name: 'Dust control, husk store and fire safety', status: 'todo', cost: [0.3, 0.8], paid: [] },
    { name: 'Flour mill: testing lab and blending line', status: 'todo', cost: [0.8, 2.5], paid: [], note: 'Al-Sadiq Phase 1, months 6–18.' },
    { name: 'Graders and husking line for the old mill', status: 'option', cost: [0.35, 0.95], paid: [], note: 'Only if the new milling line is delayed. The new line already includes grading.' },
  ] },
  { name: 'Stage 4 · New rice mill', when: '2028–2029', go: 'The new line has run full batches for one month beside the old one.', steps: [
    { name: 'Rice mill hall, milling and finished goods in one building', status: 'todo', cost: [4.0, 6.3], paid: [], note: 'Includes moving the existing machines.' },
    { name: 'New milling line, 4–6 tonnes an hour', status: 'todo', cost: [4.0, 9.0], paid: [] },
    { name: 'Rice mill office', status: 'todo', cost: [2.3, 3.1], paid: [], note: 'Includes Rs 10–20 lakh for furniture, IT and cameras.' },
    { name: 'Flour mill: silos, cleaning, packing and power', status: 'todo', cost: [6.0, 20.0], paid: [], note: 'Al-Sadiq Phase 2, upgrading the existing mill. A whole new flour mill would be Rs 25–40 cr.' },
    { name: 'Paddy silos', status: 'option', cost: [3.0, 8.0], paid: [] },
    { name: 'Rice packing line and brand registration', status: 'option', cost: [0.8, 2.0], paid: [] },
    { name: 'More solar, with a generator', status: 'option', cost: [0.6, 1.5], paid: [], note: 'Check the daytime load first. It only pays if the mills use the power themselves.' },
  ] },
  { name: 'Stage 5 · Front of the site and people’s buildings', when: 'After the new mill’s first month', go: 'The front earns rent or sales, and people no longer share a road with trucks.', steps: [
    { name: 'Front of the site', status: 'decide', cost: [10, 13.5], paid: [], note: 'Counted here as the original mix: pump, shops, stores, staff flats and trolley strip. The six other choices cost Rs 9.3–14.4 cr. Compare them under 2D plans.' },
    { name: 'Head office and owners’ flats', status: 'todo', cost: [5.8, 7.7], paid: [] },
    { name: 'East side: parking, farm sheds, paths and gardens', status: 'todo', cost: [0.56, 0.99], paid: [] },
    { name: 'Flat roof and solar on the paddy store', status: 'option', cost: [1.7, 2.4], paid: [], note: 'Or panels straight on the existing roof: Rs 1.2–1.6 cr.' },
  ] },
  { name: 'Stage 6 · Brand and export', when: '2030–2033', go: 'More than half of sales are repeat orders, and no season needs a distress sale.', steps: [
    { name: 'Rice: export set-up', status: 'todo', cost: [3.0, 8.0], paid: [], note: 'MashAllah Phase 3.' },
    { name: 'Flour: retail brand and large contracts', status: 'todo', cost: [3.0, 10.0], paid: [], note: 'Al-Sadiq Phase 3, planned for years 3–5, so part of it may start during Stage 4.' },
  ] },
];

// land: price at the FBR residential rate; build: everything on that land over several years
export const LANDS = [
  { name: 'Current land', buy: 'Nothing to buy', land: null, build: 'The steps above', img: 'land-current' },
  { name: 'Extended', buy: 'About 4.0 acres behind the mill', land: [11, 14.7], build: 'Rs 20–31 cr on the new land', img: 'land-extended' },
  { name: 'Super Extended', buy: 'About 6.1 acres behind the mill', land: [17, 23], build: 'Rs 25.8–39 cr on the new land', img: 'land-super' },
  { name: 'Ultra Extended', buy: 'About 5.7 acres, behind and at the front', land: [15.7, 21], build: 'Rs 45.2–69.4 cr for the whole site', img: 'land-ultra' },
  { name: 'Super Ultra Extended', buy: 'About 7.9 acres, behind and at the front', land: [21.7, 28.9], build: 'Rs 51.3–77.8 cr for the whole site', img: 'land-superultra' },
];

export const PLANS = [
  { name: 'Site plans', items: [
    ['plan-first', 'First drawing', 'Hand-measured, with the first idea for every area'],
    ['plan-v2', 'Site plan, version 2', 'Corrected dimensions'],
    ['plan-current', 'Site plan, current layout', 'The most detailed plan. Matches 3D version 26'],
  ] },
  { name: 'Land sizes', note: 'Seen from above in the 3D model, version 62.', items: [
    ['land-current', 'Current land', '4.24 acres, nothing to buy'],
    ['land-extended', 'Extended', '+4.0 acres behind'],
    ['land-super', 'Super Extended', '+6.1 acres behind, with a solar farm'],
    ['land-ultra', 'Ultra Extended', '9.9 acres in all, three gates'],
    ['land-superultra', 'Super Ultra Extended', '12.1 acres in all, three gates'],
    ['land-ultra-dry', 'Ultra, longer drying floor', 'Build Rs 46.2–71.2 cr'],
    ['land-superultra-dry', 'Super Ultra, longer drying floor', 'Build Rs 50.9–78.1 cr'],
  ] },
  { name: 'Truck and people routes', note: 'Three ways to run the largest site. Option A was chosen on 11 December 2026.', items: [
    ['flow-site', 'What cannot move', 'The land, the fixed buildings and the possible gates'],
    ['flow-a', 'Option A, chosen', 'Separate gates for rice, flour and people'],
    ['flow-b', 'Option B', 'One-way ring for every truck'],
    ['flow-c', 'Option C', 'One main truck road, farmers use the back gate'],
  ] },
  { name: 'Front of the site', note: 'Not decided. Costs are for the whole front zone.', items: [
    ['front-0', 'Original mix', 'Pump, shops, stores and staff flats. Rs 10–13.5 cr'],
    ['front-1', '1 · Petrol pump', 'Rs 9.3–13 cr'],
    ['front-2', '2 · Restaurant and motel', 'Rs 11.4–14.4 cr'],
    ['front-3', '3 · Market', 'Rs 9.6–12.3 cr'],
    ['front-4', '4 · Shops and flats', 'Rs 10.6–13.8 cr'],
    ['front-5', '5 · Godowns and restaurant', 'Rs 9.3–12.5 cr'],
    ['front-6', '6 · Trade centre and karahi house', 'Rs 10.2–13.3 cr'],
    ['mill-front-1', 'Original mix, one big warehouse', 'Staff flats move beside the main road'],
    ['mill-front-2', 'Original mix, warehouse turned sideways', 'Smaller staff flats beside the shops'],
  ] },
  { name: 'Highway block', note: 'Only on the two Ultra sizes. Not decided.', items: [
    ['highway-1', '1 · Petrol pump', 'Rs 13.4–20.7 cr'],
    ['highway-2', '2 · Trade centre', 'Rs 22.7–33.7 cr'],
    ['highway-3', '3 · Karahi house', 'Rs 11.5–17.6 cr'],
    ['highway-4', '4 · Pump and trade centre', 'Rs 25.3–37.4 cr'],
    ['highway-5', '5 · Pump and karahi house', 'Rs 13.6–20.4 cr'],
    ['highway-6', '6 · Trade centre and karahi house', 'Rs 24.1–35.8 cr'],
    ['highway-7', '7 · All three', 'Rs 18.1–27.1 cr'],
  ] },
];

export const DECISIONS = [
  ['Approve Stage 1 for both mills', 'Now'],
  ['Where the saila plant is installed', 'Before more installation work'],
  ['Buy land behind or beside the mill, and how much', 'Before the layout is signed off'],
  ['Head office: one floor of about 3,220 sq ft, or part of the first floor too', 'Before the layout is signed off'],
  ['What goes at the front of the site', 'Before Stage 5'],
  ['Petrol pump or not', 'After a traffic count and offers from 2–3 oil companies. Below about 4,000 litres a day it barely pays'],
  ['Staff flats: how many, and where', 'Before Stage 5'],
  ['Paddy store roof: flat with solar, or panels on the existing roof', 'Before Stage 5'],
];

export const CHECKS = [
  'Photos of the paddy store, the inside of the flour mill and the farmer’s house (parts of the model are guesses until then)',
  'List of milling machines, with sizes',
  'Saila plant: two or four soaking tanks',
  'Traffic count on the road for 7 days',
  'Safety distances for a petrol pump from the boiler, dryer and husk',
  'Structural check before any silos',
  'Owners and asking prices for the land behind and the front fields',
  'Highway authority approval for any new gate',
  'Whether the drying area is enough in peak season',
];
