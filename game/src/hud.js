// The heads-up display for Salt Road GP, kept at the frame edges so the road
// stays clear: lap counter and race clock up top, position and live standings
// on the left, a minimap showing the whole circuit shape on the right, and a
// big speed readout with the nitro meter at the bottom right.

import { formatTime } from './race.js';
import { speedKmh } from './physics.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(22,16,10,0.62)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,224,0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function drawHud(ctx, race, cup, view) {
  const player = race.player;
  ctx.save();
  ctx.fillStyle = '#fff6e0';
  ctx.textBaseline = 'middle';

  // Top centre: lap counter and race clock.
  panel(ctx, view.w / 2 - 150, 14, 300, 54);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '800 30px "Segoe UI", sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, race.laps)}/${race.laps}`, view.w / 2 - 62, 42);
  ctx.font = '600 20px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(formatTime(race.time), view.w / 2 + 78, 42);

  // Top left: position and live standings.
  panel(ctx, 14, 14, 196, 196);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '800 34px "Segoe UI", sans-serif';
  ctx.fillText(`P${race.playerPosition}`, 28, 44);
  ctx.font = '600 15px "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(255,246,224,0.7)';
  ctx.fillText(`of ${race.cars.length}`, 92, 46);
  const ranked = race.ranked();
  ctx.font = '600 15px "Segoe UI", sans-serif';
  ranked.forEach((car, i) => {
    const y = 80 + i * 16;
    ctx.fillStyle = car.def.body;
    ctx.fillRect(28, y - 5, 12, 10);
    ctx.fillStyle = car.isPlayer ? '#ffd94d' : '#fff6e0';
    ctx.fillText(`${i + 1}  ${car.driverName}`, 48, y);
  });

  // Top right: minimap with the full circuit shape and every car.
  drawMinimap(ctx, race, view.w - 224, 14, 210, 150);

  // Bottom right: speedometer and nitro.
  panel(ctx, view.w - 252, view.h - 128, 238, 114);
  const kmh = speedKmh(player);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff6e0';
  ctx.font = '800 52px "Segoe UI", sans-serif';
  ctx.fillText(String(kmh), view.w - 78, view.h - 84);
  ctx.font = '700 17px "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(255,246,224,0.75)';
  ctx.fillText('km/h', view.w - 30, view.h - 84);
  // Speed arc.
  const ratio = Math.min(1, Math.abs(player.speed) / (player.def.topSpeed * 1.3));
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(255,246,224,0.2)';
  ctx.beginPath();
  ctx.arc(view.w - 208, view.h - 70, 30, Math.PI * 0.75, Math.PI * 2.25);
  ctx.stroke();
  ctx.strokeStyle = player.boosting ? '#ffa642' : '#ffd94d';
  ctx.beginPath();
  ctx.arc(view.w - 208, view.h - 70, 30, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * ratio);
  ctx.stroke();
  // Nitro meter.
  ctx.fillStyle = 'rgba(255,246,224,0.2)';
  ctx.fillRect(view.w - 228, view.h - 36, 196, 10);
  ctx.fillStyle = '#ffa642';
  ctx.fillRect(view.w - 228, view.h - 36, 196 * player.nitro, 10);
  ctx.font = '700 12px "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(255,246,224,0.8)';
  ctx.textAlign = 'left';
  ctx.fillText('NITRO · SHIFT', view.w - 228, view.h - 48);

  // Bottom left: best lap and drift tally.
  panel(ctx, 14, view.h - 86, 216, 72);
  ctx.font = '600 15px "Segoe UI", sans-serif';
  ctx.fillStyle = '#fff6e0';
  ctx.fillText(`Best lap  ${formatTime(player.bestLap)}`, 28, view.h - 62);
  ctx.fillText(`Drift score  ${Math.round(player.driftScore)}`, 28, view.h - 36);

  // Cup strip: which race of the cup this is.
  ctx.textAlign = 'center';
  ctx.font = '700 14px "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(255,246,224,0.85)';
  ctx.fillText(`SALT ROAD CUP · RACE ${cup.raceIndex + 1} OF 3 · ${race.track.def.name.toUpperCase()}`, view.w / 2, view.h - 18);

  ctx.restore();
}

function drawMinimap(ctx, race, x, y, w, h) {
  panel(ctx, x, y, w, h);
  const samples = race.track.samples;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const s of samples) {
    minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x);
    minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y);
  }
  const scale = Math.min((w - 24) / (maxX - minX), (h - 24) / (maxY - minY));
  const ox = x + w / 2 - ((minX + maxX) / 2) * scale;
  const oy = y + h / 2 - ((minY + maxY) / 2) * scale;
  ctx.strokeStyle = '#f3ede0';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  samples.forEach((s, i) => {
    const px = ox + s.x * scale;
    const py = oy + s.y * scale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();
  // Finish line tick.
  const s0 = samples[0];
  ctx.fillStyle = '#17130f';
  ctx.fillRect(ox + s0.x * scale - 3, oy + s0.y * scale - 3, 6, 6);
  for (const car of race.cars) {
    ctx.fillStyle = car.isPlayer ? '#ffd94d' : car.def.body;
    ctx.beginPath();
    ctx.arc(ox + car.x * scale, oy + car.y * scale, car.isPlayer ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (car.isPlayer) {
      ctx.strokeStyle = '#17130f';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
}

// Start lights: three reds then green, centred above the grid.
export function drawLights(ctx, race, view) {
  const { reds, green } = race.lights();
  if (race.phase !== 'lights' && race.time > 1.2) return;
  ctx.save();
  panel(ctx, view.w / 2 - 110, 84, 220, 96);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = green ? '#3ddc68' : i < reds ? '#e03a2e' : 'rgba(255,246,224,0.18)';
    ctx.beginPath();
    ctx.arc(view.w / 2 - 56 + i * 56, 116, 20, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff6e0';
  ctx.font = '800 22px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(green ? 'GO!' : 'READY…', view.w / 2, 160);
  ctx.restore();
}
