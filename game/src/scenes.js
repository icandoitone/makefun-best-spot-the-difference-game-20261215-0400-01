// Scene catalogue for Lantern Row.
//
// Each scene is painted twice by paint.js: once plain, once with every
// difference in `diffs` switched on. A difference knows where it sits in
// picture space (x, y as fractions of the 600x600 picture, r the click
// radius in picture pixels) and what to call it when the player finds it,
// which the game announces in the toast line. The painter branches on the
// difference id, so this file is the single source of truth for what
// changed, where, and how generous the click target is.
//
// Difficulty rises two ways: more differences per scene, and later scenes
// hide them in busier, darker corners of the picture.

export const SCENES = [
  {
    id: 'lantern-row',
    name: 'Lantern Row',
    place: 'The night market, just after the lamps are lit',
    timeLimit: 90,
    hints: 3,
    diffs: [
      { id: 'grand-lantern', x: 0.500, y: 0.350, r: 52, label: 'The grand lantern changed colour' },
      { id: 'shop-sign',     x: 0.758, y: 0.300, r: 44, label: 'The shop sign was flipped' },
      { id: 'bright-star',   x: 0.200, y: 0.117, r: 40, label: 'A bright star appeared' },
      { id: 'counter-jar',   x: 0.183, y: 0.770, r: 44, label: 'A jar vanished from the counter' },
      { id: 'awning-cat',    x: 0.700, y: 0.520, r: 46, label: 'The awning cat changed its coat' },
    ],
  },
  {
    id: 'harbour-dusk',
    name: 'Harbour at Dusk',
    place: 'Fishing boats coming home under a copper sky',
    timeLimit: 105,
    hints: 3,
    diffs: [
      { id: 'lighthouse-band', x: 0.820, y: 0.380, r: 46, label: 'The lighthouse band changed colour' },
      { id: 'boat-sail',       x: 0.440, y: 0.600, r: 52, label: 'The middle sail was re-dyed' },
      { id: 'harbour-buoy',    x: 0.587, y: 0.865, r: 42, label: 'The harbour buoy is gone' },
      { id: 'extra-gull',      x: 0.300, y: 0.180, r: 42, label: 'An extra gull joined the flock' },
      { id: 'keeper-window',   x: 0.685, y: 0.735, r: 40, label: 'The keeper\u2019s window went dark' },
      { id: 'pier-flag',       x: 0.150, y: 0.540, r: 42, label: 'The pier flag turned with the wind' },
      { id: 'pier-barrel',     x: 0.240, y: 0.710, r: 44, label: 'A barrel rolled off the pier' },
    ],
  },
  {
    id: 'moon-garden',
    name: 'The Moon Garden',
    place: 'A tea house garden, fireflies over the pond',
    timeLimit: 120,
    hints: 3,
    diffs: [
      { id: 'stone-lantern',  x: 0.160, y: 0.700, r: 44, label: 'The stone lantern went out' },
      { id: 'pond-koi',       x: 0.380, y: 0.840, r: 46, label: 'The big koi changed colour' },
      { id: 'bridge-post',    x: 0.620, y: 0.580, r: 40, label: 'A bridge post is missing' },
      { id: 'blossom-cluster',x: 0.820, y: 0.280, r: 48, label: 'One blossom cluster turned white' },
      { id: 'tea-cup',        x: 0.780, y: 0.740, r: 40, label: 'A tea cup vanished from the table' },
      { id: 'garden-umbrella',x: 0.780, y: 0.570, r: 52, label: 'The garden umbrella was re-striped' },
      { id: 'pond-frog',      x: 0.280, y: 0.760, r: 40, label: 'The frog hopped off its rock' },
      { id: 'hanging-scroll', x: 0.200, y: 0.550, r: 42, label: 'The hanging scroll was flipped' },
      { id: 'eave-lantern',   x: 0.345, y: 0.305, r: 42, label: 'The eave lantern changed colour' },
    ],
  },
];

/** Total differences across the whole game, for the victory screen. */
export const TOTAL_DIFFS = SCENES.reduce((sum, s) => sum + s.diffs.length, 0);
