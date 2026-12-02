// Comet Courier — power-ups: rare glowing crates that fall like parcels and are caught
// the same way. Shield eats one hit, Magnet pulls parcels in for 8s, Slow-Time halves
// falling speed for 5s, Extra Hold adds one hold slot for the rest of the wave.
import { POWERUP_DURATION } from './config.js';
import { pick, range } from './random.js';

export const POWERUP_TYPES = ['shield', 'magnet', 'slow', 'hold'];

export function makePowerup(rng) {
  return {
    kind: 'powerup',
    type: pick(rng, POWERUP_TYPES),
    x: range(rng, 100, 1180),
    y: -30,
    vy: 130,
    size: 22,
    angle: 0,
    spin: 1.4,
    pulse: 0,
  };
}

export function updatePowerup(p, dt, wind, slowFactor) {
  p.angle += p.spin * dt;
  p.pulse += dt;
  p.y += p.vy * slowFactor * dt;
  p.x += wind * dt;
}

// Applying a caught power-up mutates the game state; returns a label for the popup.
export function applyPowerup(state, type) {
  if (type === 'shield') {
    state.shield = true;
    return 'SHIELD UP';
  }
  if (type === 'magnet') {
    state.magnetTimer = POWERUP_DURATION.magnet;
    return 'MAGNET 8s';
  }
  if (type === 'slow') {
    state.slowTimer = POWERUP_DURATION.slow;
    return 'SLOW-TIME 5s';
  }
  state.holdBonus += 1;
  return 'HOLD +1';
}
