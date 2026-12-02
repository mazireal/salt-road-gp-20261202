// Deterministic screenshot staging for Salt Road GP. Each ?shot= scene builds
// a fixed race state — same seed, same cars, same skid marks — so the four
// submitted screenshots always show the game at its most complete: a dense
// mid-race drift, the start grid under the lights, the garage with its cars
// and circuits, and the finish with its stat grid.

import { CARS } from './cars.js';
import { driveRival } from './ai-driver.js';
import { stepCar, collideCars, updateProgress } from './physics.js';
import { linePoint } from './tracks.js';
import { RIVALS } from './rivals.js';

const STAGE_DRIVER = { pace: 1.0, brake: 1.05, width: 0, defend: 0.5 };

function placeAt(car, track, sampleIndex, side, speed, lap) {
  const m = track.samples.length;
  const idx = ((sampleIndex % m) + m) % m;
  const spot = linePoint(track, idx, 0, side);
  car.x = spot.x;
  car.y = spot.y;
  car.angle = spot.angle;
  car.vx = Math.cos(spot.angle) * speed;
  car.vy = Math.sin(spot.angle) * speed;
  car.speed = speed;
  car.sample = idx;
  car.lastSample = idx;
  car.progress = (lap - 1) * m + idx;
  car.lap = lap;
  car.lapTime = (idx / m) * 24;
}

// Run the whole field under AI for a fixed number of steps so skid marks,
// smoke and gaps settle into a believable mid-race picture.
function simulate(game, seconds) {
  const { race, fx } = game;
  const dt = 1 / 60;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    for (const car of race.cars) {
      const input = car.isPlayer
        ? driveRival(car, STAGE_DRIVER, race.track, car.progress, race.cars)
        : driveRival(car, car.rival, race.track, race.player.progress, race.cars);
      if (car.isPlayer) input.handbrake = Math.abs(input.steer) > 0.22;
      stepCar(car, input, dt, race.track);
      if (Math.abs(car.slip) > 26) {
        fx.skid(car.x, car.y, car.angle, Math.min(0.5, Math.abs(car.slip) / 160));
        fx.puff(car.x - Math.cos(car.angle) * 16, car.y - Math.sin(car.angle) * 16, -car.vx * 0.15, -car.vy * 0.15, 'smoke');
      }
      if (car.offroad && Math.abs(car.speed) > 60) {
        fx.puff(car.x, car.y, -car.vx * 0.2, -car.vy * 0.2, 'dust');
      }
    }
    collideCars(race.cars);
    race.time += dt;
    for (const car of race.cars) {
      car.lapTime += dt;
      updateProgress(car, race.track, race.laps);
    }
    fx.update(dt);
  }
  const ranked = race.ranked();
  race.playerPosition = ranked.indexOf(race.player) + 1;
}

function stageCover(game) {
  const { race, fx, view } = game;
  const track = race.track;
  // The hairpin: the sample with the strongest curvature.
  let apex = 0;
  track.samples.forEach((s, i) => {
    if (Math.abs(s.curve) > Math.abs(track.samples[apex].curve)) apex = i;
  });
  placeAt(race.player, track, apex - 16, 6, 185, 2);
  race.player.nitro = 0.62;
  race.player.bestLap = 24.6;
  race.player.driftScore = 860;
  const gaps = [12, 24, -10, -20, -32, -46, -62];
  race.cars.filter((c) => !c.isPlayer).forEach((car, i) => {
    placeAt(car, track, apex + gaps[i], (i % 3 - 1) * 18, 165 + (i % 3) * 12, 2);
  });
  race.phase = 'racing';
  race.time = 41.2;
  simulate(game, 1.6);
  // Freeze the player mid-drift at the apex for the cover frame.
  race.player.angle += 0.34;
  race.player.slip = 68;
  race.player.drifting = true;
  for (let i = 0; i < 9; i++) {
    const back = 14 + i * 7;
    fx.puff(
      race.player.x - Math.cos(race.player.angle) * back + (i % 3 - 1) * 5,
      race.player.y - Math.sin(race.player.angle) * back + (i % 2) * 6,
      -race.player.vx * 0.12, -race.player.vy * 0.12, 'smoke',
    );
    fx.particles[fx.particles.length - 1].size = 9 + i * 1.6;
    fx.particles[fx.particles.length - 1].life = 0.15;
  }
  fx.callout('DRIFT +NITRO', race.player.x, race.player.y - 44, '#ffa642');
  fx.callouts[fx.callouts.length - 1].life = 0.3;
  view.cx = race.player.x + race.player.vx * 0.2;
  view.cy = race.player.y + race.player.vy * 0.2 + 30;
  view.zoom = 1.3;
}

function stageStart(game) {
  const { race, view } = game;
  race.phase = 'lights';
  race.lightsTime = 1.8; // all three reds lit
  const s0 = race.track.samples[0];
  view.cx = s0.x - Math.cos(s0.angle) * 60;
  view.cy = s0.y - Math.sin(s0.angle) * 60;
  view.zoom = 0.92;
}

function stageGarage(game) {
  const { cup } = game;
  cup.raceIndex = 1;
  cup.playerCar = CARS[1];
  const points = { You: 8, 'Mara Voss': 10, 'Ilya Petrov': 6, 'Sana Qureshi': 5, 'Tomás Ribeiro': 4, 'Yuki Tanaka': 3, 'Omar Haddad': 2, 'Lena Fischer': 1 };
  for (const [name, pts] of Object.entries(points)) cup.points.set(name, pts);
  return 'garage';
}

function stageFinish(game) {
  const { race, cup } = game;
  const order = ['Mara Voss', 'You', 'Sana Qureshi', 'Ilya Petrov', 'Tomás Ribeiro', 'Yuki Tanaka', 'Omar Haddad', 'Lena Fischer'];
  race.finishOrder = order.map((name) => race.cars.find((c) => c.driverName === name));
  race.finishOrder.forEach((car, i) => {
    car.finished = true;
    car.finishTime = 74.8 + i * 1.4;
    car.bestLap = 23.9 + i * 0.7;
  });
  race.player.bestLap = 24.4;
  race.player.topSpeedSeen = 297;
  race.player.driftScore = 1240;
  race.time = 76.2;
  race.phase = 'finished';
  game.resultsRows = race.settle();
  cup.raceIndex = 0;
  return 'results';
}

export function stageShot(name, game) {
  if (name === 'cover') { stageCover(game); return 'race'; }
  if (name === 'start') { stageStart(game); return 'race'; }
  if (name === 'garage') return stageGarage(game);
  if (name === 'finish') return stageFinish(game);
  return 'garage';
}

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}
