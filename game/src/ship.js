// The survey ship: thrust, drift, boost, fuel, hull. The ship flies with
// momentum — it points along its velocity and keeps drifting when the engines
// cut — so a route is a decision, not a teleport.
import { SHIP, STATION } from './config.js';

export function createShip() {
  return {
    x: STATION.x,
    y: STATION.y + 90,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // nose up, away from the station
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    thrusting: false,
    boosting: false,
    invulnerable: 0,
  };
}

/**
 * Fly the ship for one step. `thrust` is {x, y} in world space, already
 * normalised, or null for no thrust; `boost` asks for the afterburner.
 * Returns nothing; the ship's fields are the state.
 */
export function updateShip(ship, thrust, boost, dt) {
  const wantBoost = Boolean(boost) && ship.fuel > 0;
  const accel = wantBoost ? SHIP.boostAccel : SHIP.accel;
  const maxSpeed = wantBoost ? SHIP.boostMaxSpeed : SHIP.maxSpeed;

  ship.thrusting = false;
  ship.boosting = false;
  if (thrust && ship.fuel > 0) {
    ship.vx += thrust.x * accel * dt;
    ship.vy += thrust.y * accel * dt;
    ship.fuel = Math.max(0, ship.fuel - (wantBoost ? SHIP.boostBurn : SHIP.thrustBurn) * dt);
    ship.thrusting = true;
    ship.boosting = wantBoost;
    ship.angle = Math.atan2(thrust.y, thrust.x);
  }

  // Gentle drag keeps drift honest without killing momentum.
  const drag = Math.exp(-0.12 * dt);
  ship.vx *= drag;
  ship.vy *= drag;

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > maxSpeed) {
    ship.vx = (ship.vx / speed) * maxSpeed;
    ship.vy = (ship.vy / speed) * maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The system has an edge: bounce off it softly instead of leaving the map.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > 3580) { ship.x = 3580; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > 2580) { ship.y = 2580; ship.vy = -Math.abs(ship.vy) * 0.5; }

  if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);
}

/** Docked means slow and close to Meridian Station: refuel and repair here. */
export function isDocked(ship) {
  const d = Math.hypot(ship.x - STATION.x, ship.y - STATION.y);
  return d < SHIP.dockRadius && Math.hypot(ship.vx, ship.vy) < SHIP.dockMaxSpeed;
}

/** Service the ship while docked; returns true when anything was restored. */
export function serviceDockedShip(ship, dt) {
  let served = false;
  if (ship.fuel < SHIP.fuelMax) {
    ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + SHIP.refuelRate * dt);
    served = true;
  }
  if (ship.hull < SHIP.hullMax) {
    ship.hull = Math.min(SHIP.hullMax, ship.hull + SHIP.repairRate * dt);
    served = true;
  }
  return served;
}
