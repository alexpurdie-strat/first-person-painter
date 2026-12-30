// Every tunable value lives here. Sizes are in pixels on a 1080-high page, times in seconds.
// The sliders change these live; "Copy settings" in the panel gives you the brush block to paste back.
export const settings = {
  brush: {
    size: 85,            // brush radius when sweeping
    slowSize: 20,        // brush radius when moving slowly, for details
    sweepSpeed: 1500,    // pointer speed (page pixels per second) that counts as a full sweep
    bleedDistance: 34,   // how far paint creeps outward after the brush passes
    lineBleed: 0.11,     // how easily a sweep slips over ink lines (0 = rarely)
    slowLineBleed: 0,    // the same for slow, careful strokes
    dryingTime: 2.9,     // how long a wash stays wet
    edgeDarkness: 1.1,  // extra pigment left at the rim of a dried wash
    firstPass: 0.55,     // strength of one pass
    fullStrength: 0.95,  // strength after a second pass
    granulation: 0.55,   // paper grain and uneven pigment showing in the paint
    completion: 0.8,     // the page finishes when its objects are this colored on average (big or small, each counts once)...
    nudgeAfter: 5,       // seconds without painting before unfinished sections glow
    objectMinimum: 0.6,  // ...and every single one has at least this much
  },
  nudge: { // the glow that points out unfinished sections after a pause (its wait is brush.nudgeAfter)
    breath: 3.4,         // seconds for one glow to swell and fade
    strength: 0.9, width: 30, atOnce: 3, // how bright, how wide in page pixels, how many sections together (up to 3)
    color: '#FFC24D',
  },
  enter: { // times in seconds, places in metres (x right, y up, z towards you)
    wash: 3.2,           // the last wash filling the rest of the page
    pause: 0.5,          // a breath before the camera moves
    travel: 6.5,          // the walk from page to place
    arc: [[-1.6, 5.7, 17.6], [-2.0, 2.5, 13.2]], // a gentle curve that always moves closer
    glance: 13, bank: 1.2, // how far it looks left, then right, on the way in, and how much it leans (degrees)
    stand: [1.3, 1.6, 9.4], look: [0.9, 2.2, -6], fov: 50,
    sharpness: 1.5,      // line smoothness while moving...
    maxLines: 1320,      // ...but never drawn taller than this many pixels; both drop by themselves if frames run late
    maxColor: 1120,      // the same for the paint layer, which is soft anyway
  },
  life: {
    leaves: 1.1, treeLeaves: 48, bushLeaves: 100, // when they grow in, and how many per square metre
    // what arrives as you step in; seconds count from the first camera movement
    fences: 1.4, flowers: 0.8, pots: 1.8, lights: 1.9, laundry: 2.9, smoke: 2.5, cat: 4.2, birds: 3.4,
    birdCount: 8, flowerCount: 260, breeze: 1,
  },
  walk: { // first person; metres and seconds
    eye: 1.6, speed: 2.3, run: 4.2, radius: 0.36, // Shift runs
    look: 2.2,           // how far the view turns for a given mouse movement
    jump: 0.7, gravity: 11, // how high a jump lifts you, and how fast you come down
    stepUp: 0.3, grab: 0.62, climb: 1.85, // ledges you walk up without jumping, and how far above your feet a jump can still catch one, and the highest you can climb
    sway: 0.022,         // the gentle rise and fall of each step (0 = none)
  },
  sit: { // sitting down and getting up, seen from outside
    reach: 1.7,          // how close you must be to a seat
    wide: 1.72, profile: 112, // while they sit or stand: metres away, and from which side (0 is behind them, 90 is side on)
    back: 1.55, behind: 36, above: 0.17, tilt: 4, // once settled: metres away, the angle, height above their head, degrees down
    yaw: 20, pitch: 9, look: 1, // how far you can glance around, in degrees, and how readily
    zoom: 1.35, down: 1.3, up: 1.15, settle: 2.8, home: 0.9, // seconds: the pull back, sitting, standing, drifting round to the view, and back to your own eyes
    dip: 0.32, paint: 0.6, // seconds to fade through paper (only when less motion is asked for), and for your painter to be drawn and colored
  },
  held: { // the brush in your hand
    trail: 0.07,         // how far the tip lags behind your movement
    ease: 6,             // how gently it takes up your movement (lower = softer)
    spring: 8,           // how quickly it comes back
    settle: 0.85,        // how soon it stops swinging (1 = no swing at all)
    most: 0.2,           // furthest bend
  },
  paper: { color: '#FBF8F1', grain: 0.032, margin: 26 },
  ink: {
    color: '#1E1916',
    silhouette: 3.5, structure: 2.25, far: 1.25, // widths; "far" is used for distant hills
    detail: 0.8,        // strength of the drawn-in texture lines (cobbles, tiles, grain)
    detailFade: [16, 62], // metres over which fine detail thins out
    wobble: 1.1,        // how far lines wander
    unevenness: 0.25,   // how much lines swell and thin
    inside: 0.74, insideDetail: 0.7, // a finer, lighter pen once you stand in the place
    leafy: 3.2,         // extra scalloping on leaves and flowers
    breaks: 0.16,       // how often thin lines lift off the paper
  },
};
export const sliders = [ // key, label, min, max, step
  ['size', 'Sweeping brush size', 12, 140, 1], ['slowSize', 'Slow brush size', 6, 80, 1], ['sweepSpeed', 'Speed for full size', 400, 4000, 50], ['bleedDistance', 'Bleed distance', 0, 90, 1], ['lineBleed', 'Line bleed, sweeping', 0, 1, 0.01], ['slowLineBleed', 'Line bleed, slow', 0, 1, 0.01],
  ['dryingTime', 'Drying time', 0.4, 6, 0.1], ['edgeDarkness', 'Edge darkness', 0, 2, 0.05], ['firstPass', 'First pass strength', 0.15, 0.9, 0.01],
  ['granulation', 'Paper grain in paint', 0, 1.2, 0.05], ['completion', 'Completion, average', 0.3, 1, 0.01], ['nudgeAfter', 'Pause before nudge', 2, 30, 1], ['objectMinimum', 'Least for each object', 0, 0.95, 0.01],
];
