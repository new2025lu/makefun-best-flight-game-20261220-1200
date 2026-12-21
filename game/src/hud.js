// HUD and screens: mission card, compass tape, minimap, flight data,
// throttle/fuel/hull bars, target marker, banner, and the title,
// pause and results overlays.

import { MISSIONS, PAL, RUNWAY } from './config.js';
import { targetOf, wrapAngle } from './flight.js';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PAL.panel;
  ctx.fill();
  ctx.strokeStyle = PAL.panelEdge;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const headingDeg = (plane) => ((plane.heading * 180) / Math.PI + 360) % 360;
const compassPoint = (deg) => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8];

function drawMissionCard(ctx, game) {
  panel(ctx, 16, 16, 322, 92);
  ctx.textAlign = 'left';
  ctx.fillStyle = PAL.text;
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(game.mission.name, 32, 48);
  const target = targetOf(game);
  ctx.fillStyle = PAL.teal;
  ctx.font = '700 16px system-ui, sans-serif';
  const done = Math.min(game.objective, game.mission.targets.length);
  ctx.fillText(`▸ ${target.name}  (${done}/${game.mission.targets.length})`, 32, 74);
  ctx.fillStyle = PAL.dim;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText(`Score ${game.score}   Time ${fmtTime(game.time)}   Par ${fmtTime(game.mission.par)}`, 32, 97);
}

function drawCompass(ctx, w, game) {
  const cx = w / 2;
  panel(ctx, cx - 230, 16, 460, 40, 12);
  const deg = headingDeg(game.plane);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx - 230, 16, 460, 40, 12);
  ctx.clip();
  ctx.textAlign = 'center';
  for (let d = -45; d <= 45; d += 15) {
    const mark = Math.round((deg + d) / 15) * 15;
    const off = wrapAngle(((mark - deg) * Math.PI) / 180) * 180 / Math.PI;
    const x = cx + off * 6.4;
    const norm = ((mark % 360) + 360) % 360;
    const label = norm % 45 === 0 ? compassPoint(norm) : String(norm);
    ctx.fillStyle = norm % 45 === 0 ? PAL.accent : PAL.dim;
    ctx.font = norm % 45 === 0 ? '800 17px system-ui, sans-serif' : '600 14px system-ui, sans-serif';
    ctx.fillText(label, x, 42);
  }
  ctx.restore();
  ctx.fillStyle = PAL.ring;
  ctx.beginPath();
  ctx.moveTo(cx - 8, 58);
  ctx.lineTo(cx + 8, 58);
  ctx.lineTo(cx, 70);
  ctx.closePath();
  ctx.fill();
}

function drawMinimap(ctx, w, game) {
  const x = w - 166;
  const y = 16;
  const size = 150;
  panel(ctx, x, y, size, size, 14);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 14);
  ctx.clip();
  ctx.fillStyle = '#173a5e';
  ctx.fillRect(x, y, size, size);
  // Stylised island blob.
  ctx.fillStyle = '#3d7a52';
  ctx.beginPath();
  ctx.ellipse(x + size * 0.5, y + size * 0.46, size * 0.34, size * 0.4, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6a5c';
  ctx.beginPath();
  ctx.ellipse(x + size * 0.52, y + size * 0.3, size * 0.16, size * 0.18, 0.3, 0, Math.PI * 2);
  ctx.fill();
  const toMap = (wx, wz) => [
    x + size / 2 + (wx / 3400) * size,
    y + size / 2 - ((wz - 650) / 3400) * size,
  ];
  // Runway tick.
  const [rx, ry] = toMap(RUNWAY.x, RUNWAY.z);
  ctx.strokeStyle = '#fdf6e9';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(rx, ry + 8);
  ctx.lineTo(rx, ry - 8);
  ctx.stroke();
  game.mission.targets.forEach((target, i) => {
    if (i < game.objective) return;
    const [mx, my] = toMap(target[0], target[2]);
    ctx.beginPath();
    ctx.arc(mx, my, i === game.objective ? 5 : 3.4, 0, Math.PI * 2);
    ctx.fillStyle = i === game.objective ? PAL.ring : 'rgba(255,179,92,0.75)';
    ctx.fill();
  });
  const [px, py] = toMap(game.plane.x, game.plane.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(game.plane.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6, 7);
  ctx.lineTo(0, 3);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = PAL.dim;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('N ↑', x + 9, y + 17);
}

function drawFlightData(ctx, h, game) {
  const p = game.plane;
  panel(ctx, 16, h - 128, 212, 112);
  const deg = Math.round(headingDeg(p));
  const rows = [
    ['ALT', `${Math.max(0, Math.round(p.y))} m`],
    ['SPD', `${Math.round(p.speed * 3.6)} km/h`],
    ['HDG', `${String(deg).padStart(3, '0')}° ${compassPoint(deg)}`],
    ['V/S', `${p.vy >= 0 ? '+' : ''}${p.vy.toFixed(1)} m/s`],
  ];
  rows.forEach(([label, value], i) => {
    const y = h - 96 + i * 26;
    ctx.textAlign = 'left';
    ctx.fillStyle = PAL.dim;
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(label, 32, y);
    ctx.fillStyle = PAL.text;
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText(value, 86, y);
  });
}

function bar(ctx, x, y, w, label, frac, color) {
  ctx.textAlign = 'left';
  ctx.fillStyle = PAL.dim;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(label, x, y + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(x + 52, y - 7, w, 13, 6);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x + 52, y - 7, Math.max(6, w * Math.max(0, Math.min(1, frac))), 13, 6);
  ctx.fill();
}

function drawBars(ctx, w, h, game) {
  const p = game.plane;
  panel(ctx, w - 292, h - 128, 276, 112);
  bar(ctx, w - 272, h - 94, 180, 'THR', p.throttle, PAL.accent);
  bar(ctx, w - 272, h - 64, 180, 'FUEL', p.fuel / 100, p.fuel < 25 ? PAL.danger : PAL.teal);
  bar(ctx, w - 272, h - 34, 180, 'HULL', p.hull / 100, p.hull < 40 ? PAL.danger : PAL.good);
  if (game.mission.kind === 'drop') {
    ctx.fillStyle = PAL.ring;
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`🛟 × ${p.cargo}`, w - 32, h - 104);
  }
}

function drawTargetMarker(ctx, w, h, game) {
  const p = game.plane;
  const target = targetOf(game);
  const dx = target.x - p.x;
  const dz = target.z - p.z;
  const dist = Math.hypot(dx, dz, target.y - p.y);
  const bearing = Math.atan2(dx, dz);
  const rel = wrapAngle(bearing - p.heading);
  const elev = Math.atan2(target.y - p.y, Math.hypot(dx, dz));
  const x = w / 2 + Math.tan(Math.max(-1.1, Math.min(1.1, rel))) * 620;
  const y = h / 2 - Math.tan(Math.max(-0.7, Math.min(0.7, elev - p.pitch))) * 620;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = PAL.ring;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(-11, -11, 22, 22);
  ctx.restore();
  ctx.fillStyle = PAL.text;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 5;
  ctx.fillText(`${Math.round(dist)} m`, x, y - 24);
  ctx.shadowBlur = 0;
  if (Math.abs(rel) > 0.5) {
    ctx.fillStyle = PAL.ring;
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText(rel > 0 ? '›' : '‹', w / 2 + (rel > 0 ? 150 : -150), h / 2);
  }
}

export function drawHud(ctx, w, h, game) {
  drawMissionCard(ctx, game);
  drawCompass(ctx, w, game);
  drawMinimap(ctx, w, game);
  drawFlightData(ctx, h, game);
  drawBars(ctx, w, h, game);
  if (game.screen === 'play') drawTargetMarker(ctx, w, h, game);
  if (game.banner && game.time < game.bannerUntil) {
    ctx.font = '800 25px system-ui, sans-serif';
    const tw = ctx.measureText(game.banner).width;
    panel(ctx, w / 2 - tw / 2 - 24, 118, tw + 48, 48, 14);
    ctx.fillStyle = PAL.text;
    ctx.textAlign = 'center';
    ctx.fillText(game.banner, w / 2, 150);
  }
  if (game.plane.stalled && game.screen === 'play') {
    ctx.fillStyle = PAL.danger;
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ STALL — nose down, add power', w / 2, h - 170);
  }
  ctx.fillStyle = 'rgba(253,246,233,0.72)';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    'A/D or arrows bank · W/S climb & dive · SHIFT/CTRL throttle · SPACE drop · C camera · P pause · M mute',
    w / 2, h - 10,
  );
}

export function drawTitle(ctx, w, h, game) {
  ctx.fillStyle = 'rgba(16,12,34,0.42)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#fff3c4';
  ctx.font = '900 74px system-ui, sans-serif';
  ctx.fillText('EMBER COAST RESCUE', w / 2, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PAL.text;
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillText('Fly the rescue seaplane at golden hour — rings, life-ring drops and last-light patrols.', w / 2, 206);
  MISSIONS.forEach((mission, i) => {
    const x = w / 2 - 486 + i * 332;
    const y = 452;
    panel(ctx, x, y, 308, 176, 18);
    ctx.fillStyle = PAL.accent;
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(i + 1), x + 24, y + 46);
    ctx.fillStyle = PAL.text;
    ctx.font = '800 25px system-ui, sans-serif';
    ctx.fillText(mission.name, x + 58, y + 46);
    ctx.fillStyle = PAL.dim;
    ctx.font = '600 16px system-ui, sans-serif';
    const words = mission.brief.split(' ');
    let line = '';
    let ly = y + 82;
    for (const word of words) {
      if (ctx.measureText(`${line} ${word}`).width > 258 && line) {
        ctx.fillText(line, x + 24, ly);
        ly += 23;
        line = word;
      } else line = line ? `${line} ${word}` : word;
    }
    if (line) ctx.fillText(line, x + 24, ly);
    ctx.fillStyle = PAL.teal;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(`Par ${fmtTime(mission.par)} · ${mission.targets.length} objectives + landing`, x + 24, y + 150);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3c4';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText('Press 1, 2 or 3 to fly  ·  ENTER starts Ember Rings', w / 2, 700);
  ctx.fillStyle = PAL.dim;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('Arrows / WASD steer · SHIFT & CTRL throttle · SPACE drops a life ring · C camera · drag mouse to steer, wheel for throttle', w / 2, 732);
  void game;
}

export function drawPaused(ctx, w, h) {
  ctx.fillStyle = 'rgba(13,16,34,0.55)';
  ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 230, h / 2 - 120, 460, 240, 20);
  ctx.textAlign = 'center';
  ctx.fillStyle = PAL.text;
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', w / 2, h / 2 - 44);
  ctx.fillStyle = PAL.dim;
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('P or ESC to resume · R to restart the sortie', w / 2, h / 2 + 6);
  ctx.fillText('1 / 2 / 3 switch sortie · T back to title', w / 2, h / 2 + 40);
}

export function drawDone(ctx, w, h, game) {
  const r = game.result;
  if (!r) return;
  ctx.fillStyle = 'rgba(13,16,34,0.5)';
  ctx.fillRect(0, 0, w, h);
  panel(ctx, w / 2 - 280, h / 2 - 196, 560, 392, 22);
  ctx.textAlign = 'center';
  ctx.fillStyle = r.landed ? PAL.good : PAL.danger;
  ctx.font = '900 46px system-ui, sans-serif';
  ctx.fillText(r.landed ? '🌅 SORTIE COMPLETE' : 'SORTIE OVER', w / 2, h / 2 - 118);
  ctx.fillStyle = PAL.text;
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText(r.note, w / 2, h / 2 - 80);
  const rows = [
    ['Objectives', `${r.objectives} / ${r.total}`],
    ['Time', `${fmtTime(r.time)}  (par ${fmtTime(r.par)})`],
    ['Time bonus', `+${r.timeBonus}`],
    ['Hull bonus', `+${r.hullBonus}`],
    ['SCORE', String(r.score)],
  ];
  rows.forEach(([label, value], i) => {
    const y = h / 2 - 28 + i * 40;
    const last = i === rows.length - 1;
    ctx.textAlign = 'left';
    ctx.fillStyle = last ? PAL.accent : PAL.dim;
    ctx.font = last ? '900 26px system-ui, sans-serif' : '600 18px system-ui, sans-serif';
    ctx.fillText(label, w / 2 - 210, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = last ? PAL.accent : PAL.text;
    ctx.fillText(value, w / 2 + 210, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3c4';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText('ENTER fly again · 1 / 2 / 3 other sortie · T title', w / 2, h / 2 + 164);
}
