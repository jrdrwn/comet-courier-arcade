// Comet Courier — every pixel the game draws: night sky, docks, skiff, parcels,
// meteors, power-ups, particles, HUD, banners and the title / pause / game-over screens.
// Flat bold colours on deep navy, glow via shadowBlur kept small for speed.
import { COLOURS, DOCKS, LIVES_START, SKIFF, VIEW } from './config.js';

let stars = null;

function makeStars() {
  const list = [];
  let seed = 1234567;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 110; i++) {
    list.push({
      x: rnd() * VIEW.width,
      y: rnd() * 620,
      r: 0.6 + rnd() * 1.6,
      tw: rnd() * Math.PI * 2,
      speed: 0.4 + rnd() * 1.4,
    });
  }
  return list;
}

function colourHex(colour) {
  return COLOURS[colour] || COLOURS.gold;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, time) {
  if (!stars) stars = makeStars();
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, COLOURS.skyTop);
  grad.addColorStop(1, COLOURS.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Moon.
  ctx.fillStyle = '#f5edd0';
  ctx.beginPath();
  ctx.arc(1120, 84, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2d5a8';
  ctx.beginPath();
  ctx.arc(1108, 76, 8, 0, Math.PI * 2);
  ctx.arc(1132, 94, 5, 0, Math.PI * 2);
  ctx.fill();
  // Twinkling stars.
  for (const s of stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(time * s.speed + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // Distant skyline silhouette.
  ctx.fillStyle = '#0b1230';
  ctx.fillRect(0, 640, VIEW.width, 80);
  ctx.fillStyle = '#0e1738';
  const buildings = [60, 130, 210, 320, 430, 540, 700, 830, 950, 1060, 1180];
  for (let i = 0; i < buildings.length; i++) {
    const bw = 46 + (i % 3) * 18;
    const bh = 26 + ((i * 37) % 42);
    ctx.fillRect(buildings[i], 640 - bh, bw, bh);
  }
  // Ground line.
  ctx.fillStyle = '#1d2c5e';
  ctx.fillRect(0, 676, VIEW.width, 4);
}

function drawDock(ctx, dock, state, time) {
  const x = dock.side === 'left' ? 0 : VIEW.width - 46;
  const hex = colourHex(dock.colour);
  const near = state.mode === 'play' && state.hold.some((p) => p.colour === dock.colour)
    && Math.abs(state.skiff.x - (dock.side === 'left' ? 70 : VIEW.width - 70)) < 190
    && Math.abs(state.skiff.y - dock.y) < 110;
  const pulse = near ? 0.75 + 0.25 * Math.sin(time * 8) : 0.55 + 0.1 * Math.sin(time * 2 + dock.y);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.shadowColor = hex;
  ctx.shadowBlur = near ? 26 : 12;
  ctx.fillStyle = hex;
  roundRect(ctx, x, dock.y - 52, 46, 104, 8);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#0a1030';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.translate(x + 23, dock.y);
  ctx.rotate(dock.side === 'left' ? -Math.PI / 2 : Math.PI / 2);
  ctx.fillText(dock.colour.toUpperCase(), 0, 0);
  ctx.restore();
  if (near) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = dock.side === 'left' ? 'left' : 'right';
    ctx.fillText('SPACE!', dock.side === 'left' ? 56 : VIEW.width - 56, dock.y);
  }
}

function drawParcel(ctx, p) {
  const hex = colourHex(p.colour);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.shadowColor = hex;
  ctx.shadowBlur = 14;
  ctx.fillStyle = hex;
  if (p.golden) {
    // Golden comet: a star with a tail.
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = hex;
    ctx.beginPath();
    ctx.moveTo(-52, 6);
    ctx.lineTo(-8, -4);
    ctx.lineTo(-8, 16);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    drawStar(ctx, 0, 0, 5, p.size + 6, p.size * 0.42);
  } else {
    roundRect(ctx, -p.size / 2, -p.size / 2, p.size, p.size, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(10,16,48,0.85)';
    ctx.fillRect(-p.size / 2, -4, p.size, 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.colour[0].toUpperCase(), 0, 1);
  }
  ctx.restore();
}

function drawStar(ctx, cx, cy, points, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawMeteor(ctx, m) {
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.angle);
  ctx.shadowColor = COLOURS.meteor;
  ctx.shadowBlur = 12;
  ctx.fillStyle = COLOURS.meteorCore;
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const r = m.size * (0.8 + ((i * 37) % 10) / 40);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLOURS.meteor;
  ctx.beginPath();
  ctx.arc(-m.size * 0.25, -m.size * 0.2, m.size * 0.32, 0, Math.PI * 2);
  ctx.arc(m.size * 0.3, m.size * 0.25, m.size * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const POWERUP_LABELS = { shield: 'SH', magnet: 'MG', slow: 'SL', hold: 'H+' };

function drawPowerup(ctx, p, time) {
  const hex = colourHex(p.type === 'hold' ? 'hold' : p.type);
  const bob = Math.sin(p.pulse * 4) * 3;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.rotate(p.angle * 0.4);
  ctx.shadowColor = hex;
  ctx.shadowBlur = 16;
  ctx.fillStyle = hex;
  ctx.beginPath();
  ctx.arc(0, 0, p.size, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a1030';
  ctx.beginPath();
  ctx.arc(0, 0, p.size - 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hex;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(POWERUP_LABELS[p.type], 0, 1);
  ctx.restore();
}

function drawSkiff(ctx, skiff, state, time) {
  ctx.save();
  ctx.translate(skiff.x, skiff.y);
  ctx.rotate(skiff.tilt);
  if (state.shield) {
    ctx.globalAlpha = 0.5 + 0.2 * Math.sin(time * 6);
    ctx.strokeStyle = COLOURS.shield;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -4, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  const flash = skiff.flash > 0;
  ctx.shadowColor = flash ? '#ff5a4e' : COLOURS.skiffTrim;
  ctx.shadowBlur = 12;
  // Hull.
  ctx.fillStyle = flash ? '#ff8a7a' : COLOURS.skiff;
  ctx.beginPath();
  ctx.moveTo(-SKIFF.width / 2, -6);
  ctx.lineTo(-SKIFF.width / 2 + 14, -22);
  ctx.lineTo(SKIFF.width / 2 - 14, -22);
  ctx.lineTo(SKIFF.width / 2, -6);
  ctx.lineTo(SKIFF.width / 2 - 10, 10);
  ctx.lineTo(-SKIFF.width / 2 + 10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  // Cockpit.
  ctx.fillStyle = '#2ee6c8';
  ctx.beginPath();
  ctx.arc(0, -18, 9, 0, Math.PI * 2);
  ctx.fill();
  // Trim stripe.
  ctx.fillStyle = COLOURS.skiffTrim;
  ctx.fillRect(-SKIFF.width / 2 + 8, -2, SKIFF.width - 16, 4);
  // Engine glow.
  const flicker = 0.7 + 0.3 * Math.sin(time * 20);
  ctx.globalAlpha = flicker;
  ctx.fillStyle = '#ffb02e';
  ctx.beginPath();
  ctx.moveTo(-18, 10);
  ctx.lineTo(0, 26 + flicker * 6);
  ctx.lineTo(18, 10);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
  // Hold slots above the skiff: parcels already caught.
  const holdMax = SKIFF.holdMax + state.holdBonus;
  const slotW = 30;
  const totalW = holdMax * slotW + (holdMax - 1) * 6;
  let sx = skiff.x - totalW / 2;
  const sy = skiff.y - 62;
  for (let i = 0; i < holdMax; i++) {
    ctx.fillStyle = 'rgba(244,247,255,0.14)';
    roundRect(ctx, sx, sy, slotW, slotW, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244,247,255,0.45)';
    ctx.lineWidth = 1.5;
    roundRect(ctx, sx, sy, slotW, slotW, 6);
    ctx.stroke();
    if (state.hold[i]) {
      ctx.fillStyle = colourHex(state.hold[i].colour);
      ctx.shadowColor = colourHex(state.hold[i].colour);
      ctx.shadowBlur = 8;
      roundRect(ctx, sx + 4, sy + 4, slotW - 8, slotW - 8, 4);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    sx += slotW + 6;
  }
}

function drawPopups(ctx, popups) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of popups) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = p.colour;
    ctx.fillText(p.text, p.x, p.y - (1 - a) * 24);
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = p.kind === 'star' ? a * 0.8 : a;
    ctx.fillStyle = p.colour;
    if (p.kind === 'spark') {
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawLeaves(ctx, leaves) {
  for (const leaf of leaves) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.angle);
    ctx.globalAlpha = Math.max(0, Math.min(1, leaf.life));
    ctx.fillStyle = '#7dff8a';
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.size, leaf.size * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawSkiffIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = COLOURS.skiff;
  ctx.beginPath();
  ctx.moveTo(-24, -3);
  ctx.lineTo(-17, -11);
  ctx.lineTo(17, -11);
  ctx.lineTo(24, -3);
  ctx.lineTo(19, 5);
  ctx.lineTo(-19, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2ee6c8';
  ctx.beginPath();
  ctx.arc(0, -9, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state) {
  // Score, big at the top centre.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = COLOURS.dimText;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('SCORE', VIEW.width / 2, 12);
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(String(state.score), VIEW.width / 2, 26);
  // Combo under the score.
  if (state.combo >= 2) {
    ctx.fillStyle = colourHex(state.comboColour || 'gold');
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`COMBO x${state.multiplier.toFixed(1)}  ·  ${state.combo} ${state.comboColour} in a row`, VIEW.width / 2, 72);
  }
  // Lives as skiff icons, top-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLOURS.dimText;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('LIVES', 20, 12);
  for (let i = 0; i < LIVES_START; i++) {
    if (i < state.lives) drawSkiffIcon(ctx, 44 + i * 52, 44, 1);
    else {
      ctx.globalAlpha = 0.25;
      drawSkiffIcon(ctx, 44 + i * 52, 44, 1);
      ctx.globalAlpha = 1;
    }
  }
  // Wave number, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLOURS.dimText;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('WAVE', VIEW.width - 20, 12);
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(String(state.wave), VIEW.width - 20, 26);
  // Active power-up timers, under the wave.
  let ty = 76;
  ctx.font = 'bold 15px system-ui, sans-serif';
  if (state.shield) { ctx.fillStyle = COLOURS.shield; ctx.fillText('SHIELD', VIEW.width - 20, ty); ty += 22; }
  if (state.magnetTimer > 0) { ctx.fillStyle = COLOURS.magnet; ctx.fillText(`MAGNET ${Math.ceil(state.magnetTimer)}s`, VIEW.width - 20, ty); ty += 22; }
  if (state.slowTimer > 0) { ctx.fillStyle = COLOURS.slow; ctx.fillText(`SLOW ${Math.ceil(state.slowTimer)}s`, VIEW.width - 20, ty); ty += 22; }
  // Wind indicator.
  if (state.wind.gusting || Math.abs(state.wind.force) > 20) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7dff8a';
    ctx.font = 'bold 16px system-ui, sans-serif';
    const dir = state.wind.force > 0 ? '>>>' : '<<<';
    ctx.fillText(`WIND ${dir}`, VIEW.width / 2, 100);
  }
  // Mute hint, bottom-right, small.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(159,176,216,0.7)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('P pause · M mute · R restart', VIEW.width - 14, VIEW.height - 22);
}

function drawBanner(ctx, banner) {
  const a = Math.min(1, banner.timer / 0.4, (banner.max - banner.timer) / 0.2 + 0.4);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.shadowColor = COLOURS.gold;
  ctx.shadowBlur = 24;
  ctx.fillText(banner.text, VIEW.width / 2, 300);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(banner.sub, VIEW.width / 2, 350);
  ctx.restore();
}

function drawTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(6,10,28,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.shadowColor = COLOURS.gold;
  ctx.shadowBlur = 30;
  ctx.fillText('COMET COURIER', VIEW.width / 2, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Catch the falling star-parcels. Deliver them to the matching dock.', VIEW.width / 2, 240);
  const lines = [
    ['AMBER', COLOURS.amber, '  dock on the left'],
    ['TEAL', COLOURS.teal, '  dock on the right'],
    ['VIOLET', COLOURS.violet, '  dock on the left, low'],
  ];
  ctx.font = 'bold 19px system-ui, sans-serif';
  let y = 292;
  for (const [name, hex, rest] of lines) {
    ctx.fillStyle = hex;
    ctx.fillText(name + rest, VIEW.width / 2, y);
    y += 30;
  }
  ctx.fillStyle = COLOURS.text;
  ctx.font = '19px system-ui, sans-serif';
  const howto = [
    'Move: Arrow keys / A D / W S — or follow the mouse',
    'Deliver: press SPACE (or click the dock) beside a matching dock',
    'Hold max 3 parcels — same-colour streaks build your combo',
    'Gold comets are worth 5x · Meteors and dropped parcels cost a life',
    'Wind gusts push parcels sideways — watch the leaves',
  ];
  y += 18;
  for (const line of howto) {
    ctx.fillText(line, VIEW.width / 2, y);
    y += 28;
  }
  const blink = 0.6 + 0.4 * Math.sin(time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Press ENTER or SPACE to launch  ·  3 lives', VIEW.width / 2, 600);
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLOURS.dimText;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`Best score: ${state.best}`, VIEW.width / 2, 648);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6,10,28,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 330);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('P to resume · R to restart', VIEW.width / 2, 390);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(6,10,28,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLOURS.meteor;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('ROUTE OVER', VIEW.width / 2, 200);
  ctx.fillStyle = COLOURS.dimText;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 290);
  ctx.fillStyle = COLOURS.text;
  ctx.font = 'bold 88px system-ui, sans-serif';
  ctx.fillText(String(state.finalScore), VIEW.width / 2, 360);
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 24px system-ui, sans-serif';
  const isBest = state.finalScore >= state.best && state.finalScore > 0;
  ctx.fillText(isBest ? 'NEW BEST!' : `Best score: ${state.best}`, VIEW.width / 2, 440);
  ctx.fillStyle = COLOURS.text;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`You reached wave ${state.wave} · ${state.combo} best combo streak`, VIEW.width / 2, 486);
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Press R to fly again', VIEW.width / 2, 556);
}

export function render(ctx, state, time) {
  drawSky(ctx, time);
  for (const dock of DOCKS) drawDock(ctx, dock, state, time);
  drawLeaves(ctx, state.wind.leaves);
  for (const p of state.parcels) drawParcel(ctx, p);
  for (const m of state.meteors) drawMeteor(ctx, m);
  for (const p of state.powerups) drawPowerup(ctx, p, time);
  drawParticles(ctx, state.particles);
  if (state.mode !== 'title') drawSkiff(ctx, state.skiff, state, time);
  drawPopups(ctx, state.popups);
  if (state.mode === 'play' || state.mode === 'over') drawHud(ctx, state);
  if (state.banner) drawBanner(ctx, state.banner);
  if (state.mode === 'title') drawTitle(ctx, state, time);
  if (state.mode === 'play' && state.paused) drawPaused(ctx);
  if (state.mode === 'over') drawGameOver(ctx, state);
}
