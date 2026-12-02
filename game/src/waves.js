// Comet Courier — waves and wind: escalation pacing plus the telegraphed wind gusts.
// Each wave spawns a fixed parcel quota faster and denser than the last; when the quota
// is resolved (delivered or lost) the wave ends with a bonus and a banner. Wind gusts
// arrive on a timer, announced by drifting leaves a beat before the push starts.
import { WAVES } from './config.js';
import { range } from './random.js';

export function waveParcelQuota(wave) {
  return WAVES.baseParcelCount + WAVES.parcelsPerWave * (wave - 1);
}

export function waveSpawnGap(wave) {
  return Math.max(WAVES.minSpawnGap, WAVES.baseSpawnGap - (wave - 1) * 0.09);
}

export function waveMeteorChance(wave) {
  return Math.min(0.34, WAVES.meteorChance + WAVES.meteorChancePerWave * (wave - 1));
}

export function createWind(rng) {
  return {
    force: 0,          // current sideways push, px/s
    target: 0,
    timer: range(rng, 6, 9),  // seconds until the next gust
    gusting: false,
    gustTimer: 0,
    leaves: [],        // drifting leaf particles that telegraph the gust
  };
}

export function updateWind(wind, rng, dt) {
  wind.timer -= dt;
  if (!wind.gusting && wind.timer <= 0) {
    wind.gusting = true;
    wind.gustTimer = 3;
    wind.target = (rng() < 0.5 ? -1 : 1) * range(rng, 90, 150);
    // Telegraph: a burst of leaves blows in from the upwind edge.
    for (let i = 0; i < 14; i++) {
      const fromLeft = wind.target > 0;
      wind.leaves.push({
        x: fromLeft ? range(rng, -40, 200) : range(rng, 1080, 1320),
        y: range(rng, 60, 560),
        vx: wind.target * range(rng, 1.1, 1.8),
        vy: range(rng, 20, 70),
        size: range(rng, 4, 8),
        spin: range(rng, -4, 4),
        angle: range(rng, 0, 6),
        life: range(rng, 2.2, 3.4),
      });
    }
  }
  if (wind.gusting) {
    wind.force += (wind.target - wind.force) * Math.min(1, dt * 3);
    wind.gustTimer -= dt;
    if (wind.gustTimer <= 0) {
      wind.gusting = false;
      wind.target = 0;
      wind.timer = range(rng, 7, 11);
    }
  } else {
    wind.force += (0 - wind.force) * Math.min(1, dt * 2);
  }
  for (const leaf of wind.leaves) {
    leaf.x += leaf.vx * dt;
    leaf.y += leaf.vy * dt;
    leaf.angle += leaf.spin * dt;
    leaf.life -= dt;
  }
  wind.leaves = wind.leaves.filter((leaf) => leaf.life > 0 && leaf.x > -60 && leaf.x < 1340);
}
