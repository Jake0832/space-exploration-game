// Starlight Survey — bootstrap: canvas, input, the frame loop, and the
// screenshot scenes (?shot=start|play|end) that freeze a real played frame.
import { VIEW } from './config.js';
import { createInput, endFrame } from './input.js';
import { SCREEN_PLAY, createGame, update } from './game.js';
import { render } from './render.js';
import { playShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '1') || 1;
const shot = params.get('shot');

const game = createGame(seed);
const input = createInput(canvas);

let lastStatus = '';
function announce() {
  const text = game.screen === SCREEN_PLAY
    ? `Starlight Survey: ${game.banked} credits banked, ${game.surveyed} of 6 sites surveyed, fuel ${Math.round(game.ship.fuel)}, hull ${Math.round(game.ship.hull)}.`
    : game.screen === 'title'
      ? 'Starlight Survey title screen. Press Enter to launch.'
      : game.screen === 'complete'
        ? `Contract complete: ${game.banked} credits banked, ${game.surveyed} of 6 sites surveyed.`
        : `Mission failed: ${game.failReason ?? 'the contract was not finished'}.`;
  if (text !== lastStatus) {
    status.textContent = text;
    lastStatus = text;
  }
}

if (shot) {
  // A screenshot scene: play the real game forward with the autopilot, then
  // hold the frame still so the screenshot is the game as played.
  playShot(game, shot);
  render(ctx, game);
  announce();
  window.__shotState = {
    screen: game.screen,
    banked: game.banked,
    surveyed: game.surveyed,
    elapsed: game.elapsed,
    failReason: game.failReason,
  };
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    update(game, input, dt);
    render(ctx, game);
    announce();
    endFrame(input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Keep the canvas at the game's 1280x800 while the window resizes.
function fit() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fit);
fit();
