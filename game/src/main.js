// Comet Courier — the game itself: state machine (title / play / over), the frame loop,
// movement, catching, delivery, combo scoring, lives, waves and the restart.
// Screenshot states come from shots.js (?shot=start|play|wave|end) and render frozen.
import { BEST_KEY, COLOURS, DOCKS, LIVES_START, SCORING, SKIFF, VIEW, WAVES } from './config.js';
import { createAudio } from './audio.js';
import { createInput, dockAtPoint } from './input.js';
import { makeMeteor, meteorHitsSkiff, meteorNearMiss, updateMeteor } from './meteors.js';
import { catchResult, rollSpawn, updateParcel } from './parcels.js';
import { applyPowerup, makePowerup, updatePowerup } from './powerups.js';
import { buildShotState } from './shots.js';
import { createWind, updateWind, waveMeteorChance, waveParcelQuota, waveSpawnGap } from './waves.js';
import { render } from './render.js';
import { makeRng, chance } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
}
fitCanvas();

const input = createInput(canvas);
const audio = createAudio();
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const rng = makeRng(20261201 + (shotName ? shotName.length : 0));

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Private mode or blocked storage: best score just does not persist.
  }
}

function freshState() {
  return {
    mode: 'title',
    score: 0,
    best: loadBest(),
    lives: LIVES_START,
    wave: 1,
    combo: 0,
    comboColour: null,
    multiplier: 1,
    hold: [],
    holdBonus: 0,
    shield: false,
    magnetTimer: 0,
    slowTimer: 0,
    parcels: [],
    meteors: [],
    powerups: [],
    popups: [],
    particles: [],
    banner: null,
    wind: createWind(rng),
    skiff: { x: VIEW.width / 2, y: SKIFF.yHome, width: SKIFF.width, height: SKIFF.height, tilt: 0, flash: 0 },
    spawnTimer: 0.6,
    powerupTimer: WAVES.powerupGap,
    spawned: 0,
    resolved: 0,
    paused: false,
    muted: false,
    frozen: false,
    finalScore: 0,
  };
}

let state = shotName ? buildShotState(shotName) : freshState();

// Tiny read-only debug handle for automated play-testing (drives nothing itself).
window.__cc = {
  state: () => ({
    mode: state.mode,
    score: state.score,
    lives: state.lives,
    wave: state.wave,
    hold: state.hold.map((p) => p.colour),
    parcels: state.parcels.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), colour: p.colour })),
    skiffX: Math.round(state.skiff.x),
    skiffY: Math.round(state.skiff.y),
  }),
};

function addPopup(x, y, text, colour) {
  state.popups.push({ x, y, text, colour, life: 1.4, maxLife: 1.4 });
}

function burst(x, y, colour, count, speed = 160) {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const v = speed * (0.4 + rng() * 0.8);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      size: 2 + rng() * 3,
      colour,
      life: 0.5 + rng() * 0.4,
      maxLife: 0.9,
      kind: 'spark',
    });
  }
}

function startWave(wave) {
  state.wave = wave;
  state.spawned = 0;
  state.resolved = 0;
  state.spawnTimer = 0.5;
  state.holdBonus = 0;
  state.banner = { text: `WAVE ${wave}`, sub: wave === 1 ? 'Catch parcels — deliver them to the matching dock' : 'Faster falls — denser skies', timer: 2.2, max: 2.2 };
  audio.wave();
}

function startGame() {
  const best = state.best;
  state = freshState();
  state.best = best;
  state.mode = 'play';
  audio.unlock();
  audio.click();
  startWave(1);
  statusEl.textContent = 'Game started. Catch parcels and deliver them to the matching dock.';
}

function endGame() {
  state.mode = 'over';
  state.finalScore = state.score;
  if (state.score > state.best) {
    state.best = state.score;
    saveBest(state.best);
  }
  audio.gameover();
  statusEl.textContent = `Game over. Final score ${state.finalScore}.`;
}

function loseLife(x, y, reason) {
  if (state.shield) {
    state.shield = false;
    addPopup(state.skiff.x, state.skiff.y - 80, 'SHIELD SAVED YOU', COLOURS.shield);
    burst(x, y, COLOURS.shield, 14);
    audio.powerup();
    return;
  }
  state.lives -= 1;
  state.skiff.flash = 0.5;
  state.combo = 0;
  state.comboColour = null;
  state.multiplier = 1;
  addPopup(x, y, reason, COLOURS.meteor);
  burst(x, y, COLOURS.meteor, 22, 220);
  audio.hit();
  if (state.lives <= 0) endGame();
}

function deliver(colour) {
  if (state.mode !== 'play' || state.paused) return;
  const held = state.hold.filter((p) => p.colour === colour);
  if (held.length === 0) return;
  const dock = DOCKS.find((d) => d.colour === colour);
  const dockX = dock.side === 'left' ? 70 : VIEW.width - 70;
  if (Math.abs(state.skiff.x - dockX) > 190 || Math.abs(state.skiff.y - dock.y) > 110) return;
  // Same colour as the last delivery extends the streak; anything else restarts it.
  if (state.comboColour === colour) state.combo += held.length;
  else { state.combo = held.length; state.comboColour = colour; }
  state.multiplier = Math.min(SCORING.comboCap, 1 + (state.combo - 1) * SCORING.comboStep);
  let gained = 0;
  for (const p of held) {
    const base = p.golden ? SCORING.golden : SCORING.deliver;
    gained += Math.round(base * state.multiplier);
  }
  state.score += gained;
  state.resolved += held.length;
  state.hold = state.hold.filter((p) => p.colour !== colour);
  const dx = dock.side === 'left' ? 70 : VIEW.width - 70;
  addPopup(dx, dock.y - 70, `+${gained}  x${state.multiplier.toFixed(1)}`, COLOURS[colour]);
  burst(dx, dock.y, COLOURS[colour], 16);
  if (held.some((p) => p.golden)) audio.golden();
  else audio.deliver();
}

function tryDeliverAtPoint(x, y) {
  const colour = dockAtPoint(DOCKS, x, y);
  if (colour) deliver(colour);
}

function updateSkiff(dt) {
  const s = state.skiff;
  let vx = 0;
  let vy = 0;
  if (input.left) vx -= 1;
  if (input.right) vx += 1;
  if (input.up) vy -= 1;
  if (input.down) vy += 1;
  const keyboard = vx !== 0 || vy !== 0;
  if (keyboard) {
    const len = Math.hypot(vx, vy) || 1;
    s.x += (vx / len) * SKIFF.speed * dt;
    s.y += (vy / len) * SKIFF.speed * dt;
    input.mouseActive = false;
  } else if (input.mouseActive) {
    // Mouse steering: ease toward the pointer, quick enough to feel instant.
    const k = Math.min(1, SKIFF.mouseSpeed * dt);
    s.x += (input.mouseX - s.x) * k;
    s.y += (input.mouseY - s.y) * k;
  }
  s.x = Math.max(60, Math.min(VIEW.width - 60, s.x));
  s.y = Math.max(120, Math.min(VIEW.height - 40, s.y));
  const targetTilt = keyboard ? vx * 0.12 : (input.mouseActive ? Math.max(-0.14, Math.min(0.14, (input.mouseX - s.x) * 0.0012)) : 0);
  s.tilt += (targetTilt - s.tilt) * Math.min(1, dt * 10);
  if (s.flash > 0) s.flash -= dt;
}

function updatePlay(dt) {
  const slowFactor = state.slowTimer > 0 ? 0.5 : 1;
  if (state.magnetTimer > 0) state.magnetTimer -= dt;
  if (state.slowTimer > 0) state.slowTimer -= dt;
  if (state.banner) {
    state.banner.timer -= dt;
    if (state.banner.timer <= 0) state.banner = null;
  }

  updateWind(state.wind, rng, dt);
  updateSkiff(dt);

  // Spawning: parcels up to the wave quota, meteors mixed in.
  const quota = waveParcelQuota(state.wave);
  state.spawnTimer -= dt;
  if (state.spawned < quota && state.spawnTimer <= 0) {
    state.spawnTimer = waveSpawnGap(state.wave) * (0.8 + rng() * 0.4);
    if (chance(rng, waveMeteorChance(state.wave))) {
      state.meteors.push(makeMeteor(rng, state.wave));
    } else {
      state.parcels.push(rollSpawn(rng, state.wave));
      state.spawned += 1;
    }
  }
  state.powerupTimer -= dt;
  if (state.powerupTimer <= 0) {
    state.powerupTimer = WAVES.powerupGap * (0.8 + rng() * 0.5);
    state.powerups.push(makePowerup(rng));
  }

  // Parcels: fall, catch, or hit the ground (a dropped parcel costs a life).
  const holdMax = SKIFF.holdMax + state.holdBonus;
  for (const p of state.parcels) {
    updateParcel(p, dt, state.wind.force, state.magnetTimer > 0, state.skiff, slowFactor);
    const result = catchResult(p, state.skiff);
    if (result && state.hold.length < holdMax) {
      p.caught = true;
      state.hold.push({ colour: p.colour, golden: p.golden });
      if (result === 'perfect') {
        state.score += SCORING.perfectCatch;
        addPopup(p.x, p.y - 30, `PERFECT +${SCORING.perfectCatch}`, COLOURS.gold);
        audio.perfect();
      } else {
        audio.catch();
      }
      burst(p.x, p.y, COLOURS[p.colour], 8, 120);
    }
  }
  const dropped = state.parcels.filter((p) => !p.caught && p.y > VIEW.height + 30);
  for (const p of dropped) {
    state.resolved += 1;
    loseLife(p.x, VIEW.height - 30, 'DROPPED!');
  }
  state.parcels = state.parcels.filter((p) => !p.caught && p.y <= VIEW.height + 30);

  // Power-ups: same catch test, different reward.
  for (const p of state.powerups) {
    updatePowerup(p, dt, state.wind.force, slowFactor);
    if (catchResult(p, state.skiff)) {
      p.caught = true;
      const label = applyPowerup(state, p.type);
      addPopup(p.x, p.y - 30, label, COLOURS[p.type === 'hold' ? 'hold' : p.type]);
      burst(p.x, p.y, COLOURS[p.type === 'hold' ? 'hold' : p.type], 12, 140);
      audio.powerup();
    }
  }
  state.powerups = state.powerups.filter((p) => !p.caught && p.y <= VIEW.height + 30);

  // Meteors: hit, near-miss, or harmlessly past.
  for (const m of state.meteors) {
    updateMeteor(m, dt, state.wind.force, slowFactor);
    if (meteorHitsSkiff(m, state.skiff)) {
      m.hit = true;
      loseLife(m.x, m.y, 'METEOR HIT!');
    } else if (meteorNearMiss(m, state.skiff)) {
      state.score += SCORING.nearMiss;
      addPopup(m.x, m.y - 30, `NEAR MISS +${SCORING.nearMiss}`, COLOURS.meteor);
      audio.nearMiss();
    }
  }
  state.meteors = state.meteors.filter((m) => !m.hit && m.y <= VIEW.height + 40);

  // Popups and particles.
  for (const p of state.popups) p.life -= dt;
  state.popups = state.popups.filter((p) => p.life > 0);
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 60 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  // Delivery: Space, or a click on a dock.
  if (input.mouseClicked) {
    tryDeliverAtPoint(input.mouseX, input.mouseY);
    input.mouseClicked = false;
  }

  // Wave complete once the whole quota is resolved.
  if (state.spawned >= quota && state.resolved >= quota && state.parcels.length === 0) {
    const bonus = SCORING.waveBonus * state.wave;
    state.score += bonus;
    addPopup(VIEW.width / 2, 420, `WAVE BONUS +${bonus}`, COLOURS.gold);
    startWave(state.wave + 1);
  }

  if (state.mode === 'play') audio.bassTick(dt);
}

function handleKeys() {
  if (input.pressed.has('KeyM')) {
    state.muted = audio.toggleMute();
  }
  if (input.pressed.has('KeyR')) {
    if (state.mode !== 'title') startGame();
  }
  if (input.pressed.has('KeyP')) {
    if (state.mode === 'play') {
      state.paused = !state.paused;
      audio.click();
    }
  }
  if (input.pressed.has('Enter') || input.pressed.has('Space')) {
    if (state.mode === 'title') startGame();
    else if (state.mode === 'over') startGame();
    else if (state.mode === 'play' && !state.paused) {
      // Space beside a matching dock delivers everything of that colour.
      const dock = DOCKS.find((d) => state.hold.some((p) => p.colour === d.colour)
        && Math.abs(state.skiff.x - (d.side === 'left' ? 70 : VIEW.width - 70)) < 190
        && Math.abs(state.skiff.y - d.y) < 110);
      if (dock) deliver(dock.colour);
    }
  }
  if (input.mouseClicked && state.mode === 'title') {
    startGame();
  }
  if (input.mouseClicked && state.mode === 'over') {
    // Clicking anywhere on the game-over screen restarts, unless it was a dock click.
    if (state.mode === 'over') startGame();
  }
  input.pressed.clear();
  if (state.mode !== 'play' || state.paused) input.mouseClicked = false;
}

let last = performance.now();
let time = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  if (!state.frozen) {
    handleKeys();
    if (state.mode === 'play' && !state.paused) updatePlay(dt);
    else if (state.mode === 'title' && input.mouseClicked) input.mouseClicked = false;
  }
  render(ctx, state, time);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
