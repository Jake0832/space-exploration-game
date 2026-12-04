// The star system itself: stars, survey sites, drifting asteroids, the home
// station. Generation is seeded, so the same seed builds the same system;
// the sites themselves are fixed by config, the hazards are the random part.
import { ASTEROIDS, SITE_DEFS, STATION, WORLD } from './config.js';
import { mulberry32, randFloat, randInt } from './random.js';

export function createWorld(seed) {
  const rng = mulberry32(seed);

  // Three parallax star layers: far stars barely move, near stars drift.
  const stars = [];
  for (let layer = 0; layer < 3; layer += 1) {
    const count = [260, 140, 70][layer];
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: randFloat(rng, 0, WORLD.width),
        y: randFloat(rng, 0, WORLD.height),
        layer,
        size: randFloat(rng, 0.6, 1.4 + layer * 0.7),
        twinkle: randFloat(rng, 0, Math.PI * 2),
        warm: rng() < 0.22,
      });
    }
  }

  // A few coloured nebula blobs for depth; drawn as soft radial gradients.
  const nebulae = [];
  const nebulaColors = ['#3b2d6e', '#173a5e', '#5e2a3a', '#1d4a3a'];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({
      x: randFloat(rng, 200, WORLD.width - 200),
      y: randFloat(rng, 200, WORLD.height - 200),
      radius: randFloat(rng, 260, 520),
      color: nebulaColors[i % nebulaColors.length],
    });
  }

  const sites = SITE_DEFS.map((def) => ({
    ...def,
    scanned: false,
    remaining: def.yield,
    // Surface detail, seeded per site so each planet keeps its own face.
    craters: Array.from({ length: 7 }, () => ({
      dx: randFloat(rng, -0.6, 0.6),
      dy: randFloat(rng, -0.6, 0.6),
      r: randFloat(rng, 0.08, 0.2),
    })),
    ringTilt: def.kind === 'belt' || def.kind === 'frozen' ? randFloat(rng, -0.5, 0.5) : 0,
    hasRing: def.kind === 'belt' || def.kind === 'frozen',
  }));

  const asteroids = [];
  for (let i = 0; i < ASTEROIDS.count; i += 1) {
    // Keep the lanes near the station and near each site clear, so the first
    // minute of play is about flying, not dodging.
    let x = 0;
    let y = 0;
    let clear = false;
    while (!clear) {
      x = randFloat(rng, 60, WORLD.width - 60);
      y = randFloat(rng, 60, WORLD.height - 60);
      clear = Math.hypot(x - STATION.x, y - STATION.y) > 320;
      for (const site of sites) {
        if (Math.hypot(x - site.x, y - site.y) < site.radius + 190) clear = false;
      }
    }
    const angle = randFloat(rng, 0, Math.PI * 2);
    const speed = randFloat(rng, 4, ASTEROIDS.maxSpeed);
    asteroids.push({
      x,
      y,
      radius: randInt(rng, ASTEROIDS.minRadius, ASTEROIDS.maxRadius),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      rot: randFloat(rng, 0, Math.PI * 2),
      spin: randFloat(rng, -0.5, 0.5),
      shade: randFloat(rng, 0.55, 0.95),
    });
  }

  return { seed, stars, nebulae, sites, asteroids, station: { ...STATION } };
}

/** Keep the asteroids drifting; they wrap around the edge of the system. */
export function updateAsteroids(world, dt) {
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.spin * dt;
    if (rock.x < -40) rock.x = WORLD.width + 40;
    if (rock.x > WORLD.width + 40) rock.x = -40;
    if (rock.y < -40) rock.y = WORLD.height + 40;
    if (rock.y > WORLD.height + 40) rock.y = -40;
  }
}
