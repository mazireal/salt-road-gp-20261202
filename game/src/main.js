// Salt Road GP — game entry point. Wires the garage, race and results
// screens together, runs the fixed-step simulation (player input, rival AI,
// physics, effects, sound) and renders each frame. A ?shot= parameter stages
// a deterministic screenshot scene instead of live play.

import { CARS } from './cars.js';
import { Cup, Race } from './race.js';
import { stepCar, collideCars } from './physics.js';
import { driveRival } from './ai-driver.js';
import { FxLayer } from './fx.js';
import { Input, hitBox } from './input.js';
import { SoundBank } from './audio.js';
import { paintTrack, trackBounds, drawWorld, makeCamera, updateCamera } from './render.js';
import { drawHud, drawLights } from './hud.js';
import { drawGarage, drawResults, drawChampion, GARAGE_BUTTONS, RESULTS_BUTTON } from './screens.js';
import { stageShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  cup: new Cup(),
  race: null,
  fx: new FxLayer(),
  view: makeCamera(),
  input: new Input(canvas),
  sound: new SoundBank(),
  screen: 'garage',
  selectedCar: CARS[0],
  trackLayer: null,
  bounds: null,
  resultsRows: [],
  lastLights: '',
  time: 0,
};
game.view.w = canvas.width;
game.view.h = canvas.height;

function startRace() {
  game.cup.playerCar = game.selectedCar;
  game.race = new Race(game.cup);
  game.bounds = trackBounds(game.race.track);
  game.trackLayer = paintTrack(game.race.track, game.bounds);
  game.fx = new FxLayer();
  game.fx.fitSkids(game.bounds);
  game.view.cx = game.race.player.x;
  game.view.cy = game.race.player.y;
  game.view.zoom = 1.15;
  game.lastLights = '';
  game.screen = 'race';
}

function finishRace() {
  game.resultsRows = game.race.settle();
  game.sound.jingle();
  game.screen = 'results';
}

function stepRace(dt) {
  const race = game.race;
  const fx = game.fx;
  if (race.phase === 'lights') {
    const before = race.lights();
    race.update(dt);
    const after = race.lights();
    const key = `${after.reds}-${after.green}`;
    if (key !== game.lastLights) {
      game.lastLights = key;
      game.sound.lightBeep(after.green);
    }
    void before;
    return;
  }
  if (race.phase !== 'racing') return;

  const playerInput = game.input.driving();
  const events = stepCar(race.player, playerInput, dt, race.track);
  if (events.startedDrift) fx.callout('DRIFT!', race.player.x, race.player.y - 40, '#ffa642');
  for (const car of race.cars) {
    if (car.isPlayer) continue;
    const input = driveRival(car, car.rival, race.track, race.player.progress, race.cars);
    stepCar(car, input, dt, race.track);
  }
  for (const hit of collideCars(race.cars)) {
    fx.bump(Math.min(6, hit.strength / 30));
    game.sound.thud(hit.strength);
    fx.callout('CONTACT!', (hit.a.x + hit.b.x) / 2, (hit.a.y + hit.b.y) / 2 - 30, '#ff8a7a');
  }

  for (const car of race.cars) {
    if (Math.abs(car.slip) > 26 && Math.abs(car.speed) > 50) {
      fx.skid(car.x, car.y, car.angle, Math.min(0.5, Math.abs(car.slip) / 160));
      fx.puff(car.x - Math.cos(car.angle) * 16, car.y - Math.sin(car.angle) * 16, -car.vx * 0.15, -car.vy * 0.15, 'smoke');
    }
    if (car.offroad && Math.abs(car.speed) > 60) {
      fx.puff(car.x, car.y, -car.vx * 0.2, -car.vy * 0.2, 'dust');
    }
    if (car.boosting) {
      fx.puff(car.x - Math.cos(car.angle) * 20, car.y - Math.sin(car.angle) * 20, -car.vx * 0.3, -car.vy * 0.3, 'smoke');
    }
  }

  const prevLap = race.player.lap;
  const prevPos = race.playerPosition;
  race.update(dt);
  if (race.player.lap > prevLap && race.phase === 'racing') {
    fx.callout(race.player.lap >= race.laps ? 'FINAL LAP!' : `LAP ${race.player.lap}`, race.player.x, race.player.y - 52, '#ffd94d');
  }
  if (race.playerPosition < prevPos) {
    fx.callout(`P${race.playerPosition}!`, race.player.x, race.player.y - 52, '#3ddc68');
  }
  if (race.player.offroad && Math.abs(race.player.speed) > 80 && Math.random() < dt * 2) {
    fx.callout('SALT CRUST — SLOW!', race.player.x, race.player.y - 52, '#ff8a7a');
  }
  if (race.phase === 'finished') finishRace();

  game.sound.drive(Math.abs(race.player.speed) / race.player.def.topSpeed, race.player.drifting, race.player.boosting);
  fx.update(dt);
  updateCamera(game.view, race.player, dt);
}

function handleMenus() {
  const pressed = game.input.takePressed();
  const clicks = game.input.takeClicks();
  if (pressed.size > 0 || clicks.length > 0) game.sound.unlock();
  if (game.screen === 'garage') {
    if (pressed.has('arrowleft') || pressed.has('a')) cycleCar(-1);
    if (pressed.has('arrowright') || pressed.has('d')) cycleCar(1);
    for (const click of clicks) {
      CARS.forEach((car, i) => {
        if (hitBox(click, GARAGE_BUTTONS.carCard(i))) game.selectedCar = car;
      });
      if (hitBox(click, GARAGE_BUTTONS.start)) startRace();
    }
    if (pressed.has('enter')) startRace();
  } else if (game.screen === 'results') {
    const go = () => {
      if (game.cup.isFinalRace) game.screen = 'champion';
      else {
        game.cup.raceIndex += 1;
        game.screen = 'garage';
      }
    };
    if (pressed.has('enter')) go();
    for (const click of clicks) if (hitBox(click, RESULTS_BUTTON)) go();
  } else if (game.screen === 'champion') {
    const go = () => {
      game.cup = new Cup();
      game.screen = 'garage';
    };
    if (pressed.has('enter')) go();
    for (const click of clicks) if (hitBox(click, RESULTS_BUTTON)) go();
  } else if (game.screen === 'race') {
    if (pressed.has('escape')) game.screen = 'garage';
    if (pressed.has('m')) game.sound.muted = !game.sound.muted;
  }
}

function cycleCar(dir) {
  const i = CARS.indexOf(game.selectedCar);
  game.selectedCar = CARS[(i + dir + CARS.length) % CARS.length];
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (game.screen === 'garage') {
    drawGarage(ctx, game.view, game.cup, game.selectedCar);
  } else if (game.screen === 'race' && game.race) {
    drawWorld(ctx, game.view, game.trackLayer, game.bounds, game.fx, game.race, game.time);
    drawHud(ctx, game.race, game.cup, game.view);
    drawLights(ctx, game.race, game.view);
  } else if (game.screen === 'results') {
    drawResults(ctx, game.view, game.race, game.resultsRows, game.cup);
  } else if (game.screen === 'champion') {
    drawChampion(ctx, game.view, game.cup);
  }
}

// Screenshot staging: build the scene once, render it, flag readiness.
const shot = shotFromUrl();
if (shot) {
  const hint = document.getElementById('hint');
  if (hint) hint.style.display = 'none';
  startRace();
  game.screen = stageShot(shot, game);
  if (game.screen === 'garage') game.selectedCar = game.cup.playerCar;
  render();
  window.__shotReady = true;
} else {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    game.time += dt;
    handleMenus();
    if (game.screen === 'race') {
      accumulator += dt;
      const step = 1 / 120;
      while (accumulator >= step) {
        stepRace(step);
        accumulator -= step;
      }
    }
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
