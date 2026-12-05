// World state: ship physics, planets, hold-S scanning, discoveries, fuel, time, sectors.

import {
  SHIP_THRUST, SHIP_DRAG, SHIP_MAX_SPEED, FUEL_MAX, FUEL_BURN, SCAN_TIME, SCAN_RADIUS,
  SCAN_FUEL_BONUS, JUMPS_NEEDED, WIN_DISCOVERIES, TIME_LIMIT, SECTORS, WORLD_W, WORLD_H,
  STAR_SEED, STARS_BG, STARS_FG,
} from './config.js';

// Deterministic PRNG so the starfield is stable between runs.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeStars() {
  const rnd = mulberry32(STAR_SEED);
  const layer = (n, size) => {
    const out = [];
    for (let i = 0; i < n; i++) out.push({ x: rnd() * WORLD_W, y: rnd() * WORLD_H, r: 0.6 + rnd() * size });
    return out;
  };
  return { bg: layer(STARS_BG, 1.1), fg: layer(STARS_FG, 1.8) };
}

export class Game {
  constructor() {
    this.reset();
  }

  reset() {
    this.sector = 0;
    this.ship = { x: 500, y: 500, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false };
    this.fuel = 78;
    this.time = 0;
    this.scan = 0;                 // 0..1 progress on the planet in range
    this.scanTarget = null;
    this.discoveries = 0;
    this.log = [];                 // newest first: strings
    this.gateUnlocked = false;
    this.state = 'title';          // title | play | win | lose
    for (const sector of SECTORS) for (const p of sector.planets) p.discovered = false;
    this.stars = makeStars();
    this.gate = { x: 5600, y: 3300 };
  }

  get planets() { return SECTORS[this.sector].planets; }
  get sectorName() { return SECTORS[this.sector].name; }
  get discoveriesTotal() { return this.discoveries; }

  // ?demo=1: jump straight into flight near planets, with a discovery logged
  // and an auto-scan running so screenshots show the scanner at work.
  startDemo() {
    this.state = 'play';
    this.demoScan = true;
    this.ship = { x: 1950, y: 560, vx: 30, vy: -10, angle: -0.3, thrusting: true };
    this.discoverAt(0);
    this.log.unshift('Demo flight: sensors live, holding S to scan');
  }

  discoverAt(index) {
    const p = this.planets[index];
    if (!p || p.discovered) return;
    p.discovered = true;
    this.discoveries++;
    this.fuel = Math.min(FUEL_MAX, this.fuel + SCAN_FUEL_BONUS);
    this.log.unshift(`Scanned ${p.name} - ${p.kind}. +${SCAN_FUEL_BONUS} fuel`);
    if (this.discoveries >= JUMPS_NEEDED && !this.gateUnlocked) {
      this.gateUnlocked = true;
      this.log.unshift(`Jump gate unlocked - fly to the gate and press Space to reach ${SECTORS[1].name}`);
    }
  }

  step(dt, input) {
    if (this.state !== 'play') return;
    this.time += dt;
    if (this.time >= TIME_LIMIT || (this.fuel <= 0 && !this.anyUndiscoveredNear())) {
      this.state = 'lose';
      return;
    }

    const s = this.ship;
    const [ax, ay] = input.axes();
    s.thrusting = (ax !== 0 || ay !== 0) && this.fuel > 0;
    if (s.thrusting) {
      const len = Math.hypot(ax, ay) || 1;
      s.vx += (ax / len) * SHIP_THRUST * dt;
      s.vy += (ay / len) * SHIP_THRUST * dt;
      this.fuel = Math.max(0, this.fuel - FUEL_BURN * dt);
    }
    s.vx *= 1 - SHIP_DRAG * dt;
    s.vy *= 1 - SHIP_DRAG * dt;
    const sp = Math.hypot(s.vx, s.vy);
    if (sp > SHIP_MAX_SPEED) { s.vx *= SHIP_MAX_SPEED / sp; s.vy *= SHIP_MAX_SPEED / sp; }
    s.x = Math.max(20, Math.min(WORLD_W - 20, s.x + s.vx * dt));
    s.y = Math.max(20, Math.min(WORLD_H - 20, s.y + s.vy * dt));
    if (s.thrusting) s.angle = Math.atan2(s.vy, s.vx);

    // Scanning: nearest undiscovered planet in range while S is held.
    let target = null;
    let bestDist = Infinity;
    for (const p of this.planets) {
      if (p.discovered) continue;
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < SCAN_RADIUS + p.r && d < bestDist) { bestDist = d; target = p; }
    }
    if ((input.scanHeld || this.demoScan) && target) {
      this.scanTarget = target;
      this.scan += dt / SCAN_TIME;
      if (this.scan >= 1) {
        const index = this.planets.indexOf(target);
        this.scan = 0;
        this.discoverAt(index);
        if (this.discoveries >= WIN_DISCOVERIES) this.state = 'win';
      }
    } else {
      this.scan = Math.max(0, this.scan - dt * 1.5);
    }
    this.scanTarget = target;

    // Jump gate: when unlocked, stand at the gate and press Space.
    if (this.gateUnlocked && this.sector === 0 && input.justPressed('Space')
        && Math.hypot(this.gate.x - s.x, this.gate.y - s.y) < 140) {
      this.sector = 1;
      this.ship.x = 400; this.ship.y = 400; this.ship.vx = 0; this.ship.vy = 0;
      this.log.unshift(`Gate jump complete: now in ${SECTORS[1].name}`);
    }
  }

  anyUndiscoveredNear() {
    for (const p of this.planets) {
      if (!p.discovered && Math.hypot(p.x - this.ship.x, p.y - this.ship.y) < SCAN_RADIUS + p.r) return true;
    }
    return false;
  }
}
