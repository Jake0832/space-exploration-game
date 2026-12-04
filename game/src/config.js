// Starlight Survey — configuration: world size, resources, sites, tuning.
// Every number here is a design decision for this game alone.
export const VIEW = { width: 1280, height: 800 };
export const WORLD = { width: 3600, height: 2600 };

export const MISSION = {
  timeLimitSeconds: 360,
  surveyTarget: 6,
  creditsTarget: 150,
  cargoCapacity: 100,
  surveyBonusCredits: 5,
};

export const SHIP = {
  radius: 13,
  accel: 260,
  boostAccel: 460,
  maxSpeed: 280,
  boostMaxSpeed: 390,
  turnRate: 0, // the ship points where it flies; no separate turning
  fuelMax: 100,
  thrustBurn: 3.0, // fuel per second while thrusting
  boostBurn: 8.0, // fuel per second while boosting
  hullMax: 100,
  asteroidDamage: 12,
  invulnerableSeconds: 1.0,
  scanRangeExtra: 150, // scan works within planet radius + this
  mineRangeExtra: 46,
  mineRate: 6, // resource units per second
  refuelRate: 26, // fuel per second while docked
  repairRate: 12, // hull per second while docked
  dockRadius: 110, // distance from station centre that counts as docked
  dockMaxSpeed: 60,
};

export const RESOURCES = {
  TITANIUM: { key: 'TITANIUM', name: 'Titanium', color: '#c9d1d9', credit: 1, blurb: 'structural metal, steady demand' },
  ICE: { key: 'ICE', name: 'Water Ice', color: '#7fd4ff', credit: 1, blurb: 'reaction mass and drinking water' },
  HELIUM: { key: 'HELIUM', name: 'Helium-3', color: '#ffd166', credit: 2, blurb: 'fusion fuel, worth the trip' },
  XENO: { key: 'XENO', name: 'Xenocrystals', color: '#c77dff', credit: 3, blurb: 'lattice crystals that hum when warm' },
  RELIC: { key: 'RELIC', name: 'Ancient Relics', color: '#ff8fa3', credit: 4, blurb: 'somebody was here first' },
};

// Survey sites, laid out so every leg of the map is a real decision:
// far sites pay better, near ones are safe. Positions are fixed by design;
// the seeded jitter in world.js only moves the asteroids and stars.
export const STATION = { x: 1800, y: 1300, name: 'Meridian Station', radius: 34 };

export const SITE_DEFS = [
  { id: 'vespera', name: 'Vespera', kind: 'desert', resource: 'TITANIUM', yield: 80, x: 700, y: 520, radius: 52, color: '#d9a05b', dark: '#8a5a2b', note: 'dune seas, old riverbeds' },
  { id: 'thalassa', name: 'Thalassa', kind: 'ocean', resource: 'ICE', yield: 90, x: 2920, y: 620, radius: 58, color: '#3f8fd2', dark: '#1d4e79', note: 'a world of open water' },
  { id: 'pyrrhos', name: 'Pyrrhos', kind: 'volcanic', resource: 'HELIUM', yield: 60, x: 3080, y: 2080, radius: 48, color: '#e4572e', dark: '#7a2410', note: 'vents bleed helium-3' },
  { id: 'cinder', name: 'Cinder Belt', kind: 'belt', resource: 'XENO', yield: 50, x: 620, y: 2080, radius: 46, color: '#9d7bff', dark: '#4c3480', note: 'a shattered moon, glittering' },
  { id: 'nereid', name: 'Nereid', kind: 'frozen', resource: 'XENO', yield: 45, x: 1800, y: 380, radius: 42, color: '#a8d8ea', dark: '#4d7a8a', note: 'ice caves full of crystals' },
  { id: 'hollow', name: 'The Hollow', kind: 'derelict', resource: 'RELIC', yield: 30, x: 1800, y: 2320, radius: 38, color: '#ff8fa3', dark: '#6e2b3a', note: 'a dead station, doors open' },
];

export const ASTEROIDS = { count: 38, minRadius: 9, maxRadius: 24, maxSpeed: 26 };

export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  boost: ['ShiftLeft', 'ShiftRight'],
  scan: ['KeyE'],
  restart: ['KeyR'],
  start: ['Enter', 'Space'],
};
