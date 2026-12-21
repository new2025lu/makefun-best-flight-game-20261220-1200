// Keyboard and mouse input. Held keys steer; single presses are
// queued as actions for the main loop (start, camera, pause, drop…).
// Dragging the mouse steers too, and the wheel works the throttle.

export function createInput(canvas) {
  const held = new Set();
  const actions = [];
  const mouse = { down: false, dx: 0, dy: 0, wheel: 0 };

  const steerKeys = new Set([
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight',
    'ControlLeft', 'ControlRight',
  ]);

  window.addEventListener('keydown', (e) => {
    if (steerKeys.has(e.code) || e.code === 'Space') e.preventDefault();
    if (!e.repeat) {
      held.add(e.code);
      actions.push(e.code);
    }
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointerdown', (e) => {
    mouse.down = true;
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    actions.push('PointerDown');
  });
  window.addEventListener('pointerup', () => {
    mouse.down = false;
    mouse.dx = 0;
    mouse.dy = 0;
  });
  window.addEventListener('pointermove', (e) => {
    if (!mouse.down) return;
    mouse.dx = (e.clientX - mouse.x) / 130;
    mouse.dy = (mouse.y - e.clientY) / 130;
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    mouse.wheel += e.deltaY < 0 ? 1 : -1;
  }, { passive: false });

  const clamp = (v) => Math.max(-1, Math.min(1, v));

  return {
    // Current stick position for the flight model.
    read() {
      let pitch = 0;
      let roll = 0;
      let throttle = 0;
      if (held.has('ArrowUp') || held.has('KeyW')) pitch += 1;
      if (held.has('ArrowDown') || held.has('KeyS')) pitch -= 1;
      if (held.has('ArrowRight') || held.has('KeyD')) roll += 1;
      if (held.has('ArrowLeft') || held.has('KeyA')) roll -= 1;
      if (held.has('ShiftLeft') || held.has('ShiftRight') || held.has('Equal')) throttle += 1;
      if (held.has('ControlLeft') || held.has('ControlRight') || held.has('Minus')) throttle -= 1;
      if (mouse.down) {
        roll += clamp(mouse.dx);
        pitch += clamp(mouse.dy);
      }
      if (mouse.wheel !== 0) {
        throttle += Math.sign(mouse.wheel);
        mouse.wheel = 0;
      }
      return { pitch: clamp(pitch), roll: clamp(roll), throttle: clamp(throttle) };
    },
    // Drain queued single-press actions since the last frame.
    takeActions() {
      return actions.splice(0, actions.length);
    },
  };
}
