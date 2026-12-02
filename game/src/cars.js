// The four player cars of Salt Road GP. Each has its own silhouette (drawn
// from its shape code, never a recolour of another car) and its own handling:
// top speed, acceleration, grip and how willingly it drifts.

export const CARS = [
  {
    id: 'salt-dart',
    name: 'Salt Dart',
    shape: 'dart',
    blurb: 'A needle-nosed sprinter. Fastest in a straight line, nervous in hairpins.',
    body: '#d8433a',
    trim: '#f6e8d8',
    topSpeed: 330,
    accel: 150,
    grip: 5.2,
    drift: 0.55,
    turn: 2.6,
  },
  {
    id: 'pan-buggy',
    name: 'Pan Buggy',
    shape: 'buggy',
    blurb: 'A wide-wheeled salt buggy. Slides happily and forgives rough lines.',
    body: '#e8a33d',
    trim: '#3a2c1c',
    topSpeed: 302,
    accel: 138,
    grip: 4.4,
    drift: 0.95,
    turn: 2.9,
  },
  {
    id: 'brine-hauler',
    name: 'Brine Hauler',
    shape: 'hauler',
    blurb: 'A heavy brine tanker cab. Slow to turn, impossible to push around.',
    body: '#3f7d8c',
    trim: '#eef3f2',
    topSpeed: 288,
    accel: 128,
    grip: 6.4,
    drift: 0.35,
    turn: 2.2,
  },
  {
    id: 'dune-trike',
    name: 'Dune Trike',
    shape: 'trike',
    blurb: 'A three-wheeled dune runner. Twitchy steering, eager off the line.',
    body: '#7d5ba6',
    trim: '#f2e9ff',
    topSpeed: 312,
    accel: 165,
    grip: 4.8,
    drift: 0.8,
    turn: 3.3,
  },
];

// Draw one car centred at the origin, nose pointing +x, `len` world units
// long. Silhouettes differ by shape code so the field reads at a glance.
export function drawCarShape(ctx, car, len, wheelSpin = 0) {
  const w = len * 0.46;
  ctx.save();
  ctx.fillStyle = car.body;
  ctx.strokeStyle = 'rgba(20,14,8,0.55)';
  ctx.lineWidth = 1.6;
  if (car.shape === 'dart') {
    ctx.beginPath();
    ctx.moveTo(len * 0.62, 0);
    ctx.lineTo(len * 0.1, -w * 0.5);
    ctx.lineTo(-len * 0.5, -w * 0.42);
    ctx.lineTo(-len * 0.58, 0);
    ctx.lineTo(-len * 0.5, w * 0.42);
    ctx.lineTo(len * 0.1, w * 0.5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = car.trim;
    ctx.beginPath();
    ctx.ellipse(-len * 0.05, 0, len * 0.2, w * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-len * 0.6, -w * 0.62, len * 0.12, w * 1.24);
  } else if (car.shape === 'buggy') {
    ctx.beginPath();
    ctx.roundRect(-len * 0.42, -w * 0.38, len * 0.84, w * 0.76, len * 0.16);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = car.trim;
    ctx.beginPath();
    ctx.roundRect(-len * 0.16, -w * 0.26, len * 0.34, w * 0.52, len * 0.1);
    ctx.fill();
    ctx.fillStyle = '#241a10';
    for (const [wx, wy] of [[0.34, -0.58], [0.34, 0.58], [-0.34, -0.58], [-0.34, 0.58]]) {
      ctx.beginPath();
      ctx.ellipse(len * wx, w * wy, len * 0.13, w * 0.17, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (car.shape === 'hauler') {
    ctx.beginPath();
    ctx.roundRect(-len * 0.55, -w * 0.5, len * 1.1, w, len * 0.08);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = car.trim;
    ctx.beginPath();
    ctx.roundRect(len * 0.18, -w * 0.38, len * 0.3, w * 0.76, len * 0.06);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-len * 0.18, 0, len * 0.26, w * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = car.body;
    ctx.fillRect(-len * 0.55, -w * 0.06, len * 1.1, w * 0.12);
  } else {
    // trike: two front wheels, one rear, open frame
    ctx.beginPath();
    ctx.moveTo(len * 0.5, 0);
    ctx.lineTo(-len * 0.45, -w * 0.3);
    ctx.lineTo(-len * 0.45, w * 0.3);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = car.trim;
    ctx.beginPath();
    ctx.ellipse(-len * 0.08, 0, len * 0.17, w * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241a10';
    for (const [wx, wy] of [[0.42, -0.5], [0.42, 0.5], [-0.42, 0]]) {
      ctx.beginPath();
      ctx.ellipse(len * wx, w * wy, len * 0.11, w * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Front wheels hint at steering through a tiny spin tick.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(len * 0.3, -w * 0.5 + Math.sin(wheelSpin) * 1.5, 3, 3);
  ctx.restore();
}
