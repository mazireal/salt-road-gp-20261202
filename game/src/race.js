// Race and cup state for Salt Road GP: the starting grid, the start-lights
// countdown, lap and position tracking, the finish, and the three-race cup
// standings that carry points from track to track.

import { CARS } from './cars.js';
import { RIVALS, CUP_POINTS } from './rivals.js';
import { makeCarState, updateProgress } from './physics.js';
import { buildTrack, linePoint, nearestSample, TRACKS } from './tracks.js';

export class Cup {
  constructor() {
    this.raceIndex = 0;
    this.points = new Map(); // driver name -> cup points
    this.playerCar = CARS[0];
    this.results = [];
  }

  addPoints(name, position) {
    this.points.set(name, (this.points.get(name) ?? 0) + (CUP_POINTS[position - 1] ?? 0));
  }

  standings() {
    return [...this.points.entries()]
      .map(([name, points]) => ({ name, points }))
      .sort((a, b) => b.points - a.points);
  }

  get trackDef() {
    return TRACKS[this.raceIndex % TRACKS.length];
  }

  get isFinalRace() {
    return this.raceIndex >= TRACKS.length - 1;
  }
}

// Place the eight cars on the grid behind the start line: two columns,
// staggered, player in fifth so the first corners have traffic to read.
export function buildGrid(track, playerCarDef) {
  const entries = [];
  const order = [0, 1, 2, 3, 'player', 4, 5, 6];
  order.forEach((slot, gridPos) => {
    const row = Math.floor(gridPos / 2);
    const col = gridPos % 2 === 0 ? -22 : 22;
    const back = 4 + row * 4;
    const spot = linePoint(track, 0, -back, col);
    const angle = track.samples[(track.samples.length - back) % track.samples.length].angle;
    if (slot === 'player') {
      const car = makeCarState(playerCarDef, spot.x, spot.y, angle);
      car.isPlayer = true;
      car.driverName = 'You';
      car.sample = nearestSample(track, spot.x, spot.y).index;
      car.lastSample = car.sample;
      entries.push(car);
    } else {
      const rival = RIVALS[slot];
      const def = {
        ...CARS.find((c) => c.shape === rival.shape),
        body: rival.body,
        trim: rival.trim,
        name: rival.name,
      };
      const car = makeCarState(def, spot.x, spot.y, angle);
      car.rival = rival;
      car.driverName = rival.name;
      car.sample = nearestSample(track, spot.x, spot.y).index;
      car.lastSample = car.sample;
      entries.push(car);
    }
  });
  return entries;
}

export class Race {
  constructor(cup) {
    this.cup = cup;
    this.track = buildTrack(cup.trackDef);
    this.laps = cup.trackDef.laps;
    this.cars = buildGrid(this.track, cup.playerCar);
    this.player = this.cars.find((c) => c.isPlayer);
    this.phase = 'lights'; // lights -> racing -> finished
    this.lightsTime = 0;
    this.time = 0;
    this.finishOrder = [];
    this.playerPosition = 5;
    this.lastPosition = 5;
    this.announcedFinalLap = false;
  }

  // Start lights: three reds light in turn, then green after a held beat.
  lights() {
    if (this.phase !== 'lights') return { reds: 0, green: true };
    const t = this.lightsTime;
    if (t < 0.7) return { reds: 1, green: false };
    if (t < 1.4) return { reds: 2, green: false };
    if (t < 2.1) return { reds: 3, green: false };
    return { reds: 0, green: true };
  }

  update(dt) {
    if (this.phase === 'lights') {
      this.lightsTime += dt;
      if (this.lights().green) this.phase = 'racing';
      return;
    }
    if (this.phase !== 'racing') return;
    this.time += dt;
    for (const car of this.cars) {
      car.lapTime += dt;
      updateProgress(car, this.track, this.laps);
      if (car.finished && !this.finishOrder.includes(car)) {
        car.finishTime = this.time;
        this.finishOrder.push(car);
      }
    }
    const ranked = this.ranked();
    this.lastPosition = this.playerPosition;
    this.playerPosition = ranked.indexOf(this.player) + 1;
    if (this.player.finished) {
      // Fill the rest of the order by progress so results are complete.
      for (const car of ranked) {
        if (!this.finishOrder.includes(car)) this.finishOrder.push(car);
      }
      this.phase = 'finished';
    }
  }

  // Live order: finished cars by finish time, the rest by race progress.
  ranked() {
    return [...this.cars].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
  }

  // Award cup points and return the results rows for the results screen.
  settle() {
    const rows = this.finishOrder.map((car, i) => {
      const position = i + 1;
      this.cup.addPoints(car.driverName, position);
      return {
        position,
        name: car.driverName,
        isPlayer: !!car.isPlayer,
        points: CUP_POINTS[position - 1] ?? 0,
        bestLap: car.bestLap,
      };
    });
    this.cup.results.push(rows);
    return rows;
  }
}

export function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
