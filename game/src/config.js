// Ember Coast Rescue — shared constants: the sunset palette, the three
// sorties and the airfield the rescue seaplane calls home.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const FOCAL = 920;

// Golden-hour palette. Sky runs violet -> ember -> gold at the horizon;
// the sea mirrors it, the island is lit warm from the west.
export const PAL = {
  skyTop: '#2b2350',
  skyMid: '#7a3b69',
  skyLow: '#e2703a',
  skyGlow: '#ffc46b',
  sun: '#fff3c4',
  seaDeep: '#173a5e',
  seaMid: '#1f5f7a',
  seaGlitter: '#ffb35c',
  sand: '#e8c48a',
  grass: '#5d9c59',
  grassDry: '#a8a04e',
  forest: '#2e6b46',
  rock: '#8a6a5c',
  rockHigh: '#b08a72',
  snow: '#f4e9dc',
  ink: '#10182b',
  panel: 'rgba(13,20,38,0.82)',
  panelEdge: 'rgba(255,196,107,0.55)',
  text: '#fdf6e9',
  dim: '#b9c4dd',
  accent: '#ffb35c',
  teal: '#3fd0c9',
  ring: '#ffd23f',
  danger: '#ff5d5d',
  good: '#7be495',
};

// Home strip on the south shore, heading north (heading 0 = +z).
export const RUNWAY = { x: -430, z: -330, length: 380, width: 38, heading: 0 };
export const HARBOR = { x: 300, z: 120 };
export const LIGHTHOUSE = { x: 560, z: 640 };

// The three sorties. Rings and boats are world positions [x, y, z];
// the last objective of every sortie is a landing back home.
export const MISSIONS = [
  {
    id: 'rings',
    name: 'Ember Rings',
    brief: 'Thread 8 sunset rings around the coast, then land.',
    par: 240,
    gust: 0.35,
    kind: 'ring',
    targets: [
      [-430, 178, 60, 'Harbor Gate'],
      [-180, 170, 420, 'Pine Climb'],
      [140, 210, 640, 'Lighthouse Turn'],
      [520, 180, 900, 'East Reach'],
      [330, 250, 1250, 'Ember Ridge'],
      [-60, 300, 1400, 'High Meadow'],
      [-520, 240, 1150, 'Turbine Line'],
      [-560, 150, 420, 'Homeward'],
    ],
  },
  {
    id: 'rescue',
    name: 'Life-Ring Rescue',
    brief: 'Drop a life ring to 5 boats in trouble (SPACE), then land.',
    par: 300,
    gust: 0.5,
    kind: 'drop',
    targets: [
      [120, 0, -260, 'Fishing boat Alba'],
      [640, 0, 260, 'Sailboat Mira'],
      [820, 0, 820, 'Trawler Ost'],
      [-80, 0, 1080, 'Kayak pair'],
      [-820, 0, 520, 'Ferry Skerry'],
    ],
  },
  {
    id: 'patrol',
    name: 'Golden Patrol',
    brief: 'Photograph 4 landmarks at last light, then land. Gusty!',
    par: 210,
    gust: 1.0,
    kind: 'photo',
    targets: [
      [560, 190, 640, 'Lighthouse'],
      [300, 150, 120, 'Harbor town'],
      [-650, 300, 980, 'Turbine ridge'],
      [60, 340, 1500, 'Ember summit'],
    ],
  },
];

export const START = {
  x: RUNWAY.x,
  y: 150,
  z: RUNWAY.z - 520,
  heading: 0,
  pitch: 0.02,
  speed: 52,
  throttle: 0.72,
};
