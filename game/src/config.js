// Comet Courier — tuning constants: colours, sizes, scoring and wave pacing.
// One place for every number the other modules read, so balancing is a single edit.
export const VIEW = { width: 1280, height: 720 };

export const COLOURS = {
  skyTop: '#0a1030',
  skyBottom: '#16224f',
  ground: '#0d1533',
  amber: '#ffb02e',
  teal: '#2ee6c8',
  violet: '#b78cff',
  gold: '#ffe066',
  meteor: '#ff5a4e',
  meteorCore: '#8a8f9e',
  shield: '#59c2ff',
  magnet: '#ff7ad9',
  slow: '#7aa8ff',
  hold: '#7dff8a',
  skiff: '#f2f5ff',
  skiffTrim: '#ffcf3f',
  text: '#f4f7ff',
  dimText: '#9fb0d8',
};

export const PARCEL_COLOURS = ['amber', 'teal', 'violet'];

export const SKIFF = {
  width: 96,
  height: 34,
  speed: 560,          // px per second, keyboard
  mouseSpeed: 14,      // lerp factor toward the mouse
  yHome: 640,          // bottom lane the skiff rests on
  holdMax: 3,
};

export const DOCKS = [
  { colour: 'amber',  side: 'left',  y: 190 },
  { colour: 'teal',   side: 'right', y: 330 },
  { colour: 'violet', side: 'left',  y: 500 },
];

export const SCORING = {
  deliver: 100,
  golden: 500,
  perfectCatch: 50,
  nearMiss: 25,
  waveBonus: 250,
  comboStep: 0.5,      // each same-colour streak step adds +0.5x
  comboCap: 5,
};

export const WAVES = {
  baseParcelCount: 12,   // parcels in wave 1
  parcelsPerWave: 3,     // extra parcels per later wave
  baseFallSpeed: 150,    // px/s at wave 1
  fallSpeedPerWave: 22,
  baseSpawnGap: 1.15,    // seconds between spawns at wave 1
  minSpawnGap: 0.45,
  meteorChance: 0.16,    // chance a spawn is a meteor instead of a parcel
  meteorChancePerWave: 0.02,
  goldenChance: 0.07,
  powerupGap: 11,        // seconds between power-up drops, roughly
};

export const POWERUP_DURATION = { magnet: 8, slow: 5 };

export const LIVES_START = 3;
export const BEST_KEY = 'comet-courier-best';
