// Shots: the ship's scanner burst rays and thruster particles.

export class Shots {
  constructor() {
    this.particles = []; // {x, y, vx, vy, life, max, color, r}
  }

  exhaust(ship, dt) {
    if (!ship.thrusting) return;
    const back = ship.angle + Math.PI;
    for (let i = 0; i < 2; i++) {
      const spread = (Math.random() - 0.5) * 0.7;
      this.particles.push({
        x: ship.x + Math.cos(back) * 14,
        y: ship.y + Math.sin(back) * 14,
        vx: Math.cos(back + spread) * (90 + Math.random() * 80),
        vy: Math.sin(back + spread) * (90 + Math.random() * 80),
        life: 0.5, max: 0.5,
        color: Math.random() < 0.5 ? '#ffb347' : '#ff7a45',
        r: 1.6 + Math.random() * 1.8,
      });
    }
  }

  update(dt) {
    for (const p of this.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.particles.length > 400) this.particles.splice(0, this.particles.length - 400);
  }

  draw(ctx, cam) {
    for (const p of this.particles) {
      const a = p.life / p.max;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x - cam.x, p.y - cam.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
