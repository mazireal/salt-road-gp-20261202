// World rendering for Salt Road GP: the salt-flat ground and asphalt circuit
// are painted once onto an offscreen layer (kerbs, grid slots and the chequered
// finish line included), then each frame draws that layer under a camera that
// follows the player, with cars, shadows and speed streaks on top.

import { drawCarShape } from './cars.js';
import { CAR_LENGTH } from './physics.js';
import { seededRandom } from './fx.js';

export function trackBounds(track, margin = 260) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const s of track.samples) {
    minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x);
    minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y);
  }
  return { x: minX - margin, y: minY - margin, w: maxX - minX + margin * 2, h: maxY - minY + margin * 2 };
}

function strokeCentreline(ctx, track, width, style) {
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  track.samples.forEach((s, i) => {
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  });
  ctx.closePath();
  ctx.stroke();
}

// Paint the whole circuit once: salt crust, brine pools, kerbs, asphalt,
// centre dashes, grid slots and the finish line.
export function paintTrack(track, bounds) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(bounds.w);
  canvas.height = Math.ceil(bounds.h);
  const ctx = canvas.getContext('2d');
  ctx.translate(-bounds.x, -bounds.y);

  // Salt crust ground with pale patches and a few brine pools.
  ctx.fillStyle = '#e9e1cb';
  ctx.fillRect(bounds.x, bounds.y, bounds.w, bounds.h);
  const rand = seededRandom(1234);
  for (let i = 0; i < 260; i++) {
    const x = bounds.x + rand() * bounds.w;
    const y = bounds.y + rand() * bounds.h;
    const r = 30 + rand() * 130;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,250,238,0.5)' : 'rgba(206,190,152,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.4 + rand() * 0.4), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 7; i++) {
    const x = bounds.x + rand() * bounds.w;
    const y = bounds.y + rand() * bounds.h;
    ctx.fillStyle = 'rgba(127,176,180,0.4)';
    ctx.beginPath();
    ctx.ellipse(x, y, 60 + rand() * 90, 26 + rand() * 40, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const w = track.width;
  // Shoulder, kerb band, asphalt, centre dashes.
  strokeCentreline(ctx, track, w + 26, '#cbbd9c');
  strokeCentreline(ctx, track, w + 10, '#f3ede0');
  const samples = track.samples;
  for (let i = 0; i < samples.length; i += 3) {
    const s = samples[i];
    const nx = Math.cos(s.angle + Math.PI / 2);
    const ny = Math.sin(s.angle + Math.PI / 2);
    ctx.fillStyle = Math.floor(i / 3) % 2 === 0 ? '#c0392b' : '#f7f3ea';
    for (const sideSign of [-1, 1]) {
      ctx.save();
      ctx.translate(s.x + nx * sideSign * (w / 2 + 3), s.y + ny * sideSign * (w / 2 + 3));
      ctx.rotate(s.angle);
      ctx.fillRect(-7, -5, 14, 10);
      ctx.restore();
    }
  }
  strokeCentreline(ctx, track, w, '#3c3a38');
  strokeCentreline(ctx, track, w - 14, '#45423f');
  ctx.strokeStyle = 'rgba(245,240,225,0.35)';
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 30]);
  ctx.beginPath();
  samples.forEach((s, i) => {
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  });
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);

  // Grid slots behind the line.
  ctx.strokeStyle = 'rgba(247,243,234,0.8)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 4; row++) {
    for (const sideSign of [-1, 1]) {
      const idx = (samples.length - 4 - row * 4) % samples.length;
      const s = samples[idx];
      const nx = Math.cos(s.angle + Math.PI / 2);
      const ny = Math.sin(s.angle + Math.PI / 2);
      ctx.save();
      ctx.translate(s.x + nx * sideSign * 22, s.y + ny * sideSign * 22);
      ctx.rotate(s.angle);
      ctx.strokeRect(-CAR_LENGTH * 0.62, -CAR_LENGTH * 0.3, CAR_LENGTH * 1.24, CAR_LENGTH * 0.6);
      ctx.restore();
    }
  }

  // Chequered finish line across the full width at sample 0.
  const s0 = samples[0];
  ctx.save();
  ctx.translate(s0.x, s0.y);
  ctx.rotate(s0.angle);
  const cell = w / 8;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 8; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#17130f' : '#f7f3ea';
      ctx.fillRect(-cell / 2 + r * cell * 0.6 - cell * 0.3, -w / 2 + c * cell, cell * 0.6, cell);
    }
  }
  ctx.restore();
  return canvas;
}

// Draw the world for one frame under the camera.
export function drawWorld(ctx, view, trackLayer, bounds, fx, race, time) {
  ctx.save();
  ctx.translate(view.w / 2, view.h / 2);
  ctx.scale(view.zoom, view.zoom);
  const shakeX = fx.shake > 0 ? (Math.random() - 0.5) * fx.shake : 0;
  const shakeY = fx.shake > 0 ? (Math.random() - 0.5) * fx.shake : 0;
  ctx.translate(-view.cx + shakeX, -view.cy + shakeY);

  ctx.drawImage(trackLayer, bounds.x, bounds.y);
  fx.drawSkids(ctx);
  fx.drawParticles(ctx);

  // Cars: shadow first, then the silhouette, then a name tag for rivals.
  for (const car of race.cars) {
    ctx.save();
    ctx.translate(car.x + 3, car.y + 5);
    ctx.rotate(car.angle);
    ctx.fillStyle = 'rgba(30,22,12,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 0, CAR_LENGTH * 0.58, CAR_LENGTH * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    if (car.boosting) {
      ctx.fillStyle = 'rgba(255,166,66,0.75)';
      ctx.beginPath();
      ctx.moveTo(-CAR_LENGTH * 0.55, 0);
      ctx.lineTo(-CAR_LENGTH * (0.9 + Math.random() * 0.35), -CAR_LENGTH * 0.14);
      ctx.lineTo(-CAR_LENGTH * (0.9 + Math.random() * 0.35), CAR_LENGTH * 0.14);
      ctx.closePath();
      ctx.fill();
    }
    drawCarShape(ctx, car.def, CAR_LENGTH, car.wheelSpin);
    ctx.restore();

    if (car.isPlayer) {
      ctx.save();
      ctx.translate(car.x, car.y - CAR_LENGTH * 0.85 + Math.sin(time * 5) * 2);
      ctx.fillStyle = '#ffd94d';
      ctx.strokeStyle = 'rgba(20,14,8,0.6)';
      ctx.beginPath();
      ctx.moveTo(0, 9);
      ctx.lineTo(-8, -4);
      ctx.lineTo(8, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.save();
      ctx.font = '600 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(20,14,8,0.72)';
      ctx.fillText(car.driverName.split(' ')[0], car.x, car.y - CAR_LENGTH * 0.72);
      ctx.restore();
    }
  }

  fx.drawCallouts(ctx);
  ctx.restore();

  // Speed streaks at the frame edges when the player is flat out.
  const speedRatio = Math.abs(race.player.speed) / race.player.def.topSpeed;
  if (speedRatio > 0.72 && race.phase === 'racing') {
    ctx.save();
    ctx.strokeStyle = `rgba(255,252,244,${(speedRatio - 0.72) * 0.9})`;
    ctx.lineWidth = 2;
    const rand = seededRandom(Math.floor(time * 24));
    for (let i = 0; i < 14; i++) {
      const edge = rand();
      const y = rand() * view.h;
      const len = 40 + rand() * 90;
      const x = edge > 0.5 ? view.w - len - rand() * 60 : rand() * 60;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// Camera: follow the player with velocity lookahead, easing the zoom out a
// touch as speed builds so corners arrive readable.
export function makeCamera() {
  return { cx: 0, cy: 0, zoom: 1.15, w: 1280, h: 800 };
}

export function updateCamera(view, player, dt) {
  const lookX = player.x + player.vx * 0.32;
  const lookY = player.y + player.vy * 0.32;
  const ease = 1 - Math.pow(0.0015, dt);
  view.cx += (lookX - view.cx) * ease;
  view.cy += (lookY - view.cy) * ease;
  const targetZoom = 1.18 - Math.min(0.22, Math.abs(player.speed) / 1600);
  view.zoom += (targetZoom - view.zoom) * Math.min(1, dt * 2.5);
}
