// Starlight Survey — the mission itself: screens, flying, scanning, mining,
// delivering, winning and losing. The world and the ship live in their own
// modules; this one is the rules that join them.
import { MISSION, RESOURCES, SHIP, VIEW } from './config.js';
import { createWorld, updateAsteroids } from './world.js';
import { createShip, isDocked, serviceDockedShip, updateShip } from './ship.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_COMPLETE = 'complete';
export const SCREEN_FAILED = 'failed';

const SCAN_SECONDS = 1.6;

export function createGame(seed = 1) {
  const world = createWorld(seed);
  const game = {
    seed,
    world,
    ship: createShip(),
    screen: SCREEN_TITLE,
    elapsed: 0,
    wall: 0, // wall-clock seconds since the page loaded; drives animation
    banked: 0, // credits delivered to Meridian Station
    cargo: {}, // resource key -> units aboard
    cargoTotal: 0,
    surveyed: 0,
    log: [],
    particles: [],
    scan: null, // {site, progress} while a scan runs
    scanPulse: null, // {x, y, life} expanding ring after a scan lands
    nav: null, // {x, y} autopilot destination, or null
    navSite: null, // site id the beacon points at, for the HUD label
    autopilot: false, // shots drive the game through this
    failReason: null,
    stats: { distance: 0, asteroidsHit: 0, mined: 0, scans: 0 },
    cam: { x: 1800 - VIEW.width / 2, y: 1300 - VIEW.height / 2 },
    flash: 0, // white flash timer for discoveries
    dockedNote: false,
    miningSite: null,
  };
  addLog(game, 'Contract open: chart 6 sites, bank 150cr.');
  addLog(game, 'WASD thrust, Shift boost, E scan, click sets course.');
  return game;
}

export function addLog(game, text) {
  game.log.push({ t: game.elapsed, text });
  if (game.log.length > 40) game.log.shift();
}

export function cargoValue(game) {
  let value = 0;
  for (const [key, units] of Object.entries(game.cargo)) {
    value += units * RESOURCES[key].credit;
  }
  return value;
}

function siteById(game, id) {
  return game.world.sites.find((site) => site.id === id) ?? null;
}

function nearestUnscannedSite(game) {
  let best = null;
  let bestD = Infinity;
  for (const site of game.world.sites) {
    if (site.scanned) continue;
    const d = Math.hypot(site.x - game.ship.x, site.y - game.ship.y);
    if (d < bestD) { bestD = d; best = site; }
  }
  return best;
}

function nearestSiteWithOre(game) {
  let best = null;
  let bestD = Infinity;
  for (const site of game.world.sites) {
    if (!site.scanned || site.remaining <= 0) continue;
    const d = Math.hypot(site.x - game.ship.x, site.y - game.ship.y);
    if (d < bestD) { bestD = d; best = site; }
  }
  return best;
}

function startScan(game, site) {
  game.scan = { site, progress: 0 };
}

function finishScan(game, site) {
  site.scanned = true;
  game.surveyed += 1;
  game.stats.scans += 1;
  game.banked += MISSION.surveyBonusCredits;
  game.scanPulse = { x: site.x, y: site.y, life: 1 };
  game.flash = 0.35;
  const res = RESOURCES[site.resource];
  addLog(game, `Surveyed ${site.name} — ${res.name}, ~${Math.round(site.remaining)} units. +${MISSION.surveyBonusCredits}cr.`);
  checkWin(game);
}

function checkWin(game) {
  if (game.screen !== SCREEN_PLAY) return;
  if (game.surveyed >= MISSION.surveyTarget && game.banked >= MISSION.creditsTarget) {
    game.screen = SCREEN_COMPLETE;
    addLog(game, `Contract complete — ${game.surveyed}/6 sites charted, ${game.banked} credits banked. Meridian Station sends its thanks.`);
  }
}

function fail(game, reason) {
  if (game.screen !== SCREEN_PLAY) return;
  game.screen = SCREEN_FAILED;
  game.failReason = reason;
  if (reason === 'hull') addLog(game, 'Hull breach — the survey ship broke apart among the rocks.');
  if (reason === 'time') addLog(game, 'The mission window closed with the contract unfinished.');
  if (reason === 'fuel') addLog(game, 'Out of fuel, adrift too far from Meridian Station to coast home.');
}

function spawnExhaust(game) {
  const ship = game.ship;
  const back = ship.angle + Math.PI;
  for (let i = 0; i < 2; i += 1) {
    game.particles.push({
      x: ship.x + Math.cos(back) * 14 + (Math.random() - 0.5) * 6,
      y: ship.y + Math.sin(back) * 14 + (Math.random() - 0.5) * 6,
      vx: Math.cos(back) * 90 + (Math.random() - 0.5) * 30,
      vy: Math.sin(back) * 90 + (Math.random() - 0.5) * 30,
      life: 0.45,
      maxLife: 0.45,
      size: ship.boosting ? 5 : 3.5,
      color: ship.boosting ? '#7fd4ff' : '#ffb347',
    });
  }
  if (game.particles.length > 320) game.particles.splice(0, game.particles.length - 320);
}

function spawnMiningSparks(game, site) {
  const angle = Math.random() * Math.PI * 2;
  game.particles.push({
    x: site.x + Math.cos(angle) * site.radius * 0.9,
    y: site.y + Math.sin(angle) * site.radius * 0.9,
    vx: Math.cos(angle) * 60,
    vy: Math.sin(angle) * 60,
    life: 0.5,
    maxLife: 0.5,
    size: 3,
    color: RESOURCES[site.resource].color,
  });
}

/**
 * Autopilot steering: point the nose at the target, thrust when the course
 * is off, brake when close. Returns a thrust vector {x, y} or null.
 */
export function autopilotThrust(game, target, dt) {
  const ship = game.ship;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  // Stop at the target's edge, never on top of it (a planet's centre is
  // inside the planet: the ship parks at its rim instead).
  const stop = target.stop ?? 26;
  if (dist < stop) return null;
  const wantSpeed = Math.min(240, 60 + (dist - stop) * 0.35);
  const wantVx = (dx / dist) * wantSpeed;
  const wantVy = (dy / dist) * wantSpeed;
  const steerX = wantVx - ship.vx;
  const steerY = wantVy - ship.vy;
  const steerLen = Math.hypot(steerX, steerY);
  if (steerLen < 12) return null;
  return { x: steerX / steerLen, y: steerY / steerLen, boost: dist > 700 && ship.fuel > 45 };
}

/** The shots autopilot's next goal: scan, then mine, then come home and sell. */
function autopilotGoal(game) {
  const ship = game.ship;
  // Low fuel and far from home: go home first, whatever else is planned.
  const homeDist = Math.hypot(game.world.station.x - ship.x, game.world.station.y - ship.y);
  if (ship.fuel < 32 && homeDist > 240) return { x: game.world.station.x, y: game.world.station.y, mode: 'home', stop: 60 };
  // Cargo full, or everything surveyed and mined: come home and sell.
  const oreLeft = nearestSiteWithOre(game);
  if (game.cargoTotal >= MISSION.cargoCapacity || (!oreLeft && game.surveyed >= MISSION.surveyTarget)) {
    return { x: game.world.station.x, y: game.world.station.y, mode: 'home', stop: 60 };
  }
  const unscanned = nearestUnscannedSite(game);
  if (unscanned) return { x: unscanned.x, y: unscanned.y, mode: 'scan', site: unscanned, stop: unscanned.radius + 60 };
  if (oreLeft) return { x: oreLeft.x, y: oreLeft.y, mode: 'mine', site: oreLeft, stop: oreLeft.radius + 30 };
  return { x: game.world.station.x, y: game.world.station.y, mode: 'home', stop: 60 };
}

export function update(game, input, dt) {
  dt = Math.min(dt, 0.05);
  game.wall += dt;

  // ---- menus ---------------------------------------------------------------
  if (game.screen === SCREEN_TITLE) {
    updateAsteroids(game.world, dt);
    if (input.startPressed) {
      game.screen = SCREEN_PLAY;
      addLog(game, 'Survey ship away. Good hunting, Captain.');
    }
    return;
  }
  if (game.screen === SCREEN_COMPLETE || game.screen === SCREEN_FAILED) {
    updateAsteroids(game.world, dt);
    updateParticles(game, dt);
    if (input.restartPressed || input.startPressed) {
      const fresh = createGame(game.seed);
      Object.assign(game, fresh);
      game.screen = SCREEN_PLAY;
    }
    return;
  }

  // ---- play ----------------------------------------------------------------
  game.elapsed += dt;
  const ship = game.ship;
  const prevX = ship.x;
  const prevY = ship.y;

  // Mouse click: set a nav beacon; clicking a planet targets that planet.
  if (input.click) {
    const wx = game.cam.x + input.click.sx;
    const wy = game.cam.y + input.click.sy;
    let hitSite = null;
    for (const site of game.world.sites) {
      if (Math.hypot(wx - site.x, wy - site.y) < site.radius + 26) { hitSite = site; break; }
    }
    if (hitSite) {
      game.nav = { x: hitSite.x, y: hitSite.y, stop: hitSite.radius + 60 };
      game.navSite = hitSite.id;
    } else if (Math.hypot(wx - game.world.station.x, wy - game.world.station.y) < 90) {
      game.nav = { x: game.world.station.x, y: game.world.station.y, stop: 60 };
      game.navSite = 'station';
    } else {
      game.nav = { x: wx, y: wy };
      game.navSite = null;
    }
    input.click = null;
  }

  // Thrust: manual keys win over the autopilot, and clear the beacon.
  let thrust = null;
  let boost = false;
  const manualX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const manualY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (manualX !== 0 || manualY !== 0) {
    game.nav = null;
    game.navSite = null;
    const len = Math.hypot(manualX, manualY);
    thrust = { x: manualX / len, y: manualY / len };
    boost = input.boost;
  } else if (game.autopilot) {
    const goal = autopilotGoal(game);
    thrust = autopilotThrust(game, goal, dt);
    if (thrust) {
      boost = thrust.boost;
      game.nav = { x: goal.x, y: goal.y };
      game.navSite = goal.site ? goal.site.id : (goal.mode === 'home' ? 'station' : null);
    }
  } else if (game.nav) {
    thrust = autopilotThrust(game, game.nav, dt);
    if (thrust) boost = thrust.boost;
    if (!thrust && game.nav) {
      // Arrived: hold position, drop the beacon.
      game.nav = null;
      game.navSite = null;
    }
  }

  updateShip(ship, thrust, boost, dt);
  game.stats.distance += Math.hypot(ship.x - prevX, ship.y - prevY);
  if (ship.thrusting) spawnExhaust(game);
  updateAsteroids(game.world, dt);
  updateParticles(game, dt);

  // ---- scanning ------------------------------------------------------------
  if (game.scan) {
    const site = game.scan.site;
    const inRange = Math.hypot(ship.x - site.x, ship.y - site.y) < site.radius + SHIP.scanRangeExtra;
    if (!inRange) {
      game.scan = null;
      addLog(game, `Scan of ${site.name} interrupted — out of range.`);
    } else {
      game.scan.progress += dt / SCAN_SECONDS;
      if (game.scan.progress >= 1) {
        game.scan = null;
        finishScan(game, site);
      }
    }
  } else if (input.scanPressed || game.autopilot) {
    for (const site of game.world.sites) {
      if (site.scanned) continue;
      if (Math.hypot(ship.x - site.x, ship.y - site.y) < site.radius + SHIP.scanRangeExtra) {
        startScan(game, site);
        addLog(game, `Scanning ${site.name}… hold position.`);
        break;
      }
    }
  }

  // ---- mining --------------------------------------------------------------
  game.miningSite = null;
  for (const site of game.world.sites) {
    if (!site.scanned || site.remaining <= 0) continue;
    if (Math.hypot(ship.x - site.x, ship.y - site.y) > site.radius + SHIP.mineRangeExtra) continue;
    if (game.cargoTotal >= MISSION.cargoCapacity) {
      if (!game._cargoFullNote) {
        addLog(game, 'Cargo hold full — take it home to Meridian Station.');
        game._cargoFullNote = true;
      }
      break;
    }
    game._cargoFullNote = false;
    game.miningSite = site;
    const rate = Math.min(SHIP.mineRate * dt, site.remaining, MISSION.cargoCapacity - game.cargoTotal);
    site.remaining -= rate;
    game.cargo[site.resource] = (game.cargo[site.resource] ?? 0) + rate;
    game.cargoTotal += rate;
    game.stats.mined += rate;
    if (Math.random() < dt * 14) spawnMiningSparks(game, site);
    if (site.remaining <= 0.01) {
      site.remaining = 0;
      addLog(game, `${site.name} mined out — no ${RESOURCES[site.resource].name} left.`);
    }
    break;
  }

  // ---- docking: sell cargo, refuel, repair --------------------------------
  const docked = isDocked(ship);
  if (docked) {
    if (!game.dockedNote) {
      addLog(game, 'Docked — refuelling, repairs, cargo sold.');
      game.dockedNote = true;
    }
    serviceDockedShip(ship, dt);
    if (game.cargoTotal > 0.5) {
      const value = Math.round(cargoValue(game));
      game.banked += value;
      const parts = Object.entries(game.cargo)
        .filter(([, units]) => units > 0.5)
        .map(([key, units]) => `${Math.floor(units)} ${RESOURCES[key].name}`)
        .join(', ');
      addLog(game, `Sold ${parts} for ${value}cr.`);
      game.cargo = {};
      game.cargoTotal = 0;
      game._cargoFullNote = false;
      checkWin(game);
    }
  } else {
    game.dockedNote = false;
  }

  // ---- asteroids: a bump costs hull ---------------------------------------
  if (ship.invulnerable <= 0) {
    for (const rock of game.world.asteroids) {
      const d = Math.hypot(ship.x - rock.x, ship.y - rock.y);
      if (d < rock.radius + SHIP.radius) {
        ship.hull -= SHIP.asteroidDamage;
        ship.invulnerable = SHIP.invulnerableSeconds;
        game.stats.asteroidsHit += 1;
        const nx = (ship.x - rock.x) / (d || 1);
        const ny = (ship.y - rock.y) / (d || 1);
        ship.vx = nx * 220;
        ship.vy = ny * 220;
        ship.x = rock.x + nx * (rock.radius + SHIP.radius + 2);
        ship.y = rock.y + ny * (rock.radius + SHIP.radius + 2);
        addLog(game, `Asteroid strike! Hull ${Math.max(0, Math.round(ship.hull))}%.`);
        game.flash = 0.25;
        break;
      }
    }
  }

  // ---- mission clock and losing -------------------------------------------
  const timeLeft = MISSION.timeLimitSeconds - game.elapsed;
  if (ship.hull <= 0) fail(game, 'hull');
  else if (timeLeft <= 0) fail(game, 'time');
  else if (ship.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 5) {
    const homeDist = Math.hypot(game.world.station.x - ship.x, game.world.station.y - ship.y);
    if (homeDist > 400) fail(game, 'fuel');
  }

  // ---- camera ---------------------------------------------------------------
  const targetCamX = Math.max(0, Math.min(3600 - VIEW.width, ship.x - VIEW.width / 2));
  const targetCamY = Math.max(0, Math.min(2600 - VIEW.height, ship.y - VIEW.height / 2));
  const camEase = 1 - Math.exp(-6 * dt);
  game.cam.x += (targetCamX - game.cam.x) * camEase;
  game.cam.y += (targetCamY - game.cam.y) * camEase;

  if (game.flash > 0) game.flash = Math.max(0, game.flash - dt);
  if (game.scanPulse) {
    game.scanPulse.life -= dt * 0.7;
    if (game.scanPulse.life <= 0) game.scanPulse = null;
  }
}

function updateParticles(game, dt) {
  for (let i = game.particles.length - 1; i >= 0; i -= 1) {
    const p = game.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) game.particles.splice(i, 1);
  }
}

/** Mission clock, seconds left. */
export function timeLeft(game) {
  return Math.max(0, MISSION.timeLimitSeconds - game.elapsed);
}

/** The site the HUD should name as the current objective. */
export function currentObjective(game) {
  const unscanned = nearestUnscannedSite(game);
  if (unscanned) return `Scan ${unscanned.name}`;
  if (game.cargoTotal > 0) return 'Return to Meridian Station';
  const ore = nearestSiteWithOre(game);
  if (ore) return `Mine ${ore.name}`;
  return 'Return to Meridian Station';
}
