// Starlight Survey — everything the player sees: the star system, the ship,
// the HUD, the log, the minimap, and the title / end screens. Canvas 2D only,
// no images, no fonts from the network: every planet is drawn, not loaded.
import { MISSION, RESOURCES, SHIP, VIEW, WORLD } from './config.js';
import { SCREEN_COMPLETE, SCREEN_FAILED, SCREEN_PLAY, SCREEN_TITLE, cargoValue, currentObjective, timeLeft } from './game.js';
import { isDocked } from './ship.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(8, 12, 24, 0.72)';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  const inner = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (inner > 0) {
    roundRect(ctx, x + 2, y + 2, inner, h - 4, 3);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(160, 190, 230, 0.5)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 5);
  ctx.stroke();
  ctx.fillStyle = '#dfe9f5';
  ctx.font = `600 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
}

export function render(ctx, game) {
  const { cam } = game;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);

  // Deep-space backdrop, fixed to the screen.
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, '#05070f');
  bg.addColorStop(0.6, '#0a1024');
  bg.addColorStop(1, '#0d0a1e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawNebulae(ctx, game);
  drawStars(ctx, game);
  drawStation(ctx, game);
  for (const site of game.world.sites) drawSite(ctx, game, site);
  drawAsteroids(ctx, game);
  drawNavBeacon(ctx, game);
  drawScanPulse(ctx, game);
  drawShip(ctx, game);
  drawParticles(ctx, game);
  ctx.restore();

  if (game.screen === SCREEN_PLAY) {
    drawHud(ctx, game);
    drawLog(ctx, game);
    drawMinimap(ctx, game);
    drawHints(ctx, game);
  } else if (game.screen === SCREEN_TITLE) {
    drawTitle(ctx, game);
  } else if (game.screen === SCREEN_COMPLETE) {
    drawEnd(ctx, game, true);
  } else if (game.screen === SCREEN_FAILED) {
    drawEnd(ctx, game, false);
  }

  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${game.flash * 0.5})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

function drawNebulae(ctx, game) {
  for (const neb of game.world.nebulae) {
    const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.radius);
    g.addColorStop(0, `${neb.color}55`);
    g.addColorStop(1, `${neb.color}00`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(neb.x, neb.y, neb.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStars(ctx, game) {
  const t = game.wall ?? 0;
  for (const star of game.world.stars) {
    // Parallax: the camera moves less for far stars.
    const factor = [0.25, 0.55, 0.85][star.layer];
    const x = star.x - game.cam.x * (1 - factor);
    const y = star.y - game.cam.y * (1 - factor);
    if (x < -10 || x > WORLD.width + 10 || y < -10 || y > WORLD.height + 10) continue;
    const tw = 0.55 + 0.45 * Math.sin(t * 1.6 + star.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = star.warm ? '#ffe6b8' : '#cfe0ff';
    ctx.beginPath();
    ctx.arc(x, y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStation(ctx, game) {
  const s = game.world.station;
  // Docking ring glow.
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(s.x, s.y, SHIP.dockRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([6, 10]);
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.5)';
  ctx.beginPath();
  ctx.arc(s.x, s.y, SHIP.dockRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // The station: a hub with four spokes and a rotating ring.
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate((game.wall ?? 0) * 0.25);
  ctx.strokeStyle = '#9fb4cc';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#22344d';
  ctx.fill();
  ctx.strokeStyle = '#c7d6e8';
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * s.radius, Math.sin(a) * s.radius);
    ctx.lineTo(Math.cos(a) * (s.radius + 16), Math.sin(a) * (s.radius + 16));
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.arc(s.x, s.y, 9, 0, Math.PI * 2);
  ctx.fill();

  label(ctx, s.x, s.y - s.radius - 22, 'MERIDIAN STATION', '#9fd8ff', 15);
  if (isDocked(game.ship) && game.screen === SCREEN_PLAY) {
    label(ctx, s.x, s.y + s.radius + 26, 'DOCKED — refuelling · repairs · cargo sold', '#8affc1', 14);
  }
}

function drawSite(ctx, game, site) {
  const res = RESOURCES[site.resource];
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(site.x, site.y, site.radius * 0.7, site.x, site.y, site.radius * 1.5);
  glow.addColorStop(0, `${site.color}30`);
  glow.addColorStop(1, `${site.color}00`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius * 1.5, 0, Math.PI * 2);
  ctx.fill();

  if (site.hasRing) {
    ctx.save();
    ctx.translate(site.x, site.y);
    ctx.rotate(site.ringTilt);
    ctx.strokeStyle = `${site.color}aa`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, site.radius * 1.7, site.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // The planet body.
  const body = ctx.createRadialGradient(
    site.x - site.radius * 0.35, site.y - site.radius * 0.4, site.radius * 0.1,
    site.x, site.y, site.radius,
  );
  body.addColorStop(0, site.color);
  body.addColorStop(1, site.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
  ctx.fill();

  // Craters and surface marks.
  ctx.fillStyle = `${site.dark}88`;
  for (const crater of site.craters) {
    ctx.beginPath();
    ctx.arc(site.x + crater.dx * site.radius, site.y + crater.dy * site.radius, crater.r * site.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  if (site.kind === 'belt') {
    // Cinder Belt reads as a cluster of bright rocks around a small core.
    ctx.fillStyle = '#e8e2ff';
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.arc(site.x + Math.cos(a) * site.radius * 0.72, site.y + Math.sin(a) * site.radius * 0.72, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (site.kind === 'derelict') {
    ctx.strokeStyle = '#ffd7de';
    ctx.lineWidth = 2;
    ctx.strokeRect(site.x - 14, site.y - 8, 28, 16);
    ctx.beginPath();
    ctx.moveTo(site.x - 14, site.y);
    ctx.lineTo(site.x - 26, site.y - 12);
    ctx.moveTo(site.x + 14, site.y);
    ctx.lineTo(site.x + 26, site.y + 10);
    ctx.stroke();
  }

  // Unscanned sites wear a question mark; scanned ones name their resource.
  if (!site.scanned) {
    label(ctx, site.x, site.y - site.radius - 22, site.name.toUpperCase(), '#e8eef7', 15);
    ctx.fillStyle = '#ffd166';
    ctx.font = `700 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', site.x, site.y + 1);
  } else {
    label(ctx, site.x, site.y - site.radius - 22, site.name.toUpperCase(), '#e8eef7', 15);
    const oreText = site.remaining > 0
      ? `${res.name} · ${Math.ceil(site.remaining)} left`
      : `${res.name} · mined out`;
    label(ctx, site.x, site.y - site.radius - 4, oreText, res.color, 13);
  }

  // Scan in progress: a shrinking ring and a progress arc.
  if (game.scan && game.scan.site === site) {
    const p = game.scan.progress;
    ctx.strokeStyle = '#7fd4ff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 18, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
    ctx.stroke();
    label(ctx, site.x, site.y + site.radius + 24, `SCANNING… ${Math.round(p * 100)}%`, '#7fd4ff', 14);
  }
  // Mining in progress: a small beam from the ship.
  if (game.miningSite === site) {
    ctx.strokeStyle = res.color;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(game.ship.x, game.ship.y);
    ctx.lineTo(site.x, site.y);
    ctx.stroke();
    ctx.setLineDash([]);
    label(ctx, site.x, site.y + site.radius + 24, `MINING ${res.name.toUpperCase()}…`, res.color, 14);
  }
}

function drawAsteroids(ctx, game) {
  for (const rock of game.world.asteroids) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = `rgb(${Math.round(120 * rock.shade)}, ${Math.round(116 * rock.shade)}, ${Math.round(110 * rock.shade)})`;
    ctx.beginPath();
    const points = 8;
    for (let i = 0; i < points; i += 1) {
      const a = (i / points) * Math.PI * 2;
      const r = rock.radius * (0.78 + 0.22 * Math.sin(i * 2.7 + rock.rot));
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(220, 220, 210, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

function drawNavBeacon(ctx, game) {
  if (!game.nav) return;
  const ship = game.ship;
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(game.nav.x, game.nav.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#7fd4ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(game.nav.x, game.nav.y, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(game.nav.x - 18, game.nav.y);
  ctx.lineTo(game.nav.x + 18, game.nav.y);
  ctx.moveTo(game.nav.x, game.nav.y - 18);
  ctx.lineTo(game.nav.x, game.nav.y + 18);
  ctx.stroke();
}

function drawScanPulse(ctx, game) {
  if (!game.scanPulse) return;
  const p = game.scanPulse;
  const radius = (1 - p.life) * 260 + 30;
  ctx.strokeStyle = `rgba(127, 212, 255, ${p.life * 0.8})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

function drawShip(ctx, game) {
  const ship = game.ship;
  if (ship.invulnerable > 0 && Math.floor(game.elapsed * 12) % 2 === 0) return; // blink while invulnerable
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  // Thruster flame.
  if (ship.thrusting) {
    const flameLen = ship.boosting ? 26 : 16;
    const flame = ctx.createLinearGradient(-12, 0, -12 - flameLen, 0);
    flame.addColorStop(0, '#ffd166');
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-11, -5);
    ctx.lineTo(-12 - flameLen, 0);
    ctx.lineTo(-11, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a swept survey ship silhouette.
  ctx.fillStyle = '#e8eef7';
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-6, -4);
  ctx.lineTo(-13, -4);
  ctx.lineTo(-13, 4);
  ctx.lineTo(-6, 4);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b6cb0';
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(2, -4);
  ctx.lineTo(2, 4);
  ctx.closePath();
  ctx.fill();
  // Survey dish on the flank.
  ctx.strokeStyle = '#7fd4ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-4, -8, 4, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function label(ctx, x, y, text, color, size) {
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(4, 8, 18, 0.85)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// ---- HUD -------------------------------------------------------------------

function drawHud(ctx, game) {
  const ship = game.ship;
  ctx.fillStyle = 'rgba(6, 10, 22, 0.72)';
  roundRect(ctx, 16, 14, 330, 208, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140, 175, 220, 0.4)';
  ctx.lineWidth = 1;
  roundRect(ctx, 16, 14, 330, 208, 10);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffd166';
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText(`${Math.round(game.banked)} cr`, 32, 48);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = `600 14px ${FONT}`;
  ctx.fillText(`banked  ·  goal ${MISSION.creditsTarget} cr`, 132, 46);

  ctx.fillStyle = '#dfe9f5';
  ctx.font = `600 16px ${FONT}`;
  const cargoText = game.cargoTotal > 0.5
    ? `Cargo ${Math.floor(game.cargoTotal)}/${MISSION.cargoCapacity}  ·  worth ${Math.round(cargoValue(game))} cr`
    : `Cargo empty  ·  hold ${MISSION.cargoCapacity}`;
  ctx.fillText(cargoText, 32, 76);
  ctx.fillStyle = '#8affc1';
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText(`Surveyed ${game.surveyed}/${MISSION.surveyTarget} sites`, 32, 100);

  bar(ctx, 32, 116, 298, 20, ship.fuel / SHIP.fuelMax, ship.fuel < 25 ? '#ff6b6b' : '#ffb347', `FUEL ${Math.round(ship.fuel)}`);
  bar(ctx, 32, 142, 298, 20, ship.hull / SHIP.hullMax, ship.hull < 30 ? '#ff6b6b' : '#7fd4ff', `HULL ${Math.round(ship.hull)}`);
  const left = timeLeft(game);
  const mm = Math.floor(left / 60);
  const ss = String(Math.floor(left % 60)).padStart(2, '0');
  ctx.fillStyle = left < 60 ? '#ff8fa3' : '#dfe9f5';
  ctx.font = `700 18px ${FONT}`;
  ctx.fillText(`TIME ${mm}:${ss} left`, 32, 190);
  ctx.fillStyle = '#9fb4cc';
  ctx.font = `600 14px ${FONT}`;
  ctx.fillText(`Objective: ${currentObjective(game)}`, 32, 212);
}

function drawLog(ctx, game) {
  const lines = game.log.slice(-7);
  const panelH = 34 + lines.length * 24;
  const y0 = 14;
  ctx.fillStyle = 'rgba(6, 10, 22, 0.72)';
  roundRect(ctx, VIEW.width - 486, y0, 470, panelH, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140, 175, 220, 0.4)';
  ctx.lineWidth = 1;
  roundRect(ctx, VIEW.width - 486, y0, 470, panelH, 10);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#7fd4ff';
  ctx.font = `700 14px ${FONT}`;
  ctx.fillText('▸ SHIP’S LOG', VIEW.width - 470, y0 + 22);
  ctx.font = `500 14px ${FONT}`;
  lines.forEach((entry, i) => {
    const t = Math.floor(entry.t);
    const stamp = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
    ctx.fillStyle = i === lines.length - 1 ? '#ffffff' : '#b9c8dc';
    const text = `${stamp}  ${entry.text}`;
    ctx.fillText(text.length > 60 ? `${text.slice(0, 59)}…` : text, VIEW.width - 470, y0 + 48 + i * 24);
  });
}

function drawMinimap(ctx, game) {
  const w = 210;
  const h = 152;
  const x0 = VIEW.width - w - 16;
  const y0 = VIEW.height - h - 16;
  ctx.fillStyle = 'rgba(6, 10, 22, 0.72)';
  roundRect(ctx, x0, y0, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140, 175, 220, 0.4)';
  ctx.lineWidth = 1;
  roundRect(ctx, x0, y0, w, h, 10);
  ctx.stroke();
  ctx.fillStyle = '#7fd4ff';
  ctx.font = `700 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('STAR CHART', x0 + 10, y0 + 17);

  const plot = (wx, wy) => [x0 + 8 + wx * (w - 16) / WORLD.width, y0 + 24 + wy * (h - 30) / WORLD.height];
  for (const site of game.world.sites) {
    const [px, py] = plot(site.x, site.y);
    ctx.fillStyle = site.scanned ? RESOURCES[site.resource].color : '#5a6b84';
    ctx.beginPath();
    ctx.arc(px, py, site.scanned ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (!site.scanned) {
      ctx.strokeStyle = '#8a97ad';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const [stx, sty] = plot(game.world.station.x, game.world.station.y);
  ctx.fillStyle = '#7fd4ff';
  ctx.fillRect(stx - 4, sty - 4, 8, 8);
  if (game.nav) {
    const [nx, ny] = plot(game.nav.x, game.nav.y);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(nx, ny, 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  const [shx, shy] = plot(game.ship.x, game.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(shx, shy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(shx, shy, 7, 0, Math.PI * 2);
  ctx.stroke();

  // The camera's current view, as a faint rectangle.
  ctx.strokeStyle = 'rgba(160, 190, 230, 0.35)';
  ctx.strokeRect(
    x0 + 8 + (game.cam.x / WORLD.width) * (w - 16),
    y0 + 24 + (game.cam.y / WORLD.height) * (h - 30),
    (VIEW.width / WORLD.width) * (w - 16),
    (VIEW.height / WORLD.height) * (h - 30),
  );
}

function drawHints(ctx, game) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(185, 200, 220, 0.9)';
  ctx.font = `600 14px ${FONT}`;
  ctx.fillText('WASD / arrows thrust · Shift boost · E scan · click a planet to fly there', 18, VIEW.height - 16);
}

// ---- screens -----------------------------------------------------------------

function overlay(ctx) {
  ctx.fillStyle = 'rgba(4, 7, 16, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawTitle(ctx, game) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#7fd4ff';
  ctx.font = `700 22px ${FONT}`;
  ctx.fillText('M E R I D I A N   S T A T I O N   P R E S E N T S', VIEW.width / 2, 168);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 84px ${FONT}`;
  ctx.fillText('STARLIGHT SURVEY', VIEW.width / 2, 262);
  ctx.fillStyle = '#ffd166';
  ctx.font = `600 24px ${FONT}`;
  ctx.fillText('Chart six worlds. Bring home the ore. Mind the rocks.', VIEW.width / 2, 312);

  ctx.fillStyle = '#dfe9f5';
  ctx.font = `500 19px ${FONT}`;
  const lines = [
    'Your survey ship leaves Meridian Station with a full tank and six worlds to chart.',
    'Fly close and press E to scan a planet — its ore is only worth hauling once you know it.',
    'Mine by holding station beside a scanned world, then dock home to sell the cargo.',
    'Bank 150 credits and chart all 6 sites before the 6-minute window closes.',
    'Asteroids hurt. An empty tank far from home ends the mission.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 372 + i * 32));

  ctx.fillStyle = '#8affc1';
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText('WASD / arrows — thrust      Shift — boost      E — scan      Click — set course', VIEW.width / 2, 566);
  const pulse = 0.6 + 0.4 * Math.sin((game.wall ?? 0) * 4 + 40);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText('— PRESS ENTER OR CLICK TO LAUNCH —', VIEW.width / 2, 626);
  ctx.globalAlpha = 1;
}

function drawEnd(ctx, game, won) {
  overlay(ctx);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = won ? '#8affc1' : '#ff8fa3';
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText(won ? 'CONTRACT COMPLETE' : 'MISSION FAILED', VIEW.width / 2, 240);
  ctx.fillStyle = '#dfe9f5';
  ctx.font = `600 24px ${FONT}`;
  const reason = won
    ? 'All six worlds charted. The ore is home. Meridian Station salutes you, Captain.'
    : game.failReason === 'hull'
      ? 'The survey ship broke apart among the asteroids.'
      : game.failReason === 'fuel'
        ? 'Out of fuel, adrift too far from Meridian Station to coast home.'
        : 'The mission window closed with the contract unfinished.';
  ctx.fillText(reason, VIEW.width / 2, 292);

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 30px ${FONT}`;
  ctx.fillText(`${Math.round(game.banked)} credits banked  ·  ${game.surveyed}/6 sites surveyed`, VIEW.width / 2, 372);
  ctx.fillStyle = '#b9c8dc';
  ctx.font = `500 20px ${FONT}`;
  const mins = Math.floor(game.elapsed / 60);
  const secs = String(Math.floor(game.elapsed % 60)).padStart(2, '0');
  ctx.fillText(
    `Time flown ${mins}:${secs}  ·  ${Math.round(game.stats.distance / 100) / 10} km charted  ·  ${Math.floor(game.stats.mined)} units mined  ·  ${game.stats.asteroidsHit} asteroid hits`,
    VIEW.width / 2, 414,
  );
  const pulse = 0.6 + 0.4 * Math.sin((game.wall ?? 0) * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText('— PRESS R TO FLY AGAIN —', VIEW.width / 2, 500);
  ctx.globalAlpha = 1;
}
