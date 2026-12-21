// Renderer: a painter's-algorithm 3D view over the island at golden
// hour — gradient sky and sun, glittering sea, a shaded heightfield,
// billboarded pines, harbour, lighthouse with a sweeping beam,
// turbines, boats, balloons, glowing objective rings and particles.

import { FOCAL, PAL, RUNWAY } from './config.js';
import { terrainHeight } from './world.js';
import { drawPlane, drawCockpit } from './aircraft.js';

const SUN = { azimuth: -0.92, elevation: 0.16 }; // west-northwest, low

export function cameraBasis(plane, cockpit) {
  const back = cockpit ? 0 : 46;
  const up = cockpit ? 4 : 13;
  const cam = {
    x: plane.x - Math.sin(plane.heading) * back,
    y: plane.y + up,
    z: plane.z - Math.cos(plane.heading) * back,
  };
  const cp = Math.cos(plane.pitch);
  const fwd = {
    x: Math.sin(plane.heading) * cp,
    y: Math.sin(plane.pitch),
    z: Math.cos(plane.heading) * cp,
  };
  let right = { x: Math.cos(plane.heading), y: 0, z: -Math.sin(plane.heading) };
  let upv = {
    x: fwd.y * right.z - fwd.z * right.y,
    y: fwd.z * right.x - fwd.x * right.z,
    z: fwd.x * right.y - fwd.y * right.x,
  };
  // Roll the camera a little less than the plane, for comfort.
  const roll = plane.roll * (cockpit ? 0.92 : 0.55);
  const cr = Math.cos(roll);
  const sr = Math.sin(roll);
  const r2 = {
    x: right.x * cr + upv.x * sr,
    y: right.y * cr + upv.y * sr,
    z: right.z * cr + upv.z * sr,
  };
  const u2 = {
    x: upv.x * cr - right.x * sr,
    y: upv.y * cr - right.y * sr,
    z: upv.z * cr - right.z * sr,
  };
  right = r2;
  upv = u2;
  return { cam, fwd, right, up: upv };
}

function projector(basis, w, h) {
  const { cam, fwd, right, up } = basis;
  return (x, y, z) => {
    const dx = x - cam.x;
    const dy = y - cam.y;
    const dz = z - cam.z;
    const cz = dx * fwd.x + dy * fwd.y + dz * fwd.z;
    if (cz < 3) return null;
    const cx = dx * right.x + dy * right.y + dz * right.z;
    const cy = dx * up.x + dy * up.y + dz * up.z;
    return {
      x: w / 2 + (cx / cz) * FOCAL,
      y: h / 2 - (cy / cz) * FOCAL,
      z: cz,
      scale: FOCAL / cz,
    };
  };
}

function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function drawSky(ctx, w, h, basis, plane, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0, PAL.skyTop);
  sky.addColorStop(0.42, PAL.skyMid);
  sky.addColorStop(0.78, PAL.skyLow);
  sky.addColorStop(1, PAL.skyGlow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // Stars fading in up top.
  ctx.fillStyle = 'rgba(255,246,220,0.8)';
  for (let i = 0; i < 70; i++) {
    const sx = ((i * 173.3) % w + w) % w;
    const sy = ((i * 97.7) % (h * 0.34));
    ctx.globalAlpha = 0.25 + 0.55 * ((i * 37) % 10) / 10;
    ctx.fillRect(sx, sy, 1.8, 1.8);
  }
  ctx.globalAlpha = 1;
  // The sun, projected from its fixed direction.
  const project = projector(basis, w, h);
  const sunDir = {
    x: Math.sin(SUN.azimuth) * Math.cos(SUN.elevation),
    y: Math.sin(SUN.elevation),
    z: Math.cos(SUN.azimuth) * Math.cos(SUN.elevation),
  };
  const sp = project(
    basis.cam.x + sunDir.x * 4000,
    basis.cam.y + sunDir.y * 4000,
    basis.cam.z + sunDir.z * 4000,
  );
  if (sp) {
    const glow = ctx.createRadialGradient(sp.x, sp.y, 8, sp.x, sp.y, 340);
    glow.addColorStop(0, 'rgba(255,243,196,0.95)');
    glow.addColorStop(0.18, 'rgba(255,196,107,0.55)');
    glow.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sp.x - 340, sp.y - 340, 680, 680);
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, 34, 0, Math.PI * 2);
    ctx.fillStyle = PAL.sun;
    ctx.fill();
  }
  void plane;
  void t;
}

function drawSea(ctx, w, h, basis, t) {
  // Sea fills from the horizon down; the terrain paints over it.
  const horizonY = h / 2 + Math.sin(basis.fwd.y) * FOCAL * 0.9;
  const sea = ctx.createLinearGradient(0, Math.max(0, horizonY - 60), 0, h);
  sea.addColorStop(0, '#7a4a6e');
  sea.addColorStop(0.25, PAL.seaMid);
  sea.addColorStop(1, PAL.seaDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, Math.max(0, horizonY - 60), w, h);
  // Sun glitter: deterministic sparkle points on the water.
  const project = projector(basis, w, h);
  ctx.lineWidth = 2;
  for (let i = 0; i < 260; i++) {
    const gx = -2200 + ((i * 613.7) % 4400);
    const gz = -1400 + ((i * 389.3) % 4200);
    if (terrainHeight(gx, gz) > 1) continue;
    const p = project(gx, 0.4, gz);
    if (!p || p.x < -40 || p.x > w + 40 || p.y < horizonY - 30 || p.y > h) continue;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + i * 1.7));
    const len = Math.min(26, 2.2 * p.scale);
    ctx.strokeStyle = `rgba(255,179,92,${0.5 * twinkle})`;
    ctx.beginPath();
    ctx.moveTo(p.x - len / 2, p.y);
    ctx.lineTo(p.x + len / 2, p.y);
    ctx.stroke();
  }
}

const GRID = { x0: -1700, x1: 1700, z0: -1100, z1: 2400, step: 92 };

function terrainColor(x, z, y, slope) {
  const checker = ((Math.floor(x / GRID.step) + Math.floor(z / GRID.step)) % 2 + 2) % 2;
  let base;
  if (y < 3) base = PAL.sand;
  else if (y < 38) base = checker ? PAL.grass : '#6cab5e';
  else if (y < 88) base = checker ? PAL.forest : '#35754c';
  else if (y < 150) base = checker ? PAL.grassDry : '#8f9550';
  else if (y < 232) base = checker ? PAL.rock : PAL.rockHigh;
  else base = PAL.snow;
  if (slope > 0.95 && y >= 3 && y < 165) base = checker ? '#7d5f52' : '#97755f';
  // Warm the west-facing light, cool the shade.
  return base;
}

function drawTerrain(ctx, w, h, basis) {
  const project = projector(basis, w, h);
  const quads = [];
  const { x0, x1, z0, z1, step } = GRID;
  for (let x = x0; x < x1; x += step) {
    for (let z = z0; z < z1; z += step) {
      const cx = x + step / 2;
      const cz = z + step / 2;
      const cy = terrainHeight(cx, cz);
      if (cy < -4) continue;
      const centre = project(cx, cy, cz);
      if (!centre || centre.x < -260 || centre.x > w + 260 || centre.y < -260 || centre.y > h + 260) continue;
      const corners = [
        [x, z], [x + step, z], [x + step, z + step], [x, z + step],
      ].map(([px, pz]) => {
        const py = Math.max(terrainHeight(px, pz), -1.5);
        return project(px, py, pz);
      });
      if (corners.some((c) => !c)) continue;
      const slope = Math.abs(terrainHeight(cx + step / 2, cz) - terrainHeight(cx - step / 2, cz)) / step;
      quads.push({ corners, depth: centre.z, color: terrainColor(cx, cz, cy, slope), cy });
    }
  }
  quads.sort((a, b) => b.depth - a.depth);
  for (const q of quads) {
    // Distance haze toward the ember horizon.
    const haze = Math.min(0.62, Math.max(0, (q.depth - 700) / 2600));
    ctx.beginPath();
    ctx.moveTo(q.corners[0].x, q.corners[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(q.corners[i].x, q.corners[i].y);
    ctx.closePath();
    ctx.fillStyle = haze > 0.02 ? mix(q.color.startsWith('#') ? q.color : '#5d9c59', '#c97a5e', haze) : q.color;
    ctx.fill();
  }
}

function drawRunway(ctx, w, h, basis, t) {
  const project = projector(basis, w, h);
  const { x, z, length, width } = RUNWAY;
  const y = terrainHeight(x, z) + 0.6;
  const corners = [
    [x - width / 2, z - length / 2], [x + width / 2, z - length / 2],
    [x + width / 2, z + length / 2], [x - width / 2, z + length / 2],
  ].map(([px, pz]) => project(px, y, pz));
  if (corners.some((c) => !c)) return;
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  corners.slice(1).forEach((c) => ctx.lineTo(c.x, c.y));
  ctx.closePath();
  ctx.fillStyle = '#3a4152';
  ctx.fill();
  // Centreline dashes and lit edges.
  for (let i = 0; i < 9; i++) {
    const dz = z - length / 2 + 24 + i * (length - 48) / 8;
    const a = project(x, y + 0.4, dz - 9);
    const b = project(x, y + 0.4, dz + 9);
    if (!a || !b) continue;
    ctx.strokeStyle = '#fdf6e9';
    ctx.lineWidth = Math.max(1.4, 0.9 * a.scale);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (let i = 0; i <= 10; i++) {
    const dz = z - length / 2 + (i * length) / 10;
    for (const side of [-1, 1]) {
      const p = project(x + side * (width / 2 + 2), y + 1.2, dz);
      if (!p) continue;
      const pulse = 0.6 + 0.4 * Math.sin(t * 4 - i * 0.8);
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.6, 0.55 * p.scale), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,210,63,${pulse})`;
      ctx.fill();
    }
  }
  void w;
  void h;
}

function billboard(ctx, project, x, y, z, draw) {
  const p = project(x, y, z);
  if (!p || p.x < -220 || p.x > 1500 || p.y < -260 || p.y > 1060) return;
  draw(p);
}

function drawProps(ctx, w, h, basis, world, game, t) {
  const project = projector(basis, w, h);
  const items = [];
  const push = (x, y, z, draw) => {
    const p = project(x, y, z);
    if (p && p.x > -240 && p.x < w + 240 && p.y > -300 && p.y < h + 240) {
      items.push({ depth: p.z, draw: () => draw(p) });
    }
  };

  for (const tree of world.trees) {
    push(tree.x, tree.y, tree.z, (p) => {
      const s = tree.s * p.scale;
      if (s < 0.7) return;
      ctx.fillStyle = tree.hue > 0.5 ? '#24513a' : '#2e6b46';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 15 * s);
      ctx.lineTo(p.x - 6.5 * s, p.y);
      ctx.lineTo(p.x + 6.5 * s, p.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,170,92,0.35)';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 15 * s);
      ctx.lineTo(p.x - 6.5 * s, p.y);
      ctx.lineTo(p.x - 1.5 * s, p.y);
      ctx.closePath();
      ctx.fill();
    });
  }
  for (const house of world.houses) {
    push(house.x, house.y, house.z, (p) => {
      const s = p.scale;
      const hw = house.w * s * 0.62;
      const hh = house.h * s * 0.62;
      if (hw < 1.4) return;
      ctx.fillStyle = '#f3ead8';
      ctx.fillRect(p.x - hw / 2, p.y - hh, hw, hh);
      ctx.fillStyle = house.roof;
      ctx.beginPath();
      ctx.moveTo(p.x - hw * 0.62, p.y - hh);
      ctx.lineTo(p.x, p.y - hh - hw * 0.42);
      ctx.lineTo(p.x + hw * 0.62, p.y - hh);
      ctx.closePath();
      ctx.fill();
      if (house.lit && hw > 5) {
        ctx.fillStyle = '#ffd23f';
        ctx.fillRect(p.x - hw * 0.26, p.y - hh * 0.62, hw * 0.18, hh * 0.24);
        ctx.fillRect(p.x + hw * 0.1, p.y - hh * 0.62, hw * 0.18, hh * 0.24);
      }
    });
  }
  for (const tb of world.turbines) {
    push(tb.x, tb.y, tb.z, (p) => {
      const s = p.scale;
      const top = p.y - 52 * s;
      ctx.strokeStyle = '#e8edf4';
      ctx.lineWidth = Math.max(1.2, 1.5 * s);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x, top);
      ctx.stroke();
      const a = t * 1.6 + tb.phase;
      ctx.lineWidth = Math.max(1, 1.1 * s);
      for (let i = 0; i < 3; i++) {
        const ba = a + (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(p.x, top);
        ctx.lineTo(p.x + Math.cos(ba) * 30 * s, top + Math.sin(ba) * 30 * s);
        ctx.stroke();
      }
    });
  }
  for (const boat of world.boats) {
    push(boat.x, 0, boat.z, (p) => {
      const s = p.scale;
      const bob = Math.sin(t * 1.4 + boat.bob) * 0.7 * s;
      const bw = 26 * s;
      if (bw < 2) return;
      ctx.fillStyle = boat.hue;
      ctx.beginPath();
      ctx.moveTo(p.x - bw / 2, p.y + bob);
      ctx.lineTo(p.x + bw / 2, p.y + bob);
      ctx.lineTo(p.x + bw * 0.32, p.y + 6 * s + bob);
      ctx.lineTo(p.x - bw * 0.32, p.y + 6 * s + bob);
      ctx.closePath();
      ctx.fill();
      if (boat.sail) {
        ctx.strokeStyle = '#5a4632';
        ctx.lineWidth = Math.max(1, 0.8 * s);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y + bob);
        ctx.lineTo(p.x, p.y - 30 * s + bob);
        ctx.stroke();
        ctx.fillStyle = 'rgba(253,246,233,0.95)';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 30 * s + bob);
        ctx.lineTo(p.x, p.y - 2 * s + bob);
        ctx.lineTo(p.x + 15 * s, p.y - 2 * s + bob);
        ctx.closePath();
        ctx.fill();
      }
    });
  }
  for (const bal of world.balloons) {
    push(bal.x, bal.y + Math.sin(t * 0.3 + bal.x) * 6, bal.z, (p) => {
      const s = p.scale;
      const r = 21 * s;
      if (r < 2) return;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, Math.abs(r * Math.cos(i * 0.62)) + 1, r * 1.12, 0, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? bal.c1 : bal.c2;
        ctx.globalAlpha = 0.92;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#5a4632';
      ctx.lineWidth = Math.max(1, 0.5 * s);
      ctx.beginPath();
      ctx.moveTo(p.x - r * 0.4, p.y + r * 0.95);
      ctx.lineTo(p.x - r * 0.22, p.y + r * 1.45);
      ctx.moveTo(p.x + r * 0.4, p.y + r * 0.95);
      ctx.lineTo(p.x + r * 0.22, p.y + r * 1.45);
      ctx.stroke();
      ctx.fillStyle = '#8a5a3c';
      ctx.fillRect(p.x - r * 0.26, p.y + r * 1.45, r * 0.52, r * 0.4);
    });
  }
  // The lighthouse and its sweeping beam.
  const lh = world.lighthouse;
  push(lh.x, lh.y, lh.z, (p) => {
    const s = p.scale;
    const hh = 58 * s;
    const hw = 9 * s;
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#e2543e' : '#fdf6e9';
      const y0 = p.y - (hh * i) / 5;
      const w0 = hw * (1 - i * 0.09);
      ctx.fillRect(p.x - w0 / 2, y0 - hh / 5, w0, hh / 5 + 1);
    }
    ctx.fillStyle = '#2b3550';
    ctx.fillRect(p.x - hw * 0.42, p.y - hh - 7 * s, hw * 0.84, 7 * s);
    const lampY = p.y - hh - 3.5 * s;
    const beamA = t * 0.55;
    const beamLen = 260 * s;
    const grad = ctx.createLinearGradient(p.x, lampY, p.x + Math.cos(beamA) * beamLen, lampY + Math.sin(beamA) * beamLen * 0.24);
    grad.addColorStop(0, 'rgba(255,240,190,0.5)');
    grad.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(p.x, lampY);
    ctx.lineTo(p.x + Math.cos(beamA) * beamLen, lampY + Math.sin(beamA) * beamLen * 0.24 - 13 * s);
    ctx.lineTo(p.x + Math.cos(beamA) * beamLen, lampY + Math.sin(beamA) * beamLen * 0.24 + 13 * s);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, lampY, Math.max(2, 3.2 * s), 0, Math.PI * 2);
    ctx.fillStyle = '#fff3c4';
    ctx.fill();
  });
  // Clouds drift above everything but the HUD.
  for (const cloud of world.clouds) {
    push(cloud.x, cloud.y, cloud.z, (p) => {
      const s = cloud.s * p.scale * 0.16;
      if (s < 3) return;
      const warm = cloud.warm;
      ctx.fillStyle = warm > 0.55 ? 'rgba(255,183,140,0.82)' : 'rgba(240,220,235,0.78)';
      for (const [ox, oy, r] of [[0, 0, 1], [-0.85, 0.16, 0.68], [0.85, 0.14, 0.72], [-0.4, -0.3, 0.62], [0.42, -0.28, 0.66]]) {
        ctx.beginPath();
        ctx.ellipse(p.x + ox * s * 1.7, p.y + oy * s, r * s * 1.7, r * s * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(122,59,105,0.35)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + s * 0.34, s * 1.75, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  // Birds: little double arcs wheeling over the bay.
  ctx.strokeStyle = 'rgba(30,26,48,0.85)';
  for (const bird of world.birds) {
    const bx = bird.x + Math.sin(t * 0.22 + bird.phase) * 60;
    const bz = bird.z + Math.cos(t * 0.19 + bird.phase) * 60;
    push(bx, bird.y + Math.sin(t * 1.3 + bird.phase) * 4, bz, (p) => {
      const s = Math.max(1.4, 2.6 * p.scale);
      const flap = Math.sin(t * 9 + bird.phase * 3) * 0.5;
      ctx.lineWidth = Math.max(1, 0.5 * p.scale);
      ctx.beginPath();
      ctx.moveTo(p.x - s * 2, p.y - flap * s);
      ctx.quadraticCurveTo(p.x - s * 0.7, p.y + s * 0.5, p.x, p.y);
      ctx.quadraticCurveTo(p.x + s * 0.7, p.y + s * 0.5, p.x + s * 2, p.y - flap * s);
      ctx.stroke();
    });
  }
  items.sort((a, b) => b.depth - a.depth);
  for (const item of items) item.draw();
  void game;
  void billboard;
}

function drawObjectives(ctx, w, h, basis, game, t) {
  const project = projector(basis, w, h);
  const { mission, objective } = game;
  mission.targets.forEach((target, i) => {
    if (i < objective) return;
    const [x, y, z] = target;
    const p = project(x, Math.max(y, 4), z);
    if (!p) return;
    const active = i === objective;
    if (mission.kind === 'drop') {
      // A pulsing rescue marker over the boat.
      const r = Math.max(7, 15 * p.scale) * (1 + 0.14 * Math.sin(t * 4));
      ctx.strokeStyle = active ? PAL.ring : 'rgba(255,210,63,0.4)';
      ctx.lineWidth = active ? 3.4 : 2;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r * 1.7, r * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y - r * 2.1, Math.max(3, r * 0.32), 0, Math.PI * 2);
      ctx.fillStyle = active ? '#ff5d5d' : 'rgba(255,93,93,0.45)';
      ctx.fill();
      ctx.fillStyle = '#fdf6e9';
      ctx.font = `700 ${Math.max(11, r * 0.5)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('!', p.x, p.y - r * 2.1 + r * 0.18);
      return;
    }
    // Rings and photo gates: a glowing hoop facing the course.
    const r = Math.max(6, (mission.kind === 'photo' ? 30 : 24) * p.scale);
    if (r > 420) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.shadowColor = active ? 'rgba(255,210,63,0.9)' : 'rgba(255,150,80,0.5)';
    ctx.shadowBlur = active ? 22 : 8;
    ctx.strokeStyle = active ? PAL.ring : 'rgba(255,170,92,0.65)';
    ctx.lineWidth = Math.max(2.2, r * 0.085);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(253,246,233,0.85)';
    ctx.lineWidth = Math.max(1.2, r * 0.03);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.stroke();
    if (active) {
      // Rotating chevrons point the way through.
      for (let k = 0; k < 4; k++) {
        const a = t * 1.8 + (k * Math.PI) / 2;
        const cx = Math.cos(a) * r;
        const cy = Math.sin(a) * r;
        ctx.fillStyle = '#ff5d5d';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a + 2.5) * r * 0.16, cy + Math.sin(a + 2.5) * r * 0.16);
        ctx.lineTo(cx + Math.cos(a - 2.5) * r * 0.16, cy + Math.sin(a - 2.5) * r * 0.16);
        ctx.closePath();
        ctx.fill();
      }
      if (mission.kind === 'photo') {
        ctx.font = `${Math.max(15, r * 0.55)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('📸', 0, r * 0.2);
      }
    }
    ctx.restore();
  });
  // Falling life rings with their streamers.
  for (const d of game.drops) {
    const p = project(d.x, d.y, d.z);
    if (!p) continue;
    const r = Math.max(3, 3.4 * p.scale);
    ctx.strokeStyle = '#ff7a3c';
    ctx.lineWidth = Math.max(2, r * 0.55);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fdf6e9';
    ctx.lineWidth = Math.max(1.4, r * 0.3);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + 0.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, a, a + 0.7);
      ctx.stroke();
    }
    if (!d.landed) {
      ctx.strokeStyle = 'rgba(255,93,93,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - r);
      ctx.quadraticCurveTo(p.x + r * 1.6, p.y - r * 2.6, p.x + r * 0.6, p.y - r * 4.2);
      ctx.stroke();
    }
  }
  void w;
  void h;
}

function drawParticles(ctx, w, h, basis, game) {
  const project = projector(basis, w, h);
  for (const pt of game.particles) {
    const p = project(pt.x, pt.y, pt.z);
    if (!p || p.z < 20) continue;
    const fade = 1 - pt.age / pt.life;
    ctx.globalAlpha = Math.max(0, fade);
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1, pt.size * p.scale * 0.13), 0, Math.PI * 2);
    ctx.fillStyle = pt.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  void w;
  void h;
}

export function render(ctx, w, h, world, game, t) {
  const cockpit = game.camera === 'cockpit' && game.screen !== 'title';
  const basis = cameraBasis(game.plane, cockpit);
  if (game.shake > 0) {
    ctx.save();
    ctx.translate((Math.random() - 0.5) * game.shake * 22, (Math.random() - 0.5) * game.shake * 16);
    game.shake = Math.max(0, game.shake - 0.016);
  }
  drawSky(ctx, w, h, basis, game.plane, t);
  drawSea(ctx, w, h, basis, t);
  drawTerrain(ctx, w, h, basis);
  drawRunway(ctx, w, h, basis, t);
  drawProps(ctx, w, h, basis, world, game, t);
  drawObjectives(ctx, w, h, basis, game, t);
  drawParticles(ctx, w, h, basis, game);
  if (cockpit) drawCockpit(ctx, w, h, game.plane, t);
  else if (game.screen !== 'title') drawPlane(ctx, w, h, game.plane, t);
  if (game.shake > 0) ctx.restore();
}
