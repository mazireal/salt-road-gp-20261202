// Race-feel effects for Salt Road GP: tyre smoke and salt dust particles,
// persistent skid marks painted onto a track-sized layer, screen shake on
// contact, and floating callouts ("FINAL LAP", position gains) that read
// without any sound.

export class FxLayer {
  constructor() {
    this.particles = [];
    this.callouts = [];
    this.shake = 0;
    this.skidCanvas = document.createElement('canvas');
    this.skidCtx = this.skidCanvas.getContext('2d');
  }

  // Size the skid-mark layer to the track's world bounds.
  fitSkids(bounds) {
    this.bounds = bounds;
    this.skidCanvas.width = Math.ceil(bounds.w);
    this.skidCanvas.height = Math.ceil(bounds.h);
    this.skidCtx.clearRect(0, 0, bounds.w, bounds.h);
  }

  skid(x, y, angle, strength) {
    if (!this.bounds) return;
    const c = this.skidCtx;
    c.save();
    c.translate(x - this.bounds.x, y - this.bounds.y);
    c.rotate(angle);
    c.fillStyle = `rgba(24,18,12,${Math.min(0.5, strength)})`;
    c.fillRect(-7, -11, 9, 4.5);
    c.fillRect(-7, 6.5, 9, 4.5);
    c.restore();
  }

  puff(x, y, vx, vy, kind) {
    if (this.particles.length > 420) return;
    this.particles.push({
      x, y, vx, vy,
      life: 0,
      ttl: kind === 'smoke' ? 0.9 : 0.6,
      size: kind === 'smoke' ? 7 : 5,
      kind,
    });
  }

  callout(text, x, y, color = '#fff6e0') {
    this.callouts.push({ text, x, y, color, life: 0, ttl: 1.6 });
  }

  bump(amount) {
    this.shake = Math.min(9, this.shake + amount);
  }

  update(dt) {
    for (const p of this.particles) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.size += dt * 16;
    }
    this.particles = this.particles.filter((p) => p.life < p.ttl);
    for (const c of this.callouts) {
      c.life += dt;
      c.y -= dt * 26;
    }
    this.callouts = this.callouts.filter((c) => c.life < c.ttl);
    this.shake = Math.max(0, this.shake - dt * 26);
  }

  drawSkids(ctx) {
    if (!this.bounds) return;
    ctx.drawImage(this.skidCanvas, this.bounds.x, this.bounds.y);
  }

  drawParticles(ctx) {
    for (const p of this.particles) {
      const t = p.life / p.ttl;
      ctx.globalAlpha = (1 - t) * (p.kind === 'smoke' ? 0.5 : 0.4);
      ctx.fillStyle = p.kind === 'smoke' ? '#f4f1ea' : '#d9c9a3';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawCallouts(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '700 21px "Segoe UI", sans-serif';
    for (const c of this.callouts) {
      const t = c.life / c.ttl;
      ctx.globalAlpha = t < 0.15 ? t / 0.15 : 1 - Math.max(0, t - 0.6) / 0.4;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(20,14,8,0.75)';
      ctx.strokeText(c.text, c.x, c.y);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
    }
    ctx.restore();
  }
}

// Deterministic pseudo-random generator so staged screenshots and ground
// detail are identical on every load.
export function seededRandom(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
