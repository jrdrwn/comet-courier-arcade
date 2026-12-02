// Comet Courier — deterministic screenshot states (?shot=start|play|wave|end, fixed seed).
// Each preset builds a frozen game state that renders exactly what shots.json names,
// so screenshots are reproducible run after run.
import { makeParcel } from './parcels.js';
import { makeMeteor } from './meteors.js';
import { makePowerup } from './powerups.js';
import { makeRng, range } from './random.js';

function baseState() {
  return {
    mode: 'play',
    score: 0,
    best: 3120,
    lives: 3,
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
    wind: { force: 0, target: 0, timer: 8, gusting: false, gustTimer: 0, leaves: [] },
    skiff: { x: 640, y: 640, width: 96, height: 34, tilt: 0, flash: 0 },
    spawnTimer: 1,
    powerupTimer: 9,
    spawned: 0,
    resolved: 0,
    paused: false,
    muted: false,
    frozen: true,
    finalScore: 0,
  };
}

function addPopup(state, x, y, text, colour) {
  state.popups.push({ x, y, text, colour, life: 1.4, maxLife: 1.4 });
}

export function buildShotState(shot) {
  const rng = makeRng(20261201);
  const state = baseState();

  if (shot === 'start') {
    state.mode = 'title';
    state.frozen = true;
    return state;
  }

  if (shot === 'end') {
    state.mode = 'over';
    state.finalScore = 2840;
    state.score = 2840;
    state.wave = 5;
    state.lives = 0;
    state.combo = 4;
    state.comboColour = 'amber';
    state.multiplier = 2.5;
    return state;
  }

  if (shot === 'wave') {
    state.mode = 'play';
    state.score = 1980;
    state.wave = 4;
    state.lives = 2;
    state.combo = 3;
    state.comboColour = 'teal';
    state.multiplier = 2;
    state.banner = { text: 'WAVE 4', sub: 'Faster falls — denser skies', timer: 2.2, max: 2.2 };
    state.hold = [{ colour: 'teal' }, { colour: 'amber' }];
    const p1 = makeParcel(rng, 4); p1.x = 300; p1.y = 210;
    const p2 = makeParcel(rng, 4); p2.x = 760; p2.y = 120; p2.colour = 'violet';
    const p3 = makeParcel(rng, 4, true); p3.x = 980; p3.y = 260;
    state.parcels = [p1, p2, p3];
    const m1 = makeMeteor(rng, 4); m1.x = 1080; m1.y = 440;
    state.meteors = [m1];
    state.skiff.x = 560;
    addPopup(state, 560, 560, '+200', '#2ee6c8');
    return state;
  }

  // Default: 'play' — a busy mid-wave frame with everything visible.
  state.mode = 'play';
  state.score = 1250;
  state.wave = 3;
  state.lives = 3;
  state.combo = 3;
  state.comboColour = 'amber';
  state.multiplier = 2;
  state.hold = [{ colour: 'amber' }, { colour: 'teal' }];
  state.shield = true;
  state.magnetTimer = 4.2;
  state.wind = {
    force: 120, target: 120, timer: 6, gusting: true, gustTimer: 1.8,
    leaves: [
      { x: 180, y: 140, vx: 150, vy: 40, size: 6, spin: 2, angle: 0.5, life: 2.5 },
      { x: 320, y: 260, vx: 160, vy: 55, size: 7, spin: -2, angle: 1.2, life: 2.2 },
      { x: 90, y: 380, vx: 140, vy: 35, size: 5, spin: 3, angle: 2.1, life: 2.8 },
      { x: 430, y: 90, vx: 155, vy: 45, size: 6, spin: -3, angle: 0.2, life: 2.0 },
    ],
  };
  const a = makeParcel(rng, 3); a.x = 300; a.y = 180;
  const b = makeParcel(rng, 3); b.x = 850; b.y = 160; b.colour = 'teal';
  const c = makeParcel(rng, 3, true); c.x = 950; c.y = 240;
  const d = makeParcel(rng, 3); d.x = 1120; d.y = 330; d.colour = 'violet';
  state.parcels = [a, b, c, d];
  const m1 = makeMeteor(rng, 3); m1.x = 480; m1.y = 300;
  const m2 = makeMeteor(rng, 3); m2.x = 1060; m2.y = 110;
  state.meteors = [m1, m2];
  const pw = makePowerup(rng); pw.type = 'magnet'; pw.x = 620; pw.y = 420;
  state.powerups = [pw];
  state.skiff.x = 640;
  state.skiff.y = 640;
  addPopup(state, 640, 560, '+200 x2', '#ffb02e');
  addPopup(state, 950, 200, 'PERFECT +50', '#ffe066');
  addPopup(state, 480, 260, 'NEAR MISS +25', '#ff5a4e');
  // A few drifting stars and sparks so the frame feels alive even frozen.
  for (let i = 0; i < 12; i++) {
    state.particles.push({
      x: range(rng, 40, 1240), y: range(rng, 40, 600),
      vx: 0, vy: 12, size: range(rng, 1, 2.5), colour: '#ffffff',
      life: 2, maxLife: 2, kind: 'star',
    });
  }
  return state;
}
