// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh mission with the autopilot (fly to the nearest
// unscanned world, scan it, mine it, come home and sell), so the frame is
// what a short game really looks like and the same seed always gives the
// same frame.
import { SCREEN_COMPLETE, SCREEN_FAILED, SCREEN_PLAY, update } from './game.js';

const STEP = 1 / 60;
const START_WALL_SECONDS = 2;
const PLAY_SECONDS = 55;
const MINE_LIMIT_SECONDS = 150;
const END_LIMIT_SECONDS = 420;

/** A blank input object the autopilot can drive; only startPressed is set. */
function blankInput() {
  return {
    up: false, down: false, left: false, right: false, boost: false,
    scanPressed: false, startPressed: false, restartPressed: false,
    click: null, mouse: { x: 640, y: 400 },
  };
}

function step(game, input, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    update(game, input, STEP);
    input.startPressed = false;
    if (game.screen === SCREEN_COMPLETE || game.screen === SCREEN_FAILED) break;
  }
}

/** Run one named scene on a fresh game and leave it in that frame's state. */
export function playShot(game, shot) {
  const input = blankInput();
  if (shot === 'start') {
    // The title screen, with the starfield alive behind it.
    step(game, input, START_WALL_SECONDS);
    return;
  }
  // Launch the mission, then hand the ship to the autopilot.
  input.startPressed = true;
  update(game, input, STEP);
  input.startPressed = false;
  game.screen = SCREEN_PLAY;
  game.autopilot = true;

  if (shot === 'play') {
    step(game, input, PLAY_SECONDS);
    return;
  }
  if (shot === 'mine') {
    // Play until every world is scanned — only then does the autopilot settle
    // down to mine one properly — then wait until the ship is parked beside a
    // world, mining it, and hold the frame so the beam and sparks are in it.
    let guard = Math.round(150 / STEP);
    while (game.surveyed < 6 && guard-- > 0) {
      update(game, input, STEP);
      if (game.screen === SCREEN_COMPLETE || game.screen === SCREEN_FAILED) break;
    }
    guard = Math.round(90 / STEP);
    while (guard-- > 0) {
      update(game, input, STEP);
      const speed = Math.hypot(game.ship.vx, game.ship.vy);
      if (game.miningSite && speed < 40) break;
      if (game.screen === SCREEN_COMPLETE || game.screen === SCREEN_FAILED) break;
    }
    if (game.miningSite) step(game, input, 1.5);
    return;
  }
  if (shot === 'end') {
    // Play until the contract completes (or the mission fails, or the cap).
    const steps = Math.round(END_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      update(game, input, STEP);
      if (game.screen === SCREEN_COMPLETE || game.screen === SCREEN_FAILED) break;
    }
    return;
  }
  // Unknown scene: just show the title.
  game.screen = 'title';
}
