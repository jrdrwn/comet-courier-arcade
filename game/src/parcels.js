// Comet Courier — star-parcels: what falls, how it falls, and how the skiff catches it.
// A parcel has a colour (amber / teal / violet) or is a golden comet (fast, 5x value).
// Wind pushes parcels sideways; the magnet power-up pulls them toward the skiff.
import { COLOURS, PARCEL_COLOURS, WAVES } from './config.js';
import { chance, pick, range } from './random.js';

export function makeParcel(rng, wave, golden = false) {
  const colour = golden ? 'gold' : pick(rng, PARCEL_COLOURS);
  return {
    kind: 'parcel',
    colour,
    golden,
    x: range(rng, 90, 1190),
    y: -30,
    vy: WAVES.baseFallSpeed + WAVES.fallSpeedPerWave * (wave - 1) + range(rng, -15, 55),
    vx: 0,
    wobble: range(rng, 0, Math.PI * 2),
    wobbleSpeed: range(rng, 1.2, 2.6),
    size: golden ? 26 : 22,
    spin: range(rng, -1.2, 1.2),
    angle: 0,
    caught: false,
  };
}

// Spawn roll for a wave: mostly parcels, sometimes a golden comet.
export function rollSpawn(rng, wave) {
  if (chance(rng, WAVES.goldenChance)) return makeParcel(rng, wave, true);
  return makeParcel(rng, wave, false);
}

export function updateParcel(p, dt, wind, magnet, skiff, slowFactor) {
  p.wobble += p.wobbleSpeed * dt;
  p.angle += p.spin * dt;
  const speed = p.vy * slowFactor;
  p.y += speed * dt;
  // Wind gusts shove parcels sideways; a gentle sine wobble keeps them lively.
  p.x += (wind + Math.sin(p.wobble) * 22) * dt;
  if (magnet) {
    const dx = skiff.x - p.x;
    const dy = skiff.y - 20 - p.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 320) {
      p.x += (dx / dist) * 260 * dt;
      p.y += (dy / dist) * 120 * dt;
    }
  }
  if (p.x < 30) p.x = 30;
  if (p.x > 1250) p.x = 1250;
}

// Catch test: the parcel overlaps the skiff's hold scoop. Returns 'perfect' when the
// parcel lands dead-centre, 'catch' for a normal catch, null otherwise.
export function catchResult(p, skiff) {
  const scoopTop = skiff.y - 26;
  const scoopBottom = skiff.y + 8;
  if (p.y + p.size < scoopTop || p.y - p.size > scoopBottom) return null;
  const dx = Math.abs(p.x - skiff.x);
  if (dx > skiff.width / 2 + p.size * 0.4) return null;
  return dx < 14 ? 'perfect' : 'catch';
}

export function parcelColourHex(colour) {
  return COLOURS[colour] || COLOURS.gold;
}
