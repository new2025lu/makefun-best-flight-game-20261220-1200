// Screenshot staging: ?shot=cover|rescue|cockpit|landing puts the
// seaplane in a real moment of each sortie — mid-ring at sunset, a
// life ring falling toward a boat, the lit cockpit by the lighthouse,
// and final approach over the harbour — then paints it for the camera.

import { startSortie } from './flight.js';

export function stageShot(game, name) {
  if (name === 'rescue') {
    startSortie(game, 1);
    Object.assign(game.plane, {
      x: 468, y: 106, z: 58, heading: 0.71, pitch: -0.05, roll: 0.3,
      speed: 47, throttle: 0.62, vy: -3, fuel: 82, hull: 100, cargo: 6,
    });
    game.objective = 1;
    game.score = 385;
    game.time = 74;
    game.drops.push({
      x: 578, y: 40, z: 188, vx: 20, vy: -9, vz: 24, landed: false, hit: false,
    });
    game.banner = 'Life ring away!  6 left';
    game.bannerUntil = 999;
  } else if (name === 'cockpit') {
    startSortie(game, 0);
    game.camera = 'cockpit';
    Object.assign(game.plane, {
      x: 205, y: 228, z: 205, heading: -0.1, pitch: 0.02, roll: -0.18,
      speed: 58, throttle: 0.78, vy: 1.8, fuel: 74, hull: 96,
    });
    game.objective = 2;
    game.score = 900;
    game.time = 96;
    game.banner = 'Lighthouse Turn ahead';
    game.bannerUntil = 999;
  } else if (name === 'landing') {
    startSortie(game, 2);
    Object.assign(game.plane, {
      x: -486, y: 64, z: -712, heading: 0.15, pitch: -0.1, roll: 0.1,
      speed: 41, throttle: 0.34, vy: -2.9, fuel: 38, hull: 92,
    });
    game.objective = 4;
    game.score = 2150;
    game.time = 188;
    game.banner = 'All objectives done — land at the home strip!';
    game.bannerUntil = 999;
  } else {
    // cover: banking through the harbour gate at last light
    startSortie(game, 0);
    Object.assign(game.plane, {
      x: -212, y: 172, z: -108, heading: -0.88, pitch: 0.04, roll: 0.36,
      speed: 61, throttle: 0.82, vy: 3.1, fuel: 88, hull: 100,
    });
    game.objective = 0;
    game.score = 0;
    game.time = 21;
    game.banner = 'Harbor Gate ahead — thread the ring!';
    game.bannerUntil = 999;
  }
  // A few vapour and spray particles so stills feel alive.
  for (let i = 0; i < 26; i++) {
    game.particles.push({
      x: game.plane.x - Math.sin(game.plane.heading) * i * 4 + (Math.random() - 0.5) * 16,
      y: game.plane.y - i * 0.35 + (Math.random() - 0.5) * 5,
      z: game.plane.z - Math.cos(game.plane.heading) * i * 4 + (Math.random() - 0.5) * 16,
      vx: 0, vy: -0.6, vz: 0,
      life: 2, age: i * 0.05,
      color: i % 3 === 0 ? '#ffd23f' : 'rgba(255,255,255,0.8)',
      size: 2.2,
    });
  }
  return game;
}
