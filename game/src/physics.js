// Car physics for Salt Road GP: velocity split into forward and sideways
// parts, grip that bleeds sideways slide away, a handbrake drift that trades
// grip for rotation, salt-crust drag off the asphalt, and soft car-to-car
// contact so the field can race wheel to wheel.

import { clamp, nearestSample } from './tracks.js';

export const CAR_LENGTH = 34;

export function makeCarState(carDef, x, y, angle) {
  return {
    def: carDef,
    x, y, angle,
    vx: 0, vy: 0,
    speed: 0,
    slip: 0,          // sideways slide, drives drift effects
    drifting: false,
    offroad: false,
    sample: -1,       // nearest centreline sample
    progress: 0,      // unwrapped race distance in samples
    lap: 1,
    lapTime: 0,
    bestLap: Infinity,
    finished: false,
    finishTime: 0,
    nitro: 0.35,
    boosting: false,
    driftScore: 0,
    topSpeedSeen: 0,
    wheelSpin: 0,
  };
}

// Advance one car by dt seconds under `input` {throttle, brake, steer,
// handbrake, nitro}. Returns events the caller turns into effects and sound.
export function stepCar(car, input, dt, track) {
  const def = car.def;
  const events = { startedDrift: false, scrape: false };
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  let fwd = car.vx * fx + car.vy * fy;
  let side = -car.vx * fy + car.vy * fx;

  const near = nearestSample(track, car.x, car.y, car.sample);
  car.sample = near.index;
  car.offroad = near.dist > track.width / 2;

  const boosting = input.nitro && car.nitro > 0.02 && fwd > 10;
  car.boosting = boosting;
  if (boosting) car.nitro = Math.max(0, car.nitro - dt * 0.45);

  const top = def.topSpeed * (boosting ? 1.28 : 1) * (car.offroad ? 0.55 : 1);
  if (input.throttle > 0) {
    const push = def.accel * input.throttle * (boosting ? 1.5 : 1);
    fwd += push * dt * clamp(1 - fwd / (top * 1.6), 0.15, 1);
  }
  if (input.brake > 0) {
    fwd -= (fwd > 4 ? 260 : 60) * input.brake * dt;
    if (fwd < -70) fwd = -70;
  }
  // Rolling drag and salt-crust drag.
  fwd -= fwd * (car.offroad ? 0.9 : 0.22) * dt;
  if (fwd > top) fwd -= (fwd - top) * 2.2 * dt;

  // Steering bites harder at speed, then washes out near top speed.
  const speedFactor = clamp(Math.abs(fwd) / 90, 0, 1) * (1 - clamp(Math.abs(fwd) / 700, 0, 0.35));
  const wasDrifting = car.drifting;
  car.drifting = input.handbrake && Math.abs(fwd) > 60;
  if (car.drifting && !wasDrifting) events.startedDrift = true;
  const turnRate = def.turn * speedFactor * (car.drifting ? 1.35 : 1);
  car.angle += input.steer * turnRate * dt * (fwd < 0 ? -1 : 1);

  // Grip: sideways velocity decays; the handbrake keeps the slide alive.
  const grip = def.grip * (car.drifting ? 1 - def.drift * 0.72 : 1) * (car.offroad ? 0.75 : 1);
  side -= side * clamp(grip * dt, 0, 1);
  if (car.drifting) {
    side += input.steer * Math.abs(fwd) * def.drift * 0.55 * dt * 3;
    car.driftScore += Math.abs(side) * dt;
    car.nitro = clamp(car.nitro + dt * 0.09 * def.drift, 0, 1);
  }
  car.slip = side;

  const nfx = Math.cos(car.angle);
  const nfy = Math.sin(car.angle);
  car.vx = nfx * fwd - nfy * side;
  car.vy = nfy * fwd + nfx * side;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = fwd;
  car.topSpeedSeen = Math.max(car.topSpeedSeen, Math.abs(fwd));
  car.wheelSpin += fwd * dt * 0.08;
  return events;
}

// Soft circle contact between every pair of cars: push apart and trade a
// little speed, so a nudge costs time but never ends a race.
export function collideCars(cars) {
  const hits = [];
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      const min = CAR_LENGTH * 0.92;
      if (d2 < min * min && d2 > 0.01) {
        const d = Math.sqrt(d2);
        const push = (min - d) / 2;
        const ux = dx / d;
        const uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
        if (rel < 0) {
          const impulse = -rel * 0.55;
          a.vx -= ux * impulse; a.vy -= uy * impulse;
          b.vx += ux * impulse; b.vy += uy * impulse;
          if (Math.abs(rel) > 55) hits.push({ a, b, strength: Math.abs(rel) });
        }
      }
    }
  }
  return hits;
}

// Race progress in samples: unwrap the nearest-sample index against the
// previous one so crossing the start line advances the lap counter.
export function updateProgress(car, track, raceLaps) {
  const m = track.samples.length;
  if (car.sample < 0) return;
  if (car.lastSample === undefined) car.lastSample = car.sample;
  let delta = car.sample - car.lastSample;
  if (delta > m / 2) delta -= m;
  if (delta < -m / 2) delta += m;
  car.progress += delta;
  car.lastSample = car.sample;
  const lapNow = Math.floor(car.progress / m) + 1;
  if (lapNow > car.lap && !car.finished) {
    car.bestLap = Math.min(car.bestLap, car.lapTime);
    car.lapTime = 0;
    car.lap = lapNow;
    if (car.lap > raceLaps) car.finished = true;
  }
}

export function speedKmh(car) {
  return Math.round(Math.abs(car.speed) * 0.62);
}
