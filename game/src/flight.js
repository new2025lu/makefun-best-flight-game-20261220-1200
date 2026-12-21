// Flight model and sortie logic: a forgiving arcade seaplane with
// throttle, stall, gusts, fuel and hull, three objective kinds
// (rings, life-ring drops, photo gates) and a landing to finish.

import { MISSIONS, START, RUNWAY } from './config.js';
import { terrainHeight, isRunway } from './world.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createGame(missionIndex = 0) {
  const mission = MISSIONS[missionIndex];
  return {
    mission,
    missionIndex,
    screen: 'title', // title | play | paused | done
    time: 0,
    score: 0,
    objective: 0, // index into mission.targets; == length => land
    banner: '',
    bannerUntil: 0,
    message: '',
    camera: 'chase', // chase | cockpit
    plane: {
      x: START.x, y: START.y, z: START.z,
      heading: START.heading, pitch: START.pitch, roll: 0,
      speed: START.speed, throttle: START.throttle,
      vy: 0, fuel: 100, hull: 100, cargo: 8,
      stalled: false, splashed: false,
    },
    drops: [], // falling life rings {x,y,z,vx,vy,vz,landed,hit}
    particles: [],
    ringsHit: [],
    result: null,
    shake: 0,
  };
}

export function startSortie(game, missionIndex) {
  const fresh = createGame(missionIndex);
  fresh.screen = 'play';
  fresh.banner = `${fresh.mission.name} — ${fresh.mission.brief}`;
  fresh.bannerUntil = 4.5;
  Object.assign(game, fresh);
  return game;
}

function banner(game, text, seconds = 2.6) {
  game.banner = text;
  game.bannerUntil = game.time + seconds;
}

export function targetOf(game) {
  const t = game.mission.targets[game.objective];
  if (t) return { x: t[0], y: t[1], z: t[2], name: t[3] };
  return { x: RUNWAY.x, y: 8, z: RUNWAY.z, name: 'Home strip — land!' };
}

function burst(game, x, y, z, color, count, spread = 9) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 3 + Math.random() * spread;
    game.particles.push({
      x, y, z,
      vx: Math.cos(a) * v, vy: Math.random() * 8 - 1, vz: Math.sin(a) * v,
      life: 0.9 + Math.random() * 0.9, age: 0, color,
      size: 1.6 + Math.random() * 2.6,
    });
  }
}

function completeObjective(game, points, text) {
  game.score += points;
  const t = game.mission.targets[game.objective];
  if (t) burst(game, t[0], Math.max(t[1], 6), t[2], '#ffd23f', 34);
  game.objective += 1;
  if (game.objective >= game.mission.targets.length) {
    banner(game, `${text}  All objectives done — land at the home strip!`, 3.4);
  } else {
    banner(game, text);
  }
}

export function dropLifeRing(game) {
  const p = game.plane;
  if (game.mission.kind !== 'drop' || p.cargo <= 0) return false;
  p.cargo -= 1;
  game.drops.push({
    x: p.x, y: p.y - 3, z: p.z,
    vx: Math.sin(p.heading) * p.speed * 0.92,
    vy: p.vy - 2,
    vz: Math.cos(p.heading) * p.speed * 0.92,
    landed: false, hit: false,
  });
  banner(game, `Life ring away!  ${p.cargo} left`, 1.6);
  return true;
}

function stepDrops(game, dt) {
  for (const d of game.drops) {
    if (d.landed) continue;
    d.vy -= 9.8 * dt * 0.55; // the ring flutters down under its streamer
    d.vx *= 1 - 0.55 * dt;
    d.vz *= 1 - 0.55 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.z += d.vz * dt;
    if (d.y <= 1.2) {
      d.y = 1.2;
      d.landed = true;
      burst(game, d.x, 2, d.z, '#bfe8ff', 22, 6);
      const t = game.mission.targets[game.objective];
      if (t && game.mission.kind === 'drop') {
        const dist = Math.hypot(d.x - t[0], d.z - t[2]);
        if (dist < 55) {
          d.hit = true;
          const points = Math.round(400 - dist * 5);
          completeObjective(game, points,
            dist < 18 ? `Perfect drop! +${points}` : `Ring delivered +${points}`);
        } else {
          banner(game, `Missed by ${Math.round(dist)} m — line up lower and slower`, 2.2);
        }
      }
    }
  }
}

function finish(game, landed, note) {
  const p = game.plane;
  const timeBonus = Math.max(0, Math.round((game.mission.par - game.time) * 4));
  const hullBonus = Math.round(p.hull * 2);
  if (landed) game.score += 500 + timeBonus + hullBonus;
  game.screen = 'done';
  game.result = {
    landed,
    note,
    score: game.score,
    time: game.time,
    par: game.mission.par,
    objectives: Math.min(game.objective, game.mission.targets.length),
    total: game.mission.targets.length,
    timeBonus: landed ? timeBonus : 0,
    hullBonus: landed ? hullBonus : 0,
  };
}

// input: {pitch, roll, throttle, drop} each -1..1 (drop is a boolean edge)
export function step(game, input, dt) {
  if (game.screen !== 'play') return;
  const p = game.plane;
  const gust = game.mission.gust;
  game.time += dt;

  // Controls: pitch and roll ease toward the stick, throttle spools.
  const pitchTarget = clamp(input.pitch, -1, 1) * 0.42;
  p.pitch += (pitchTarget - p.pitch) * Math.min(1, dt * 2.6);
  const rollTarget = clamp(input.roll, -1, 1) * 0.85;
  p.roll += (rollTarget - p.roll) * Math.min(1, dt * 3.2);
  p.throttle = clamp(p.throttle + input.throttle * dt * 0.55, 0, 1);
  if (input.drop) dropLifeRing(game);

  // Airspeed: engine pulls toward throttle speed, pitch trades height.
  const targetSpeed = 16 + p.throttle * 66;
  p.speed += (targetSpeed - p.speed) * dt * 0.45;
  p.speed -= Math.sin(p.pitch) * 13 * dt;
  p.speed = clamp(p.speed, 9, 96);
  p.stalled = p.speed < 25 && p.y > terrainHeight(p.x, p.z) + 14;

  // Gusts push the nose and wings around, worse on the patrol.
  const t = game.time;
  const gustPitch = Math.sin(t * 1.7 + p.z * 0.01) * 0.02 * gust;
  const gustRoll = Math.sin(t * 2.3 + p.x * 0.008) * 0.05 * gust;

  const turn = Math.tan(p.roll + gustRoll) * 9.8 / Math.max(p.speed, 20);
  p.heading = wrapAngle(p.heading + turn * dt);
  const climb = Math.sin(p.pitch + gustPitch) * p.speed;
  p.vy = p.stalled ? climb - 11 : climb;
  p.x += Math.sin(p.heading) * p.speed * dt;
  p.z += Math.cos(p.heading) * p.speed * dt;
  p.y += p.vy * dt;
  p.y = Math.min(p.y, 720);
  p.fuel = Math.max(0, p.fuel - dt * (0.22 + p.throttle * 0.5));
  if (p.fuel <= 0) p.throttle = Math.max(0, p.throttle - dt * 0.4);

  // Wingtip vapour in hard turns, spray when skimming the sea.
  if (Math.abs(p.roll) > 0.55 && Math.random() < 0.6) {
    game.particles.push({
      x: p.x, y: p.y, z: p.z, vx: 0, vy: -1, vz: 0,
      life: 0.7, age: 0, color: 'rgba(255,255,255,0.75)', size: 2.4,
    });
  }
  if (p.y < 9 && Math.random() < 0.8) {
    burst(game, p.x, 1, p.z, '#dff4ff', 3, 7);
  }

  stepDrops(game, dt);
  for (const pt of game.particles) {
    pt.age += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.z += pt.vz * dt;
    pt.vy -= 3.5 * dt;
  }
  game.particles = game.particles.filter((pt) => pt.age < pt.life);

  // Objectives.
  const target = game.mission.targets[game.objective];
  if (target && game.mission.kind !== 'drop') {
    const dx = p.x - target[0];
    const dy = p.y - target[1];
    const dz = p.z - target[2];
    const dist = Math.hypot(dx, dy, dz);
    const radius = game.mission.kind === 'photo' ? 52 : 34;
    if (dist < radius) {
      const centre = dist < 13;
      const points = game.mission.kind === 'photo' ? 350 : centre ? 400 : 250;
      game.ringsHit.push(game.objective);
      completeObjective(game, points,
        game.mission.kind === 'photo'
          ? `📸 ${target[3]} photographed +${points}`
          : centre
            ? `Dead centre! +${points}`
            : `${target[3]} threaded +${points}`);
    }
  }

  // Ground contact: runway and calm water are landings, the rest hurts.
  const ground = terrainHeight(p.x, p.z);
  const floor = Math.max(ground, 0);
  if (p.y <= floor + 3.2) {
    const gentle = p.vy > -7 && Math.abs(p.roll) < 0.35;
    const onStrip = isRunway(p.x, p.z);
    const onWater = ground < 0;
    if (game.objective >= game.mission.targets.length && gentle && (onStrip || onWater)) {
      p.y = floor + 3.2;
      finish(game, true, onStrip ? 'Touchdown on the home strip.' : 'A smooth water landing by the harbour.');
      burst(game, p.x, p.y + 4, p.z, '#7be495', 46, 12);
      return;
    }
    if (gentle && onWater && p.speed < 34) {
      // Seaplane: float, slow, and let the pilot throttle up again.
      p.y = 3.2;
      p.vy = 0;
      p.speed = Math.max(0, p.speed - 26 * dt);
      if (!p.splashed) {
        p.splashed = true;
        banner(game, 'On the water — throttle up and lift off again', 2.4);
        burst(game, p.x, 2, p.z, '#dff4ff', 30, 9);
      }
    } else if (gentle && onStrip && p.speed < 40) {
      p.y = floor + 3.2;
      p.vy = 0;
      p.speed = Math.max(0, p.speed - 20 * dt);
      banner(game, 'Rolling on the strip — finish the objectives, then land', 2.2);
    } else {
      p.hull -= 34;
      game.shake = 0.55;
      burst(game, p.x, p.y + 2, p.z, '#ff9a5c', 36, 11);
      p.y = floor + 26;
      p.pitch = 0.12;
      p.speed = Math.max(p.speed, 38);
      banner(game, p.hull > 0 ? 'Hard knock! Hull damaged — climb away' : 'The hull gives up…', 2.6);
      if (p.hull <= 0) finish(game, false, 'The seaplane settles into the ember sea.');
    }
  } else {
    p.splashed = false;
  }
}
