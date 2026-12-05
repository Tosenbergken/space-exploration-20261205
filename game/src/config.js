// Star Drift configuration: world layout, tuning constants, planet roster.

export const VIEW_W = 1280;
export const VIEW_H = 800;

export const WORLD_W = 6000;
export const WORLD_H = 4000;

export const SHIP_THRUST = 340;      // px/s^2
export const SHIP_DRAG = 0.35;       // per second
export const SHIP_MAX_SPEED = 520;   // px/s
export const FUEL_MAX = 100;
export const FUEL_BURN = 7;          // per second of thrust
export const SCAN_TIME = 2.2;        // seconds of holding S to complete a scan
export const SCAN_RADIUS = 260;      // must be this close to a planet
export const TIME_LIMIT = 300;       // seconds
export const SCAN_FUEL_BONUS = 25;   // fuel granted by a full scan
export const JUMPS_NEEDED = 5;       // full scans to unlock the sector-2 jump gate
export const WIN_DISCOVERIES = 10;   // discoveries needed to win

// Sectors: each a name and its planets (world coordinates, distinct colors and names).
export const SECTORS = [
  {
    name: 'Sector 1 - Aurelian Reach',
    planets: [
      { x: 900, y: 700, r: 90, color: '#d96a4b', name: 'Emberhold', kind: 'Scorched terrestrial' },
      { x: 2100, y: 500, r: 70, color: '#63c7d8', name: 'Cryonelle', kind: 'Ice world' },
      { x: 3200, y: 1200, r: 120, color: '#7dd87d', name: 'Verdania', kind: 'Temperate jungle' },
      { x: 4300, y: 700, r: 80, color: '#c9b458', name: 'Dustveil', kind: 'Desert world' },
      { x: 5200, y: 1500, r: 60, color: '#b48ead', name: 'Lavendine', kind: 'Amethyst dwarf' },
      { x: 1500, y: 2200, r: 110, color: '#e0a458', name: 'Amberlox', kind: 'Gas giant' },
      { x: 3000, y: 2900, r: 75, color: '#4b7bd9', name: 'Pelagia', kind: 'Ocean world' },
      { x: 4600, y: 2600, r: 95, color: '#8a8f98', name: 'Ironhollow', kind: 'Metal-rich core' },
      { x: 1000, y: 3400, r: 65, color: '#d94b8f', name: 'Rosequake', kind: 'Volcanic twin' },
      { x: 2400, y: 1600, r: 55, color: '#e8e3c8', name: 'Pearlfall', kind: 'Ringed pearl' },
    ],
  },
  {
    name: 'Sector 2 - Vantablack Expanse',
    planets: [
      { x: 800, y: 800, r: 85, color: '#39d98a', name: 'Aurorine', kind: 'Emerald giant' },
      { x: 2400, y: 600, r: 70, color: '#f2c14e', name: 'Solmara', kind: 'Golden dwarf' },
      { x: 3800, y: 1400, r: 105, color: '#9b5de5', name: 'Nyxara', kind: 'Violet stormworld' },
      { x: 5200, y: 900, r: 60, color: '#f15bb5', name: 'Cerisette', kind: 'Magenta shard' },
      { x: 1800, y: 2600, r: 95, color: '#00bbf9', name: 'Thalassor', kind: 'Deep current world' },
      { x: 3600, y: 3000, r: 75, color: '#fee440', name: 'Glimmerhold', kind: 'Radiant mote' },
      { x: 5000, y: 2800, r: 110, color: '#ef6f6c', name: 'Redmoor', kind: 'Rust canyon world' },
    ],
  },
];

// Fixed star seeds for a stable starfield (deterministic pseudo-random).
export const STAR_SEED = 1337;
export const STARS_BG = 260;   // slow parallax layer
export const STARS_FG = 140;   // near parallax layer
