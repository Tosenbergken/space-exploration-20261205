// Render: everything drawn, from starfield to HUD, minimap, scan ring and screens.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, SCAN_RADIUS, FUEL_MAX, TIME_LIMIT, SECTORS, WIN_DISCOVERIES } from './config.js';

const MONO = '"Courier New", monospace';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function render(ctx, game, shots, now) {
  const { ship, stars } = game;
  const cam = {
    x: Math.max(VIEW_W / 2, Math.min(WORLD_W - VIEW_W / 2, ship.x)) - VIEW_W / 2,
    y: Math.max(VIEW_H / 2, Math.min(WORLD_H - VIEW_H / 2, ship.y)) - VIEW_H / 2,
  };

  ctx.fillStyle = '#04060e';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Stars (two parallax layers).
  for (const [layer, f] of [[stars.bg, 0.25], [stars.fg, 0.55]]) {
    ctx.fillStyle = f === 0.55 ? '#cfd8ea' : '#8fa0bd';
    for (const st of layer) {
      const sx = st.x * 1 - cam.x * f;
      const sy = st.y * 1 - cam.y * f;
      const px = ((sx % VIEW_W) + VIEW_W) % VIEW_W;
      const py = ((sy % VIEW_H) + VIEW_H) % VIEW_H;
      ctx.fillRect(px, py, st.r, st.r);
    }
  }

  if (game.state === 'title') { drawTitle(ctx, now); return; }

  // World-space: planets, gate, ship.
  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  // Sector bounds hint.
  ctx.strokeStyle = 'rgba(90,110,160,0.25)';
  ctx.strokeRect(0, 0, WORLD_W, WORLD_H);

  for (const p of game.planets) {
    // Glow.
    const g = ctx.createRadialGradient(p.x, p.y, p.r * 0.6, p.x, p.y, p.r * 2.2);
    g.addColorStop(0, p.color + '55');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    // Simple terminator shading for depth.
    const sh = ctx.createRadialGradient(p.x - p.r * 0.4, p.y - p.r * 0.4, p.r * 0.2, p.x, p.y, p.r);
    sh.addColorStop(0, 'rgba(255,255,255,0.18)');
    sh.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = sh;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();

    // Name label for discovered planets; "?" for unknown ones.
    ctx.font = `bold 14px ${MONO}`;
    ctx.textAlign = 'center';
    if (p.discovered) {
      ctx.fillStyle = '#e8f0ff';
      ctx.fillText(p.name, p.x, p.y + p.r + 18);
    } else {
      ctx.fillStyle = 'rgba(200,215,255,0.7)';
      ctx.fillText('?', p.x, p.y - p.r - 8);
    }

    // Scan ring around the current scan target.
    if (game.scanTarget === p && game.scan > 0) {
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 14, -Math.PI / 2, -Math.PI / 2 + game.scan * Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
  }

  // Jump gate.
  if (game.sector === 0) {
    const gate = game.gate;
    ctx.strokeStyle = game.gateUnlocked ? '#7dfdb0' : '#3a4660';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(gate.x, gate.y, 46, 0, Math.PI * 2); ctx.stroke();
    if (game.gateUnlocked) {
      ctx.strokeStyle = 'rgba(125,253,176,0.4)';
      ctx.beginPath(); ctx.arc(gate.x, gate.y, 46 + 8 * Math.sin(now / 300), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = game.gateUnlocked ? '#7dfdb0' : '#5a6a8a';
    ctx.font = `bold 13px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(game.gateUnlocked ? 'JUMP GATE (Space)' : 'JUMP GATE (locked)', gate.x, gate.y + 66);
    ctx.lineWidth = 1;
  }

  // Ship: a small drift-cruiser, pointing along its angle.
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.fillStyle = '#e6ecf7';
  ctx.beginPath();
  ctx.moveTo(16, 0); ctx.lineTo(-10, 9); ctx.lineTo(-6, 0); ctx.lineTo(-10, -9);
  ctx.closePath(); ctx.fill();
  if (ship.thrusting) {
    ctx.fillStyle = '#ff9d5c';
    ctx.beginPath();
    ctx.moveTo(-8, 4); ctx.lineTo(-20 - Math.random() * 8, 0); ctx.lineTo(-8, -4);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // Particles.
  shots.draw(ctx, cam);

  // Scan radius hint when a target is in range.
  if (game.scanTarget) {
    ctx.strokeStyle = 'rgba(103,232,249,0.35)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(ship.x - cam.x, ship.y - cam.y, SCAN_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawHud(ctx, game, now);
  drawMinimap(ctx, game);
  if (game.state === 'win' || game.state === 'lose') drawEnd(ctx, game);
}

function drawHud(ctx, game, now) {
  const pad = 16;
  ctx.textAlign = 'left';
  ctx.font = `bold 15px ${MONO}`;

  // Top-left panel: sector, fuel, time.
  roundRect(ctx, pad, pad, 300, 96, 8);
  ctx.fillStyle = 'rgba(8,14,28,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(103,232,249,0.4)';
  ctx.stroke();

  ctx.fillStyle = '#9fb6dd';
  ctx.fillText(game.sectorName, pad + 12, pad + 22);

  // Fuel bar.
  ctx.fillStyle = '#3a4660';
  ctx.fillRect(pad + 12, pad + 36, 220, 12);
  ctx.fillStyle = game.fuel > 25 ? '#67e8f9' : '#ff6b6b';
  ctx.fillRect(pad + 12, pad + 36, 220 * (game.fuel / FUEL_MAX), 12);
  ctx.fillStyle = '#dfe9fb';
  ctx.font = `13px ${MONO}`;
  ctx.fillText(`FUEL ${Math.ceil(game.fuel)}/${FUEL_MAX}`, pad + 12, pad + 64);

  const left = Math.max(0, TIME_LIMIT - game.time);
  ctx.fillStyle = left < 45 ? '#ff6b6b' : '#dfe9fb';
  const m = Math.floor(left / 60), s = Math.floor(left % 60);
  ctx.fillText(`O2 ${m}:${String(s).padStart(2, '0')}`, pad + 160, pad + 64);
  ctx.fillText(`SCANS ${game.discoveries}/${WIN_DISCOVERIES}`, pad + 12, pad + 84);

  // Discovery log (top-right, newest first).
  const lw = 360, lh = 22;
  const rows = Math.min(6, game.log.length);
  if (rows > 0) {
    const h = rows * lh + 16;
    roundRect(ctx, VIEW_W - lw - pad, pad, lw, h, 8);
    ctx.fillStyle = 'rgba(8,14,28,0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(103,232,249,0.4)';
    ctx.stroke();
    ctx.font = `13px ${MONO}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('DISCOVERY LOG', VIEW_W - lw - pad + 12, pad + 18);
    ctx.fillStyle = '#cfe0ff';
    for (let i = 0; i < rows; i++) {
      let text = game.log[i];
      if (text.length > 44) text = text.slice(0, 43) + '…';
      ctx.fillText(text, VIEW_W - lw - pad + 12, pad + 38 + i * lh);
    }
  }

  // Scan prompt + progress ring near the ship (world coords converted here).
  if (game.scanTarget && game.scan > 0) {
    ctx.font = `bold 14px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#67e8f9';
    ctx.fillText(`SCANNING ${game.scanTarget.name} ${Math.round(game.scan * 100)}%`, VIEW_W / 2, VIEW_H - 26);
  } else if (game.scanTarget) {
    ctx.font = `bold 14px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9fb6dd';
    ctx.fillText(`HOLD S TO SCAN ${game.scanTarget.name}`, VIEW_W / 2, VIEW_H - 26);
  }
}

const MAP_W = 190;
function drawMinimap(ctx, game) {
  const pad = 16;
  const scale = MAP_W / WORLD_W;
  const mh = WORLD_H * scale;
  const x0 = pad, y0 = VIEW_H - mh - pad;
  roundRect(ctx, x0 - 4, y0 - 4, MAP_W + 8, mh + 8, 6);
  ctx.fillStyle = 'rgba(8,14,28,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(103,232,249,0.4)';
  ctx.stroke();
  ctx.font = `bold 11px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('MAP', x0, y0 - 8);

  for (const p of game.planets) {
    ctx.fillStyle = p.discovered ? p.color : '#3a4660';
    ctx.beginPath();
    ctx.arc(x0 + p.x * scale, y0 + p.y * scale, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (game.sector === 0) {
    ctx.fillStyle = game.gateUnlocked ? '#7dfdb0' : '#2a3550';
    ctx.fillRect(x0 + game.gate.x * scale - 2, y0 + game.gate.y * scale - 2, 5, 5);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x0 + game.ship.x * scale, y0 + game.ship.y * scale, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawTitle(ctx, now) {
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8f0ff';
  ctx.font = `bold 64px ${MONO}`;
  ctx.fillText('STAR DRIFT', VIEW_W / 2, 280);
  ctx.font = `16px ${MONO}`;
  ctx.fillStyle = '#8fa0bd';
  ctx.fillText('an original exploration voyage across the Aurelian Reach', VIEW_W / 2, 320);

  ctx.font = `bold 18px ${MONO}`;
  ctx.fillStyle = '#67e8f9';
  ctx.fillText('W A D  or arrows: thrust   |   hold S: scan planets   |   Space: jump gate', VIEW_W / 2, 420);
  ctx.fillText('Scan planets for fuel and lore. ' + WIN_DISCOVERIES + ' discoveries wins the run.', VIEW_W / 2, 450);
  ctx.fillText('Fuel or oxygen out ends the drift.', VIEW_W / 2, 476);

  if (Math.floor(now / 600) % 2 === 0) {
    ctx.font = `bold 22px ${MONO}`;
    ctx.fillStyle = '#e8f0ff';
    ctx.fillText('PRESS SPACE OR ENTER TO LAUNCH', VIEW_W / 2, 560);
  }
}

function drawEnd(ctx, game) {
  ctx.fillStyle = 'rgba(4,6,14,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  const win = game.state === 'win';
  ctx.font = `bold 56px ${MONO}`;
  ctx.fillStyle = win ? '#7dfdb0' : '#ff6b6b';
  ctx.fillText(win ? 'SECTOR CHARTED' : 'DRIFT LOST', VIEW_W / 2, 340);
  ctx.font = `17px ${MONO}`;
  ctx.fillStyle = '#dfe9fb';
  const lines = win
    ? [`All ${WIN_DISCOVERIES} discoveries complete with ${Math.ceil(game.fuel)} fuel to spare.`,
       'The Reach and the Expanse now carry your ship\u2019s name.']
    : [game.time >= TIME_LIMIT ? 'Oxygen ran out before the survey finished.' : 'Fuel exhausted mid-drift.',
       `Discoveries logged: ${game.discoveries}.`];
  lines.forEach((l, i) => ctx.fillText(l, VIEW_W / 2, 400 + i * 28));
  if (Math.floor(performance.now() / 600) % 2 === 0) {
    ctx.font = `bold 20px ${MONO}`;
    ctx.fillStyle = '#e8f0ff';
    ctx.fillText('PRESS SPACE OR ENTER TO FLY AGAIN', VIEW_W / 2, 500);
  }
}
