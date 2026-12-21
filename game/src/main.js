// Boot and the main loop: fixed-step flight physics, input actions
// for screens and camera, sound that follows the plane, and the
// ?shot= staging used for the entry screenshots.

import { VIEW_W, VIEW_H } from './config.js';
import { buildWorld } from './world.js';
import { createGame, startSortie, step } from './flight.js';
import { render } from './render.js';
import { drawHud, drawTitle, drawPaused, drawDone } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const world = buildWorld();
const game = createGame(0);
const input = createInput(canvas);
const audio = createAudio();

function fit() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  canvas.style.margin = `${Math.floor((window.innerHeight - VIEW_H * scale) / 2)}px auto`;
}
window.addEventListener('resize', fit);
fit();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(game, shot);
  // Paint twice so gradients and shadows settle, then flag readiness.
  render(ctx, VIEW_W, VIEW_H, world, game, 42.5);
  drawHud(ctx, VIEW_W, VIEW_H, game);
  render(ctx, VIEW_W, VIEW_H, world, game, 42.6);
  drawHud(ctx, VIEW_W, VIEW_H, game);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let accumulator = 0;
  let lastObjective = 0;
  let lastHull = 100;
  let wasDone = false;

  function handleActions() {
    for (const action of input.takeActions()) {
      audio.unlock();
      if (action === 'Digit1' || action === 'Digit2' || action === 'Digit3') {
        startSortie(game, Number(action.slice(-1)) - 1);
        lastObjective = 0;
      } else if (action === 'Enter') {
        if (game.screen === 'title') startSortie(game, game.missionIndex);
        else if (game.screen === 'done') startSortie(game, game.missionIndex);
        lastObjective = 0;
      } else if (action === 'KeyC' && game.screen === 'play') {
        game.camera = game.camera === 'chase' ? 'cockpit' : 'chase';
      } else if ((action === 'KeyP' || action === 'Escape') &&
        (game.screen === 'play' || game.screen === 'paused')) {
        game.screen = game.screen === 'play' ? 'paused' : 'play';
      } else if (action === 'KeyR' && game.screen !== 'title') {
        startSortie(game, game.missionIndex);
        lastObjective = 0;
      } else if (action === 'KeyT') {
        Object.assign(game, createGame(game.missionIndex));
        lastObjective = 0;
      } else if (action === 'KeyM') {
        audio.toggleMute();
      } else if (action === 'Space' && game.screen === 'play') {
        pendingDrop = true;
      }
    }
  }

  let pendingDrop = false;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    handleActions();
    if (game.screen === 'play') {
      accumulator += dt;
      const stick = input.read();
      while (accumulator >= 1 / 60) {
        step(game, { ...stick, drop: pendingDrop }, 1 / 60);
        pendingDrop = false;
        accumulator -= 1 / 60;
      }
      if (game.objective > lastObjective) {
        if (game.mission.kind === 'photo') audio.shutter();
        else if (game.mission.kind === 'drop') audio.splash();
        else audio.chime();
        lastObjective = game.objective;
      }
      if (game.plane.hull < lastHull) audio.thud();
      lastHull = game.plane.hull;
    }
    if (game.screen === 'done' && !wasDone) {
      if (game.result && game.result.landed) audio.fanfare();
      else audio.thud();
    }
    wasDone = game.screen === 'done';
    audio.update(game.plane, game.screen === 'play');

    const t = now / 1000;
    if (game.screen === 'title') {
      // Slow orbit over the harbour behind the title.
      const orbit = t * 0.04;
      game.plane.x = Math.sin(orbit) * 880;
      game.plane.z = 650 + Math.cos(orbit) * 880;
      game.plane.y = 315 + Math.sin(t * 0.3) * 14;
      game.plane.heading = Math.atan2(Math.cos(orbit), -Math.sin(orbit));
      game.plane.roll = 0.3;
      game.plane.pitch = 0.01;
      game.camera = 'chase';
      render(ctx, VIEW_W, VIEW_H, world, game, t);
      drawTitle(ctx, VIEW_W, VIEW_H, game);
    } else {
      render(ctx, VIEW_W, VIEW_H, world, game, t);
      drawHud(ctx, VIEW_W, VIEW_H, game);
      if (game.screen === 'paused') drawPaused(ctx, VIEW_W, VIEW_H);
      if (game.screen === 'done') drawDone(ctx, VIEW_W, VIEW_H, game);
    }
  }
  requestAnimationFrame(frame);
}
