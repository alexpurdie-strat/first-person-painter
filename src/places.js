import * as THREE from 'three';
// The places in the game: what each one contains, how you step in, where you can sit, and the lived-in details that arrive with you.
// Coordinates are metres: x right, z towards you, y up.
const MODELS = import.meta.env.BASE_URL + 'models/';
const HOUSES = [[-10.2, 1.6], [-9, -7], [-3.6, -12.6], [10, -9], [11, 0.6]], TREE = [5.9, -6.6], GATE = [2.6, -11];
const POSTS = (q) => Math.abs(q.x) < 2.0 && Math.abs(q.z) < 1.4 && q.y < 5; // both places have the little roofed gate itself
// Seen over the square's wall: only what stands clear of the square's own houses.
const PLAIN = /grass|cobble|hill|mountain|water|straw/, OVER = (q, name, from) => q.z < (/^House/.test(from) ? 1.2 : -1.0) && q.z > -34 && !(q.x < -3.3 && q.z > -5.8) && !PLAIN.test(name);
const FIELD = (q) => POSTS(q) || (Math.abs(q.z) < 0.7 && Math.abs(q.x) < 14 && q.y < 1.6); // ...and the field wall it stands in
const VALLEY = /^(Meadow|Road|River|Brook|Bridge|Fields|Farm|Windmill|Cypresses|Hills|Mountains)/, NEXT = (q, name, from) => !VALLEY.test(from) && !POSTS(q);
const BIG = (...names) => (q, name, from) => q.z < -1 && q.z > -36 && !PLAIN.test(name) && names.some((n) => from.startsWith(n)); // borrowed scenery: only what is large and stands on its own
const land = { Mountains: 'mountains', Hills_mid: 'hills', Hills_near: 'hills', Cypresses: 'hills', Meadow: 'grass', Path: 'road' };

const square = {
  id: 'square', lends: { wood: BIG('House', 'Wall', 'Tree'), bakery: (q, name) => /grass|hill|mountain/.test(name), ...Object.fromEntries(['alley', 'gate', 'canal'].map((id) => [id, (q, name, from) => q.z < (/^House/.test(from) ? 2 : -1.0) && q.z > -34 && from !== 'House_3' && !PLAIN.test(name)])) }, title: 'the town square', url: MODELS + 'town_square.glb', frames: [{ kind: 'arch', at: [2.6, 0, -11], onward: true, pages: ['alley', 'gate', 'canal'] }, { kind: 'arch', onward: true, first: 2, at: [-10.4, 0, 7.2], yaw: Math.PI / 2, pages: ['alley', 'gate', 'canal'], over: (q) => q.z < -5 }, { kind: 'gate', onward: true, at: [1.6, 0.05, 16.1], yaw: Math.PI, pages: ['wood'] }, { kind: 'door', at: [8.848, 0, 1.8425], yaw: -Math.PI / 3, pages: ['bakery'], title: 'The baker’s door', paint: 'coral', panes: [{ x: -1.9, y: 1.1, w: 0.8, h: 1.15 }, { x: 1.9, y: 1.1, w: 0.8, h: 1.15 }] }],
  objects: { ...land, House_1: 'brown house', House_2: 'teal-roofed house', House_3: 'cream house', House_4: 'pink house', House_5: 'cottage', Wall: 'wall and arch', Fountain: 'fountain', Tree: 'tree', Props: 'crates, bench and bushes', West_gate: null, West_path: 'road', Bakery_door: 'cottage', Market: 'stall, cart and lamps' },
  seats: [{ name: 'the bench', at: [4.88, -2.52], face: 118, flat: true }, { name: 'the crate', at: [-6.25, 3.55], face: 300 }, { name: 'the top crate', at: [-6.55, 3.0], face: 306 }, { name: 'the crate', at: [7.9, 3.9], face: 62 }, { name: 'the barrel', at: [7.3, -4.9], face: 120 }, { name: 'the fountain', ring: [-1.94, -1.62], flat: true, back: 0.84, side: 0.6, turn: 13 }],
  trees: [TREE], green: [-11, 14], roofs: [...HOUSES, GATE], perch: [[-1.9, -1.8]],
  dress(l) {
    const t = l.s.pots, t0 = l.s.lights; l.flowers([-13, 13], [-10, 14], [1.3, 9.4]);
    l.pot(0.15, -9.75, 1.15, 'coral', t); l.pot(-0.55, -9.3, 0.8, 'mustard', t + 0.2); l.pot(5.0, -9.8, 1.15, 'pink', t + 0.1); l.pot(4.1, -3.2, 0.85, 'lilac', t + 0.5); l.pot(-5.2, -4.4, 1.05, 'white', t + 0.3); l.pot(-4.6, -4.9, 0.75, 'coral', t + 0.45);
    l.barrel(7.3, -4.9, t + 0.4); l.apples(3.95, -5.5, t + 0.7); for (const s of [-1, 1]) l.lantern(GATE[0] + s * 1.8, 2.75, -10.02, t + 0.8);
    const top = l.wrapTree(TREE, t0); for (const [h, from, y, sag, at] of [[1, [-3, -4], 4.95, 1.0, 0.5], [2, [-1, -7], 4.9, 0.55, 1.3], [4, [6, -2], 3.35, 0.5, 0.9]]) { const p = l.wall(from, HOUSES[h], y); if (p) l.strand(l.hang(top, p, sag), t0 + at, 0.13, 0.7, 0.07); }
    l.line([-5.2, -8.4], HOUSES[1], HOUSES[2], 4.15, 0.18, [['shirt', 'bluestripe'], ['towel', 'mustard'], ['dress', 'dots'], ['sock', 'coral'], ['sock', 'coral']]);
    l.line([8.2, -3.8], HOUSES[3], HOUSES[4], 3.15, 0.2, [['sheet', 'white'], ['shirt', 'redstripe'], ['trousers', 'blue'], ['towel', 'check'], ['sock', 'mustard'], ['sock', 'mustard']]);
    l.line([-7.4, -2.6], HOUSES[0], HOUSES[1], 4.4, 0.22, [['dress', 'pink'], ['sheet', 'check'], ['shirt', 'cream'], ['trousers', 'plum'], ['towel', 'redstripe']]);
    l.smoke([HOUSES[1], HOUSES[2], HOUSES[3]]); l.cat(5.12, -2.05, [-0.75, 0.66], 1.0);
    l.fences([[HOUSES[0], HOUSES[1]], [HOUSES[1], HOUSES[2]], [HOUSES[2], [-1.6, -11.2]], [[8.6, -11.2], HOUSES[3]], [HOUSES[3], HOUSES[4]], [[-10.1, 11.5], [-5.6, 14.6], [0.24, 16.1]], [[2.96, 16.1], [7.2, 14.4], [11.2, 8.5], HOUSES[4]]], HOUSES);
  },
};

const across = (l, z, y, sag, list) => l.line([0, z], [-5, z + 0.25], [5, z - 0.25], y, sag, list);
const alley = {
  id: 'alley', steps: true, title: 'The washing-line alley', url: MODELS + 'alley.glb', frames: [{ kind: 'arch', home: true, blank: false, at: [0, 0, 15], yaw: Math.PI, pages: ['square'] }, { kind: 'door', at: [-4.15, 0, 12.2], yaw: Math.PI / 2, pages: ['room'], title: 'A green door', paint: 'deep', panes: [{ x: -1.9, y: 1.1, w: 0.8, h: 1.15 }, { x: 2.0, y: 1.1, w: 0.8, h: 1.15 }] }, { kind: 'arch', onward: true, at: [0, 0.69, -14.2], pages: ['canal', 'gate'] }], lends: { square: OVER, room: (q, name) => /grass|hill|mountain/.test(name) || q.z > 6.05 }, sun: [0.30, -0.66, -0.69],
  objects: { ...land, Steps: 'road', House_L1: 'left corner house', House_L2: 'left side of the alley', House_L3: 'left side of the alley', House_R1: 'right corner house', House_R2: 'right side of the alley', House_R3: 'right side of the alley', House_C1: 'near left house', House_C2: 'near left house', House_C3: 'near right house', House_C4: 'near right house', Wall: 'garden wall', Doorway: 'near left house', House_B1: null, House_B2: null, House_B3: null, Yard: null, Tree_yard: null, Tree: 'trees', Tree_far: 'trees', Crates: 'crates and bench', Clutter: 'barrels, plants and signs' },
  enter: { stand: [0.2, 1.6, 6.6], look: [0, 2.6, -8], arc: [[0.35, 2.6, 11.6], [0.45, 1.9, 9.0]], glance: 10, bank: 0.8, travel: 5.8 },
  seats: [{ name: 'the bench', at: [-3.75, 9.6], face: 270, flat: true }, { name: 'the crate', at: [2.55, 3.9], face: 170 }, { name: 'the crate', at: [-1.15, -7.7], face: 215 }],
  trees: [[-4.2, -17.6]], green: [-14, 14], roofs: [[-3.9, 0.35], [-3.8, -5], [-3.9, -10], [3.9, 0.55], [3.9, -4.5], [3.9, -9.5], [-6.75, 6], [6.8, 5.9]],
  dress(l) {
    const t = l.s.pots, t0 = l.s.lights;
    for (const [x, z, s, c, d] of [[-1.25, -0.75, 0.8, 'coral', 0], [1.28, 0.35, 0.95, 'pink', 0.1], [-1.22, -3.1, 0.85, 'white', 0.3], [1.24, -7.6, 0.8, 'mustard', 0.5], [-1.2, -9.2, 0.9, 'lilac', 0.6], [1.2, -11.9, 1.0, 'coral', 0.7], [-3.9, 4.0, 1.1, 'mustard', 0.1], [-3.75, 4.75, 0.8, 'pink', 0.2], [3.95, 9.6, 1.0, 'white', 0.3], [-3.9, 11.4, 1.0, 'coral', 0.3], [-1.75, 13.6, 0.95, 'lilac', 0.3], [1.8, 13.6, 1.05, 'coral', 0.35]]) l.pot(x, z, s, c, t + d);
    l.apples(3.0, 4.75, t + 0.6);
    l.wallLantern([0, 1.2], 2.9, [-1, 0], t + 0.8); l.wallLantern([0, -2.6], 2.85, [1, 0], t + 1.0); l.wallLantern([0, -6.2], 3.1, [-1, 0], t + 1.2); l.wallLantern([0, -10.4], 3.3, [1, 0], t + 1.4); l.wallLantern([-2.0, 6], 2.5, [0, -1], t + 0.7);
    across(l, 1.6, 4.75, 0.14, [['shirt', 'bluestripe'], ['towel', 'mustard'], ['sock', 'coral']]); across(l, -0.6, 3.75, 0.12, [['sheet', 'white'], ['sock', 'mustard'], ['sock', 'mustard']]); across(l, -2.9, 5.2, 0.15, [['dress', 'dots'], ['shirt', 'cream']]); across(l, -4.6, 3.95, 0.12, [['trousers', 'blue'], ['shirt', 'redstripe'], ['sock', 'teal']]); across(l, -6.9, 4.9, 0.14, [['towel', 'check'], ['dress', 'pink']]); across(l, -9.0, 4.2, 0.12, [['sheet', 'check'], ['sock', 'plum'], ['sock', 'plum']]); across(l, -11.2, 5.0, 0.12, [['shirt', 'lilac'], ['trousers', 'plum']]);
    l.line([0, 7.6], [-7, 6.2], [7, 9], 4.3, 0.3, [['shirt', 'coral'], ['towel', 'redstripe'], ['trousers', 'slate'], ['sheet', 'dots'], ['dress', 'teal'], ['sock', 'cream'], ['sock', 'cream'], ['shirt', 'sky']]);
    for (const [a, b, y, sag, d] of [[[-7, 4.2], [7, 7.2], 3.55, 0.45, 0], [[-7, 10.6], [7, 7.4], 3.7, 0.5, 0.6]]) { const m = [0, (a[1] + b[1]) / 2], p = l.wall(m, a, y), q = l.wall(m, b, y); if (p && q) l.strand(l.hang(p, q, sag), t0 + d, 0.13, 0.62, 0.05); }
    let from = l.wall([0, -1.8], [-5, -1.8], 4.35); for (const [i, z] of [-5.6, -9.8].entries()) { const to = l.wall([0, z], [i % 2 ? -5 : 5, z], 4.4 + 0.2 * i); if (from && to) l.strand(l.hang(from, to, 0.2), t0 + 0.8 + i * 0.5, 0.12, 0.85, 0.03); from = to; }
    l.smoke([[-3.88, 0.35], [3.86, -4.45], [6.8, 5.9]]); l.cat(3.35, 4.35, [-0.35, 0.95], 3); l.flowers([-12, 12], [-26, -14], [0, 20], 90);
  },
};

const gate = {
  id: 'gate', title: 'The town gate', url: MODELS + 'gate.glb', frames: [{ kind: 'arch', home: true, blank: false, at: [0, 0, 15.7], yaw: Math.PI, pages: ['square'] }, { kind: 'gate', at: [0.9, -0.03, -12.6], pages: ['lane'] }, { kind: 'arch', onward: true, first: 1, at: [-6.3, 0, 11.4], yaw: Math.PI / 2, pages: ['alley', 'canal'], over: (q) => Math.abs(q.x) < 3.2 || q.z < -6 }], sun: [0.50, -0.66, -0.56],
  lends: { square: OVER, lane: (q, name, from) => !/^(Meadow|Road|River|Brook|Bridge|Fields|Farm|Windmill|Cypresses|Hills|Mountains)/.test(from) && !FIELD(q) },
  objects: { ...land, Road: 'road', Brook: 'river and fields', Bridge: 'river and fields', River: 'river and fields', Fields: 'river and fields', Farm: 'farm and windmill', Windmill: 'farm and windmill', Gatehouse: 'gate, towers and wall', Doors: 'doors and banners', House_1: 'left house', House_2: 'right house', Side_street: 'gate, towers and wall', Side_path: 'road', House_4: 'right house', Crates: 'crates and benches', Market: 'cart, stall and barrels', Hedgerow: 'bushes and field gate', Tree: 'bushes and field gate' },
  enter: { stand: [0.5, 1.6, 8.0], look: [0, 2.7, -4], arc: [[0.6, 2.4, 13.2], [0.8, 1.9, 10.6]], glance: 12, bank: 1, travel: 5.8 },
  seats: [{ name: 'the bench', at: [4.6, -10.9], face: 0, flat: true }, { name: 'the bench', at: [-5.45, 8.2], face: 270, flat: true }, { name: 'the crate', at: [4.15, 7.9], face: 60 }],
  trees: [[-7.8, -7.2]], green: [-13, 14], roofs: [[0, 0], [-8.35, 4.4], [8.4, 4.6], [-6.3, 11.4], [8.5, 11.5]],
  dress(l) {
    const t = l.s.pots, t0 = l.s.lights;
    for (const [x, z, s, c, d] of [[-2.55, 2.1, 1.1, 'coral', 0.5], [2.6, 1.95, 1.1, 'white', 0.55], [-5.35, 5.9, 0.9, 'pink', 0.2], [5.35, 2.35, 0.95, 'mustard', 0.4], [-5.6, 14.2, 0.85, 'lilac', 0.1], [5.4, 11.0, 1.0, 'coral', 0.1], [-1.85, 14.2, 1.0, 'white', 0.2], [1.9, 14.2, 1.05, 'pink', 0.25]]) l.pot(x, z, s, c, t + d);
    l.apples(3.05, 6.3, t + 0.7); for (const s of [-1, 1]) l.lantern(s * 2.62, 2.95, 1.75, t + 0.9);
    const cross = (a, b, m, y, sag, d) => { const p = l.wall(m, a, y), q = l.wall(m, b, y); if (p && q) l.strand(l.hang(p, q, sag), t0 + d, 0.12, 0.7, 0.06); }; cross([-9, 5.4], [9, 3.4], [0, 4.4], 4.6, 0.7, 0); cross([-9, 8.6], [9, 6.4], [0, 7.5], 4.7, 0.75, 0.6); cross([-9, 10.4], [9, 12.6], [0, 11.5], 4.6, 0.7, 0.3);
    l.line([0, 9.6], [-9, 11], [9, 9.0], 4.1, 0.35, [['sheet', 'white'], ['shirt', 'redstripe'], ['towel', 'mustard'], ['trousers', 'blue'], ['dress', 'dots'], ['shirt', 'sky'], ['sock', 'coral'], ['sock', 'coral'], ['towel', 'check'], ['shirt', 'cream'], ['trousers', 'plum']]);
    l.smoke([[-8.35, 4.4], [8.4, 4.6], [13.5, -43.5]]); l.cat(-5.45, 8.9, [0.8, -0.4], 3); l.flowers([-12.5, 12.5], [-12.4, -1.6], [0, 4], 230);
  },
};

const canal = {
  id: 'canal', lends: { square: OVER }, title: 'The quiet canal', url: MODELS + 'canal.glb', frames: [{ kind: 'arch', home: true, blank: false, at: [0, 0, 15], yaw: Math.PI, pages: ['square'] }, { kind: 'water', at: [-2.55, 0.3, 4.1], pages: ['pool'] }, { kind: 'arch', onward: true, at: [-1.9, 0, -19.6], pages: ['alley', 'gate'], over: (q) => q.x < 3.2 }, { kind: 'arch', onward: true, first: 1, at: [13.1, 0, -9.4], yaw: -Math.PI / 2, pages: ['alley', 'gate'], over: (q) => Math.abs(q.x) < 3.2 || q.z < -6 }], sun: [0.52, -0.66, -0.54],
  objects: { ...land, Path: 'quay', Canal: 'water', Quay: 'walls and bridge', Railings: 'walls and bridge', House_L1: 'near left house', House_L2: 'houses on the left', House_L3: 'houses on the left', House_L4: 'houses on the left', House_L5: 'houses on the left', House_R1: 'near right house', House_R2: 'houses across the water', House_R3: 'houses across the water', House_R5: 'houses across the water', House_End: 'houses across the water', Crates: 'crates and benches', Market: 'things on the quay', Boats: 'boats', Tree: 'trees', Tree_far: 'trees', Tree_end: 'trees' },
  enter: { stand: [0, 1.6, 12], look: [0, 1.6, 0] }, seats: [{ name: 'the bench', at: [-1.0, -2.6], face: 270, flat: true }, { name: 'the bench', at: [-4.55, -13.6], face: 270, flat: true }, { name: 'the crate', at: [-4.5, 6.6], face: 270 }],
  trees: [[-3.3, -8.4], [10.5, -17.6]], green: [-20, 14], roofs: [[-7.45, 9.6], [-7.5, 2.6], [-7.5, -3.7], [-7.5, -10], [14.4, 3], [14.4, 9.4], [14.4, -3]],
  dress(l) {
    const t = l.s.pots, t0 = l.s.lights; for (const [x, z, s, c, d] of [[-4.85, 11.5, 1.0, 'coral', 0], [-4.8, 7.95, 0.85, 'white', 0.1], [-4.85, 2.4, 0.95, 'pink', 0.2], [-4.8, -5.0, 1.0, 'mustard', 0.3], [-4.85, -10.2, 0.95, 'lilac', 0.4], [0.95, -9.6, 0.9, 'coral', 0.4], [11.7, 1.0, 1.0, 'white', 0.4]]) l.pot(x, z, s, c, t + d);
    for (const [z, y] of [[8.2, 2.7], [0.6, 2.75], [-7.0, 2.7], [-12.2, 2.7]]) l.wallLantern([-3, z], y, [-1, 0], t + 0.8);
    const over = (a, b, m, y, sag, d) => { const p = l.wall(m, a, y), q = l.wall(m, b, y); if (p && q) l.strand(l.hang(p, q, sag, 20), t0 + d, 0.08, 0.8, 0.09); }; over([-9, 5.0], [16, 1.6], [3, 3.4], 5.0, 1.1, 0); over([-9, -2.4], [16, -5.0], [3, -3.6], 5.0, 1.2, 0.6); over([-9, -9.4], [16, -8.0], [3, -8.7], 5.0, 1.1, 1.2);
    l.line([-2, 10.8], [-9, 11.2], [1.0, 10.7], 3.9, 0.2, []); l.smoke([[-7.5, 2.6], [14.4, 3.0], [-7.5, -10]]); l.cat(-4.5, 7.35, [0.9, 0.45], 3); l.flowers([-14, -10], [-10, 8], [0, 14], 20);
  },
};
const lane = {
  id: 'lane', title: 'The lane out of town', url: MODELS + 'lane.glb', frames: [{ kind: 'gate', home: true, blank: false, at: [0, -0.03, 13], yaw: Math.PI, pages: ['gate'] }, { kind: 'gate', at: [-3.801, -3.159, -14.4], yaw: 0.322, pages: ['mill'] }], sun: [0.50, -0.66, -0.56],
  heart: [-0.9, 25.6], lends: { mill: NEXT, gate: (q, name, from) => !/^(Meadow|Road|River|Brook|Bridge|Fields|Farm|Windmill|Cypresses|Hills|Mountains)/.test(from) && !FIELD(q) },
  objects: { ...land, Road: 'lane', River: 'river and fields', Fields: 'river and fields', Bridge: 'walls and bridge', Brook: 'river and fields', Walls: 'walls and bridge', Gate: 'gates and signpost', Crates: 'bench and crates', Cottage: 'cottage', Farm: 'farm and windmill', Windmill: 'farm and windmill', Hedgerow: 'bushes, cart and hay', ...Object.fromEntries([...Array(10)].map((_, i) => [`Poplar_${i}`, 'trees'])), Tree: 'trees', Tree_b: 'trees', Tree_c: 'trees', Tree_d: 'trees' },
  enter: { stand: [0, 1.6, 10], look: [0, 1.6, 0] }, seats: [{ name: 'the bench', at: [4.03, 3.2], face: 86, flat: true }, { name: 'the crate', at: [-0.17, 8.4], face: 300 }],
  trees: [[6.8, -1.4], [-8.4, -12.4], [-5.2, 6.5], [-5.6, 10.6], [6.6, 9.4], [8.2, -9.6]], green: [-18, 13], roofs: [[-9.6, -2.6]],
  dress(l) { const t = l.s.pots; l.flowers([-11, 11], [-22, 12.5], [0, 12], 700); l.smoke([[-9.6, -2.6]]); l.cat(3.0, -3.8, [-0.85, 0.5], 4, /stone/); for (const [x, z, s, c] of [[-6.0, -3.6, 1.0, 'coral'], [-5.6, -4.3, 0.85, 'white']]) l.pot(x, z, s, c, t); for (const s of [-1, 1]) l.lantern(s * 1.24, 2.0, 12.3, t + 0.6, [0, -1]); },
};
const mill = {
  id: 'mill', title: 'The mill across the river', url: MODELS + 'mill.glb', frames: [{ kind: 'gate', home: true, blank: false, at: [-1.901, -3.159, 13], yaw: Math.PI + 0.322, pages: ['lane'] }, { kind: 'gate', at: [6.581, -3.961, -14], yaw: -0.088, onward: true, pages: ['wood'] }], sun: [0.50, -0.66, -0.56],
  heart: [1, 53], lends: { lane: NEXT, wood: BIG('Windmill', 'Barn', 'Tree', 'Firs') },
  objects: { ...land, Road: 'road and bridge', Bridge: 'road and bridge', River: 'river', Brook: 'river', Jetty: 'river', Fields: 'fields', Farm: 'farmhouse', Windmill: 'windmill', Mill_details: 'windmill', Barn: 'barn', Walls: 'yard walls and gates', Gate: 'yard walls and gates', Crates: 'crates and bench', Clutter: 'cart, sacks and hives', ...Object.fromEntries([...Array(6)].map((_, i) => [`Tree_${i}`, 'trees'])), Firs: 'trees' },
  enter: { stand: [-1.901, 1.6, 10], look: [0, 1.6, 0] }, seats: [{ name: 'the bench', at: [-4.4, 0.1], face: 180, flat: true }, { name: 'the crate', at: [6.75, -3.05], face: 150 }, { name: 'the crate', at: [-10.2, -0.9], face: 200 }],
  trees: [[-1.5, -8.0], [2.6, -17.2], [10.4, -17.0], [-3.2, -16.6]], green: [-20, 3], roofs: [[9.7, -5.8], [-8.5, -4]],
  dress(l) {
    const t = l.s.pots; l.flowers([-12, 12], [-13, 1], [0, 12], 520); for (const [x, z, s, c, d] of [[7.0, -7.4, 1.0, 'coral', 0], [7.0, -4.4, 0.9, 'white', 0.1], [-6.9, -1.5, 0.85, 'pink', 0.2], [-10.0, -1.5, 0.95, 'mustard', 0.3]]) l.pot(x, z, s, c, t + d);
    for (const [x, z] of [[-1.901, 12.3], [6.581, -13.3]]) for (const s of [-1, 1]) l.lantern(x + s * 1.24, x < 0 ? -1.05 : -1.9, z - s * (x < 0 ? 0.4 : -0.1), t + 0.6, [0, x < 0 ? -1 : 1]);
    l.smoke([[9.7, -5.8]]); l.cat(-3.9, 0.1, [0.3, 0.95], 4, /wood/); l.apples(6.6, -2.2, t + 0.5);
  },
};
const wood = {
  id: 'wood', title: 'The lantern wood', url: MODELS + 'wood.glb', frames: [{ kind: 'gate', home: true, blank: false, at: [0, -0.03, 13], yaw: Math.PI, pages: ['mill'] }, { kind: 'arch', onward: true, first: 2, at: [0, 0, -14.2], pages: ['alley', 'gate', 'canal'] }, { kind: 'gate', onward: true, at: [8.04, -0.03, 0.6], yaw: -Math.PI / 2, pages: [] }], lends: { square: BIG('Oak', 'Far_'), mill: BIG('Oak', 'Far_') }, sun: [0.46, -0.72, -0.52], air: { fill: [0.98, 1.08, 1.04] },
  objects: { ...land, Path: 'path', Gate: 'walls and gate', Walls: 'walls and gate', Town_wall: 'old town wall', Ivy: 'old town wall', ...Object.fromEntries([...Array(9)].map((_, i) => [`Oak_${i}`, i < 4 ? 'near trees' : 'old trees'])), ...Object.fromEntries([...Array(44)].map((_, i) => [`Far_${i}`, 'deep wood'])), Undergrowth: 'bushes and mushrooms', Stones: 'standing stones', Crates: 'fallen log and bench', Posts: 'lantern posts' },
  enter: { stand: [0, 1.6, 10], look: [0, 1.6, 0] }, seats: [{ name: 'the fallen log', at: [4.9, 3.6], face: 60, flat: true }, { name: 'the bench', at: [-3.7, -8.4], face: 270, flat: true }],
  trees: [[-3.1, 8.4], [4.0, 8.6], [6.2, -3.9], [-1.2, 3.0], [-5.6, 2.2], [2.2, -4.3], [-5.4, -5.2], [2.7, -9.6]], green: [-14, 13], roofs: [[0, -14.2]],
  dress(l) {
    const t = l.s.pots, t0 = l.s.lights; l.flowers([-8, 8], [-13, 12], [0, 12], 420);
    for (const [i, [x, z]] of [[1.7, 9.9], [1.2, 4.4], [4.6, -0.5], [-2.6, -2.6], [-0.6, -7.9], [-1.8, -12.0]].entries()) l.lantern(x + 0.42, 1.68, z + 0.0, t + 0.3 + i * 0.35, [0, 1]);
    for (const s of [-1, 1]) l.lantern(s * 1.8, 2.75, -13.22, t + 2.4); const T = (x, y, z) => new THREE.Vector3(x, y, z);
    for (const [a, b, d] of [[T(-3.1, 4.3, 8.4), T(4.0, 4.0, 8.6), 0], [T(-1.2, 4.2, 3.0), T(6.2, 4.4, -3.9), 0.6], [T(-5.4, 4.4, -5.2), T(2.2, 4.3, -4.3), 1.2], [T(-5.0, 3.8, -11.0), T(2.7, 4.0, -9.6), 1.8]]) l.strand(l.hang(a, b, 0.9, 20), t0 + d, 0.1, 0.62, 0.06);
    l.cat(4.3, 3.3, [-0.8, 0.5], 4, /wood/);
  },
};
const room = {
  id: 'room', title: 'The painter’s kitchen', url: MODELS + 'room.glb', frames: [{ kind: 'door', home: true, blank: false, at: [0, 0, 2.7], yaw: Math.PI, pages: ['alley'], clear: 0.42, panes: [{ x: 1.9, y: 1.1, w: 0.8, h: 1.15 }, { x: -2.0, y: 1.1, w: 0.8, h: 1.15 }] }, { kind: 'door', onward: true, at: [3.1, 0, -0.75], yaw: -Math.PI / 2, pages: [], paint: 'teal' }], indoors: 'alley', sun: [0.40, -0.62, 0.68], air: { fill: [1.16, 1.13, 1.08], shade: [0.76, 0.70, 0.68] },
  objects: { Pictures: 'walls and ceiling', Floor: 'floor', Walls: 'walls and ceiling', Table: 'table', Seats: 'chairs', Stove: 'stove', Dresser: 'dresser', Easel: 'easel', Daybed: 'window seat', Belongings: 'rug, books and flowers' },
  enter: { stand: [0, 1.6, 1.4], look: [0, 1.4, -2] }, seats: [{ name: 'the window seat', at: [-0.2, -2.6], face: 180, flat: true }], trees: [], green: [-14, 14], roofs: [],
  dress(l) { const g = (x, y, z, size, when) => l.glow.push({ at: new THREE.Vector3(x, y, z), size, when }); g(0, 1.93, -0.86, 0.9, 1.0); g(-1.95, 0.55, -1.3, 0.55, 1.4); l.cat(-1.35, -2.42, [0.55, 0.85], 1.3); },
};
const bakery = {
  id: 'bakery', title: 'The baker’s shop', url: MODELS + 'bakery.glb', indoors: 'square', frames: [{ kind: 'door', home: true, blank: false, at: [0, 0, 2.7], yaw: Math.PI, pages: ['square'], clear: 0.42, panes: [{ x: 1.9, y: 1.1, w: 0.8, h: 1.15 }, { x: -1.9, y: 1.1, w: 0.8, h: 1.15 }] }, { kind: 'door', onward: true, at: [3.1, 0, 0.95], yaw: -Math.PI / 2, pages: [], paint: 'coral' }], sun: [0.40, -0.62, 0.68], air: { fill: [1.20, 1.12, 1.02], shade: [0.80, 0.70, 0.64] },
  objects: { Floor: 'floor', Walls: 'walls and ceiling', Counter: 'counter', Bread: 'bread and shelves', Oven: 'oven', Crates: 'crates and bench', Belongings: 'rug, sacks and lamps' },
  enter: { stand: [0, 1.6, 1.4], look: [0, 1.4, -2] }, seats: [{ name: 'the bench', at: [-2.55, 1.35], face: 270, flat: true }], trees: [], green: [-14, 14], roofs: [],
  dress(l) { const g = (x, y, z, size, when) => l.glow.push({ at: new THREE.Vector3(x, y, z), size, when }); g(-0.35, 1.97, -1.25, 0.8, 1.0); g(1.0, 1.97, -1.25, 0.8, 1.2); g(-2.2, 1.08, -1.4, 0.95, 1.4); g(-2.35, 1.1, -1.2, 0.6, 1.5); },
};
const pool = {
  id: 'pool', title: 'Something under the water', url: MODELS + 'pool.glb', look: true, frames: [{ kind: 'water', home: true, blank: false, under: true, at: [0, 0, 0], pages: ['canal'] }], sun: [0.35, -0.88, -0.32], air: { haze: [0.12, 0.44, 0.50, 0.15], fill: [0.72, 1.12, 1.16], under: 1 },
  objects: { Sandbed: 'sand', Sides: 'stone sides', Rim: 'paving', Stones: 'stones', Ruin: 'sunken things', Lilies: 'lily pads' }, trees: [], green: [-9, 9], roofs: [],
  dress(l) { for (const [x, z, n, h, d] of [[-1.08, -0.72, 13, 1.0, 0], [1.1, -0.45, 12, 0.85, 0.2], [-1.1, 0.5, 10, 0.7, 0.3], [0.8, 0.8, 8, 0.55, 0.4], [-0.4, -0.86, 8, 0.8, 0.3]]) l.weed(x, z, n, h, 0.3 + d); l.koi([[0, 0, 0.5, -0.75, 0.42, 0.95], [0, 0, 0.6, -1.0, -0.34, 0.85], [-0.1, 0.05, 0.4, -1.2, 0.5, 0.75], [0.05, 0.05, 0.56, -0.9, 0.3, 0.8], [0, 0, 0.26, -0.6, -0.55, 0.65]]); },
};
export const PLACES = [square, alley, gate, canal, room, lane, mill, wood, bakery, pool];
