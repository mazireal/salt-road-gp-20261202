// Menu screens for Salt Road GP: the garage (title, car choice with stat
// bars, the three cup circuits with their shapes, and cup progress), the
// race results with a stat grid and score breakdown, and the cup champion
// screen that closes the season.

import { CARS, drawCarShape } from './cars.js';
import { TRACKS, buildTrack } from './tracks.js';
import { formatTime } from './race.js';

const INK = '#fff6e0';
const GOLD = '#ffd94d';

function backdrop(ctx, view) {
  const g = ctx.createLinearGradient(0, 0, 0, view.h);
  g.addColorStop(0, '#241a12');
  g.addColorStop(0.55, '#33241a');
  g.addColorStop(1, '#1b130d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, view.w, view.h);
  // Salt horizon band.
  ctx.fillStyle = '#e9e1cb';
  ctx.fillRect(0, view.h * 0.78, view.w, view.h * 0.22);
  ctx.fillStyle = 'rgba(201,189,156,0.6)';
  ctx.fillRect(0, view.h * 0.78, view.w, 4);
}

function statBar(ctx, x, y, w, label, value, max) {
  ctx.fillStyle = 'rgba(255,246,224,0.75)';
  ctx.font = '600 12px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y);
  ctx.fillStyle = 'rgba(255,246,224,0.18)';
  ctx.fillRect(x + 62, y - 5, w, 9);
  ctx.fillStyle = GOLD;
  ctx.fillRect(x + 62, y - 5, w * Math.min(1, value / max), 9);
}

function miniTrack(ctx, def, x, y, w, h, active) {
  const track = buildTrack(def);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const s of track.samples) {
    minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x);
    minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y);
  }
  const scale = Math.min(w / (maxX - minX), h / (maxY - minY));
  const ox = x + w / 2 - ((minX + maxX) / 2) * scale;
  const oy = y + h / 2 - ((minY + maxY) / 2) * scale;
  ctx.strokeStyle = active ? GOLD : 'rgba(255,246,224,0.55)';
  ctx.lineWidth = active ? 4 : 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  track.samples.forEach((s, i) => {
    const px = ox + s.x * scale;
    const py = oy + s.y * scale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();
}

export const GARAGE_BUTTONS = {
  start: { x: 490, y: 640, w: 300, h: 58 },
  carCard: (i) => ({ x: 70 + i * 292, y: 210, w: 272, h: 250 }),
};

export function drawGarage(ctx, view, cup, selectedCar) {
  backdrop(ctx, view);
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '900 64px "Segoe UI", sans-serif';
  ctx.fillText('SALT ROAD GP', view.w / 2, 74);
  ctx.fillStyle = INK;
  ctx.font = '600 19px "Segoe UI", sans-serif';
  ctx.fillText('Three salt-flat circuits · seven rivals · one cup', view.w / 2, 122);
  ctx.font = '700 16px "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(255,246,224,0.8)';
  ctx.fillText(`CUP PROGRESS — RACE ${cup.raceIndex + 1} OF 3 · NEXT: ${cup.trackDef.name.toUpperCase()}`, view.w / 2, 162);

  CARS.forEach((car, i) => {
    const box = GARAGE_BUTTONS.carCard(i);
    const selected = car.id === selectedCar.id;
    ctx.fillStyle = selected ? 'rgba(255,217,77,0.16)' : 'rgba(255,246,224,0.06)';
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.w, box.h, 14);
    ctx.fill();
    ctx.strokeStyle = selected ? GOLD : 'rgba(255,246,224,0.25)';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    ctx.save();
    ctx.translate(box.x + box.w / 2, box.y + 58);
    drawCarShape(ctx, car, 120);
    ctx.restore();
    ctx.fillStyle = INK;
    ctx.font = '800 21px "Segoe UI", sans-serif';
    ctx.fillText(car.name, box.x + box.w / 2, box.y + 112);
    statBar(ctx, box.x + 22, box.y + 140, 150, 'SPEED', car.topSpeed, 340);
    statBar(ctx, box.x + 22, box.y + 162, 150, 'GRIP', car.grip, 7);
    statBar(ctx, box.x + 22, box.y + 184, 150, 'DRIFT', car.drift, 1);
    ctx.fillStyle = 'rgba(255,246,224,0.78)';
    ctx.font = '500 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    wrapText(ctx, car.blurb, box.x + box.w / 2, box.y + 214, box.w - 28, 16);
  });

  // Circuit strip.
  TRACKS.forEach((def, i) => {
    const x = 190 + i * 320;
    miniTrack(ctx, def, x, 486, 200, 110, i === cup.raceIndex);
    ctx.fillStyle = i === cup.raceIndex ? GOLD : INK;
    ctx.font = '700 16px "Segoe UI", sans-serif';
    ctx.fillText(`${i + 1}. ${def.name}`, x + 100, 616);
  });

  const b = GARAGE_BUTTONS.start;
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '900 26px "Segoe UI", sans-serif';
  ctx.fillText(cup.raceIndex === 0 ? 'START THE CUP' : 'NEXT RACE', view.w / 2, b.y + b.h / 2);
  ctx.fillStyle = 'rgba(30,22,12,0.85)';
  ctx.font = '600 15px "Segoe UI", sans-serif';
  ctx.fillText('Arrows / WASD drive · Space drifts · Shift fires nitro · click a car to choose it', view.w / 2, 742);
  ctx.restore();
}

function wrapText(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, cx, yy);
      line = word;
      yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, cx, yy);
}

export const RESULTS_BUTTON = { x: 490, y: 660, w: 300, h: 56 };

export function drawResults(ctx, view, race, rows, cup) {
  backdrop(ctx, view);
  const player = race.player;
  const playerRow = rows.find((r) => r.isPlayer);
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  // Chequered banner.
  for (let i = 0; i < 32; i++) {
    for (let r = 0; r < 2; r++) {
      ctx.fillStyle = (i + r) % 2 === 0 ? '#17130f' : '#f7f3ea';
      ctx.fillRect(i * 40, 26 + r * 20, 40, 20);
    }
  }
  ctx.fillStyle = GOLD;
  ctx.font = '900 46px "Segoe UI", sans-serif';
  ctx.fillText(`FINISH — P${playerRow.position} AT ${race.track.def.name.toUpperCase()}`, view.w / 2, 108);

  // Results table.
  ctx.textAlign = 'left';
  ctx.font = '600 17px "Segoe UI", sans-serif';
  rows.forEach((row, i) => {
    const y = 158 + i * 30;
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(255,217,77,0.18)';
      ctx.fillRect(120, y - 14, 470, 28);
    }
    ctx.fillStyle = row.isPlayer ? GOLD : INK;
    ctx.fillText(`${row.position}.`, 140, y);
    ctx.fillText(row.name, 190, y);
    ctx.textAlign = 'right';
    ctx.fillText(`+${row.points} pts`, 560, y);
    ctx.textAlign = 'left';
  });

  // Stat grid: the played game, in numbers.
  const stats = [
    ['Race time', formatTime(race.time)],
    ['Best lap', formatTime(player.bestLap)],
    ['Top speed', `${Math.round(player.topSpeedSeen * 0.62)} km/h`],
    ['Drift score', String(Math.round(player.driftScore))],
    ['Cup points', String(cup.points.get('You') ?? 0)],
    ['Next circuit', cup.isFinalRace ? 'Cup complete' : TRACKS[cup.raceIndex + 1].name],
  ];
  stats.forEach(([label, value], i) => {
    const x = 660 + (i % 2) * 240;
    const y = 150 + Math.floor(i / 2) * 84;
    ctx.fillStyle = 'rgba(255,246,224,0.07)';
    ctx.beginPath();
    ctx.roundRect(x, y, 224, 70, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,246,224,0.7)';
    ctx.font = '600 13px "Segoe UI", sans-serif';
    ctx.fillText(label.toUpperCase(), x + 16, y + 20);
    ctx.fillStyle = INK;
    ctx.font = '800 24px "Segoe UI", sans-serif';
    ctx.fillText(value, x + 16, y + 48);
  });

  // Cup standings.
  ctx.fillStyle = GOLD;
  ctx.font = '800 20px "Segoe UI", sans-serif';
  ctx.fillText('CUP STANDINGS', 140, 430);
  ctx.font = '600 16px "Segoe UI", sans-serif';
  cup.standings().forEach((row, i) => {
    const y = 452 + i * 22;
    ctx.fillStyle = row.name === 'You' ? GOLD : INK;
    ctx.fillText(`${i + 1}. ${row.name}`, 140, y);
    ctx.textAlign = 'right';
    ctx.fillText(String(row.points), 560, y);
    ctx.textAlign = 'left';
  });

  ctx.fillStyle = 'rgba(30,22,12,0.85)';
  ctx.font = '600 15px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(playerRow.position === 1 ? 'A win on the salt. The field will chase harder next race.' : 'Brake earlier for the hairpins — the apex is where the time hides.', view.w / 2, 640);

  const b = RESULTS_BUTTON;
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '900 24px "Segoe UI", sans-serif';
  ctx.fillText(cup.isFinalRace ? 'SEE THE CHAMPION' : 'TO THE GARAGE', view.w / 2, b.y + b.h / 2);
  ctx.restore();
}

export function drawChampion(ctx, view, cup) {
  backdrop(ctx, view);
  const standings = cup.standings();
  const winner = standings[0];
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '900 54px "Segoe UI", sans-serif';
  ctx.fillText('SALT ROAD CUP CHAMPION', view.w / 2, 120);
  ctx.fillStyle = INK;
  ctx.font = '800 40px "Segoe UI", sans-serif';
  ctx.fillText(winner.name === 'You' ? 'YOU TAKE THE CUP' : `${winner.name.toUpperCase()} TAKES THE CUP`, view.w / 2, 190);
  ctx.font = '600 19px "Segoe UI", sans-serif';
  ctx.fillText(`${winner.points} points across three salt-flat circuits`, view.w / 2, 232);
  ctx.font = '600 17px "Segoe UI", sans-serif';
  standings.forEach((row, i) => {
    const y = 300 + i * 30;
    ctx.fillStyle = row.name === 'You' ? GOLD : INK;
    ctx.fillText(`${i + 1}. ${row.name} — ${row.points} pts`, view.w / 2, y);
  });
  const b = RESULTS_BUTTON;
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '900 24px "Segoe UI", sans-serif';
  ctx.fillText('NEW CUP', view.w / 2, b.y + b.h / 2);
  ctx.restore();
}
