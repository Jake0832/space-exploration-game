// Keyboard + mouse input, kept as plain state the game reads each frame.
// Clicks land in world space through the camera, so the game can set a nav
// beacon where the player points, and clicking a planet targets that planet.
import { KEYS, VIEW } from './config.js';

export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    boost: false,
    scanPressed: false, // edge-triggered: true for one frame after E is pressed
    startPressed: false, // edge-triggered: Enter/Space or a click on a menu
    restartPressed: false, // edge-triggered: R
    click: null, // {x, y} in world space, consumed by the game once read
    mouse: { x: VIEW.width / 2, y: VIEW.height / 2 }, // screen space, for hover
    _keys: new Set(),
  };

  const keyList = (name) => KEYS[name] ?? [];
  const isKey = (name, code) => keyList(name).includes(code);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input._keys.add(event.code);
    if (isKey('up', event.code)) input.up = true;
    if (isKey('down', event.code)) input.down = true;
    if (isKey('left', event.code)) input.left = true;
    if (isKey('right', event.code)) input.right = true;
    if (isKey('boost', event.code)) input.boost = true;
    if (isKey('scan', event.code)) input.scanPressed = true;
    if (isKey('restart', event.code)) input.restartPressed = true;
    if (isKey('start', event.code)) input.startPressed = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  });

  window.addEventListener('keyup', (event) => {
    input._keys.delete(event.code);
    if (isKey('up', event.code)) input.up = false;
    if (isKey('down', event.code)) input.down = false;
    if (isKey('left', event.code)) input.left = false;
    if (isKey('right', event.code)) input.right = false;
    if (isKey('boost', event.code)) input.boost = false;
  });

  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.boost = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
  });

  // A click is stored in screen space; the game converts it with the camera.
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const sx = ((event.clientX - rect.left) / rect.width) * VIEW.width;
    const sy = ((event.clientY - rect.top) / rect.height) * VIEW.height;
    input.click = { sx, sy };
    input.startPressed = true;
  });

  return input;
}

/** Clear the one-frame edge triggers; call at the end of every update. */
export function endFrame(input) {
  input.scanPressed = false;
  input.startPressed = false;
  input.restartPressed = false;
}
