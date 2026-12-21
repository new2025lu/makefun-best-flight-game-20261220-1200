// The rescue seaplane, drawn as layered vector shapes: a white hull
// with ember and teal rescue stripes, a high wing, twin propellers
// blurred to discs, wing floats and a lit tail beacon. Plus the
// cockpit: glareshield, four lit gauges and the yoke.

import { PAL } from './config.js';

function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

// Chase view: the plane centred a little below middle, banking with
// roll, nose rising and falling with pitch. `t` animates the props.
export function drawPlane(ctx, w, h, plane, t) {
  const cx = w / 2;
  const cy = h * 0.585 - plane.pitch * 90;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-plane.roll * 0.82);
  const s = 1.28;
  ctx.scale(s, s);

  // Wing shadow side first: the far half of the high wing.
  poly(ctx, [[-8, -34], [-196, -58], [-206, -34], [-30, -14]], '#d8dee8');
  poly(ctx, [[-196, -58], [-206, -34], [-168, -30], [-160, -50]], '#e2543e');
  // Tailplane and fin.
  poly(ctx, [[-64, 62], [64, 62], [46, 78], [-46, 78]], '#e8edf4');
  poly(ctx, [[-64, 62], [-30, 62], [-38, 78], [-46, 78]], '#e2543e');
  poly(ctx, [[64, 62], [30, 62], [38, 78], [46, 78]], '#e2543e');
  poly(ctx, [[-7, 66], [0, 8], [9, 66]], '#e2543e');
  poly(ctx, [[-4, 40], [0, 16], [5, 40]], '#fdf6e9');
  // Hull: a boat-shaped fuselage seen from behind and above.
  const hull = ctx.createLinearGradient(-34, 0, 34, 0);
  hull.addColorStop(0, '#c9d2de');
  hull.addColorStop(0.42, '#ffffff');
  hull.addColorStop(1, '#aeb9c8');
  poly(ctx, [[-30, -22], [30, -22], [24, 52], [8, 78], [-8, 78], [-24, 52]], hull);
  poly(ctx, [[-30, 6], [30, 6], [27, 24], [-27, 24]], '#e2543e');
  poly(ctx, [[-27, 24], [27, 24], [25, 34], [-25, 34]], '#1f8f96');
  // Cabin glass with a sunset glint.
  ellipse(ctx, 0, -26, 21, 17, '#173a5e');
  ellipse(ctx, -6, -31, 10, 7, 'rgba(255,196,107,0.85)');
  ellipse(ctx, 7, -24, 6, 5, 'rgba(140,210,255,0.8)');
  // Near wing half, over the hull.
  poly(ctx, [[8, -34], [196, -58], [206, -34], [30, -14]], '#f2f5f9');
  poly(ctx, [[196, -58], [206, -34], [168, -30], [160, -50]], '#e2543e');
  poly(ctx, [[-196, -58], [196, -58], [190, -48], [-190, -48]], 'rgba(255,180,92,0.35)');
  // Twin nacelles and blurred propellers.
  for (const side of [-1, 1]) {
    const nx = side * 92;
    ellipse(ctx, nx, -38, 17, 13, '#2b3550');
    ellipse(ctx, nx, -42, 12, 8, '#46536e');
    const blur = 0.16 + plane.throttle * 0.2;
    ellipse(ctx, nx, -44, 7, 44, `rgba(230,238,248,${blur})`);
    const a = t * (14 + plane.throttle * 46) * side;
    ctx.strokeStyle = `rgba(40,48,70,${0.35 + plane.throttle * 0.3})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(nx + Math.sin(a) * 5, -44 - Math.cos(a) * 42);
    ctx.lineTo(nx - Math.sin(a) * 5, -44 + Math.cos(a) * 42);
    ctx.stroke();
    ellipse(ctx, nx, -44, 5, 5, '#e2543e');
    // Wing float on its strut.
    ctx.strokeStyle = '#5a6a84';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(side * 128, -30);
    ctx.lineTo(side * 138, 16);
    ctx.stroke();
    poly(ctx, [[side * 122, 16], [side * 156, 16], [side * 148, 30], [side * 128, 30]], '#f2f5f9');
    poly(ctx, [[side * 122, 16], [side * 156, 16], [side * 152, 23], [side * 125, 23]], '#e2543e');
  }
  // Nav lights and the tail beacon.
  ellipse(ctx, -203, -40, 4.5, 4.5, '#ff5d5d');
  ellipse(ctx, 203, -40, 4.5, 4.5, '#7be495');
  const beacon = 0.5 + 0.5 * Math.sin(t * 6);
  ellipse(ctx, 0, 80, 4 + beacon * 3, 4 + beacon * 3, `rgba(255,240,200,${0.45 + beacon * 0.55})`);
  ctx.restore();
}

function gauge(ctx, x, y, r, label, value, min, max, unit) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#0d1526';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,107,0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i % 5 === 0 ? '#fdf6e9' : '#7d8aa8';
    ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7));
    ctx.lineTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2));
    ctx.stroke();
  }
  const frac = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const a = Math.PI * 0.75 + frac * Math.PI * 1.5;
  ctx.strokeStyle = PAL.accent;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * (r - 10), y + Math.sin(a) * (r - 10));
  ctx.stroke();
  ellipse(ctx, x, y, 4, 4, '#fdf6e9');
  ctx.fillStyle = '#fdf6e9';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(value)), x, y + r * 0.52);
  ctx.fillStyle = PAL.dim;
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillText(`${label} ${unit}`, x, y + r * 0.52 + 14);
}

// Cockpit view: windshield frame, nose with rescue stripes, lit panel.
export function drawCockpit(ctx, w, h, plane, t) {
  const horizonShift = plane.pitch * 120;
  ctx.save();
  // Nose below the windshield.
  const nose = ctx.createLinearGradient(0, h - 300, 0, h);
  nose.addColorStop(0, '#f2f5f9');
  nose.addColorStop(1, '#9fb0c4');
  poly(ctx, [[w * 0.36, h], [w * 0.46, h - 238 + horizonShift * 0.2],
    [w * 0.54, h - 238 + horizonShift * 0.2], [w * 0.64, h]], nose);
  poly(ctx, [[w * 0.435, h - 120], [w * 0.565, h - 120], [w * 0.585, h - 70], [w * 0.415, h - 70]], '#e2543e');
  // Windshield frame and centre post.
  ctx.strokeStyle = '#131c30';
  ctx.lineWidth = 26;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, 118);
  ctx.stroke();
  // Glareshield and panel.
  const panel = ctx.createLinearGradient(0, h - 190, 0, h);
  panel.addColorStop(0, '#1c2742');
  panel.addColorStop(1, '#0d1526');
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.roundRect(w * 0.14, h - 178, w * 0.72, 178, 26);
  ctx.fill();
  ctx.strokeStyle = PAL.panelEdge;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  const gy = h - 92;
  gauge(ctx, w * 0.30, gy, 54, 'ALT', plane.y, 0, 500, 'm');
  gauge(ctx, w * 0.425, gy, 54, 'SPD', plane.speed * 3.6, 0, 320, 'km/h');
  // Attitude ball.
  const ax = w * 0.55;
  ctx.save();
  ctx.beginPath();
  ctx.arc(ax, gy, 54, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(ax, gy);
  ctx.rotate(-plane.roll);
  ctx.fillStyle = '#3f7fbf';
  ctx.fillRect(-70, -70 + plane.pitch * 90, 140, 70);
  ctx.fillStyle = '#8a5a3c';
  ctx.fillRect(-70, plane.pitch * 90, 140, 70);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(-26, -2, 18, 4);
  ctx.fillRect(8, -2, 18, 4);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(ax, gy, 54, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,196,107,0.75)';
  ctx.lineWidth = 2;
  ctx.stroke();
  const hdg = ((plane.heading * 180) / Math.PI + 360) % 360;
  gauge(ctx, w * 0.675, gy, 54, 'HDG', hdg, 0, 360, '°');
  // Yoke.
  ctx.save();
  ctx.translate(w / 2, h - 26);
  ctx.rotate(-plane.roll * 0.7);
  ctx.strokeStyle = '#2b3550';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.arc(0, 26, 58, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.restore();
  // Panel lamps.
  const lamp = (x, color, on) => ellipse(ctx, x, h - 162, 5, 5, on ? color : '#33405c');
  lamp(w * 0.24, '#7be495', plane.throttle > 0.05);
  lamp(w * 0.27, '#ff5d5d', plane.stalled);
  lamp(w * 0.73, '#ffb35c', plane.fuel < 25);
  lamp(w * 0.76, '#3fd0c9', plane.cargo > 0);
  ctx.restore();
}
