// Comet Courier — meteor shards: the grey-red hazards. A shard that hits the skiff
// costs a life (unless the shield eats it); one that slips past within a hair pays a
// near-miss bonus instead. A shard that hits the ground is harmless — only parcels
// dropped on the ground cost a life.
import { range } from './random.js';

export function makeMeteor(rng, wave) {
  return {
    kind: 'meteor',
    x: range(rng, 80, 1200),
    y: -30,
    vy: 210 + wave * 26 + range(rng, 0, 70),
    vx: range(rng, -40, 40),
    size: range(rng, 15, 24),
    angle: range(rng, 0, Math.PI * 2),
    spin: range(rng, -3, 3),
    nearMissPaid: false,
    passed: false,
  };
}

export function updateMeteor(m, dt, wind, slowFactor) {
  m.angle += m.spin * dt;
  m.y += m.vy * slowFactor * dt;
  m.x += (m.vx + wind * 0.6) * dt;
  if (m.x < 24) { m.x = 24; m.vx = Math.abs(m.vx); }
  if (m.x > 1256) { m.x = 1256; m.vx = -Math.abs(m.vx); }
}

// True when the shard overlaps the skiff's hull.
export function meteorHitsSkiff(m, skiff) {
  const dx = Math.abs(m.x - skiff.x);
  const dy = Math.abs(m.y - skiff.y);
  return dx < skiff.width / 2 + m.size * 0.55 && dy < 26 + m.size * 0.55;
}

// True once, when the shard has just passed the skiff's lane close by without hitting.
export function meteorNearMiss(m, skiff) {
  if (m.nearMissPaid || m.passed) return false;
  if (m.y > skiff.y + 40) {
    m.passed = true;
    const dx = Math.abs(m.x - skiff.x);
    if (dx < skiff.width / 2 + 70 && dx > skiff.width / 2 + m.size * 0.5) {
      m.nearMissPaid = true;
      return true;
    }
  }
  return false;
}
