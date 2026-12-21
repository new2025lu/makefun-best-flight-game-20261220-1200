// The island: a heightfield with a harbour bay, an ember-lit ridge and
// a flat home strip, plus every prop the renderer billboards — pines,
// harbour houses, the lighthouse, turbines, boats and balloons.
// Everything is deterministic (seeded), so screenshots stage reliably.

import { RUNWAY, HARBOR, LIGHTHOUSE } from './config.js';

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const gauss = (x, z, cx, cz, r, h) => {
  const dx = x - cx;
  const dz = z - cz;
  return h * Math.exp(-(dx * dx + dz * dz) / (r * r));
};

// Terrain height in metres; sea level is 0. The island is a chain of
// gaussian hills over a broad shelf, carved by the harbour bay and
// flattened at the runway and the town.
export function terrainHeight(x, z) {
  let h = -26;
  h += gauss(x, z, -60, 760, 1050, 105); // main island shelf
  h += gauss(x, z, 60, 1500, 520, 215); // ember summit
  h += gauss(x, z, -650, 980, 430, 165); // turbine ridge
  h += gauss(x, z, 520, 900, 480, 135); // east reach
  h += gauss(x, z, -420, 260, 460, 85); // home shore
  h += gauss(x, z, 560, 640, 210, 70); // lighthouse point
  h += gauss(x, z, -980, 1500, 380, 95); // far north-west isle
  h += gauss(x, z, 1050, 1600, 420, 88); // far north-east isle
  h += 14 * Math.sin(x * 0.004 + z * 0.0021) * Math.cos(z * 0.0034);
  h -= gauss(x, z, HARBOR.x + 260, HARBOR.z - 160, 380, 95); // harbour bay
  // Flatten the runway apron and the harbour town terrace.
  const rw = Math.exp(-(((x - RUNWAY.x) / 130) ** 2 + ((z - RUNWAY.z) / 330) ** 2));
  h = h * (1 - rw) + 7 * rw;
  const tw = Math.exp(-(((x - HARBOR.x) / 240) ** 2 + ((z - HARBOR.z) / 240) ** 2));
  h = h * (1 - tw * 0.85) + 10 * tw * 0.85;
  return h;
}

export function isRunway(x, z) {
  return Math.abs(x - RUNWAY.x) < RUNWAY.width / 2 + 6 &&
    Math.abs(z - RUNWAY.z) < RUNWAY.length / 2 + 10;
}

function scatter(rand, count, accept) {
  const out = [];
  let guard = count * 40;
  while (out.length < count && guard-- > 0) {
    const x = -1500 + rand() * 3000;
    const z = -700 + rand() * 2900;
    const y = terrainHeight(x, z);
    const item = accept(x, y, z, rand);
    if (item) out.push(item);
  }
  return out;
}

export function buildWorld() {
  const rand = rng(20261221);
  const trees = scatter(rand, 420, (x, y, z, r) =>
    y > 16 && y < 235 && !isRunway(x, z)
      ? { x, y, z, s: 0.75 + r() * 0.9, hue: r() }
      : null);
  const rocks = scatter(rand, 90, (x, y, z, r) =>
    y > 2 && y < 320 ? { x, y, z, s: 0.5 + r() * 1.3, rot: r() * 6.28 } : null);
  // Harbour town: whitewashed houses with ember roofs around the bay,
  // a church tower, and moored boats along the quay.
  const houses = [];
  for (let i = 0; i < 64; i++) {
    const a = rand() * Math.PI * 1.5 - 0.4;
    const d = 40 + rand() * 230;
    const x = HARBOR.x + Math.cos(a) * d;
    const z = HARBOR.z + Math.sin(a) * d * 0.8;
    const y = terrainHeight(x, z);
    if (y < 3) continue;
    houses.push({
      x, y, z,
      w: 13 + rand() * 12,
      h: 9 + rand() * 15,
      roof: ['#c2502e', '#a83e2a', '#d4693b', '#8f4a5a'][i % 4],
      lit: rand() > 0.35,
    });
  }
  const turbines = [];
  for (let i = 0; i < 6; i++) {
    const x = -800 + i * 62;
    const z = 900 + Math.sin(i * 1.7) * 90;
    turbines.push({ x, y: terrainHeight(x, z), z, phase: rand() * 6.28 });
  }
  const boats = [
    { x: 120, z: -260, hue: '#e8e3d5', sail: true },
    { x: 640, z: 260, hue: '#3f7fbf', sail: true },
    { x: 820, z: 820, hue: '#b8452e', sail: false },
    { x: -80, z: 1080, hue: '#e8b13c', sail: false },
    { x: -820, z: 520, hue: '#e8e3d5', sail: false },
    { x: 430, z: -60, hue: '#7a4a8f', sail: true },
    { x: -240, z: -520, hue: '#2e8f6b', sail: true },
    { x: 980, z: 380, hue: '#e8e3d5', sail: true },
  ].map((b) => ({ ...b, y: 0, bob: rand() * 6.28 }));
  const balloons = [
    { x: -300, y: 330, z: 900, c1: '#e2543e', c2: '#f4d35e' },
    { x: 700, y: 390, z: 1250, c1: '#3f7fbf', c2: '#e8e3d5' },
    { x: 120, y: 430, z: 1750, c1: '#7a4a8f', c2: '#f2a65a' },
  ];
  const clouds = [];
  for (let i = 0; i < 46; i++) {
    clouds.push({
      x: -2400 + rand() * 4800,
      y: 520 + rand() * 300,
      z: -1200 + rand() * 4200,
      s: 90 + rand() * 190,
      warm: rand(),
    });
  }
  const birds = [];
  for (let i = 0; i < 26; i++) {
    birds.push({
      x: -900 + rand() * 1800,
      y: 190 + rand() * 170,
      z: -200 + rand() * 1800,
      phase: rand() * 6.28,
    });
  }
  return {
    trees,
    rocks,
    houses,
    turbines,
    boats,
    balloons,
    clouds,
    birds,
    lighthouse: { ...LIGHTHOUSE, y: terrainHeight(LIGHTHOUSE.x, LIGHTHOUSE.z) },
  };
}
