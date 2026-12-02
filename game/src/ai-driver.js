// Rival driving for Salt Road GP. Each AI car steers toward a point on the
// racing line ahead, brakes for the slowest corner in its braking window
// (braking early is what makes a corner fast), sidesteps traffic, and is
// gently rubber-banded to the player so the field stays close all race.

import { brakingSpeed, clamp, linePoint } from './tracks.js';

function angleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Compute one rival's input for this step. `playerProgress` and the rival's
// own progress (both in samples) drive the rubber band.
export function driveRival(car, rival, track, playerProgress, others) {
  const speed = Math.abs(car.speed);
  const lookAhead = Math.round(6 + speed * 0.055);
  let side = rival.width * 14;

  // Traffic: if a car sits close ahead, shift the target line to pass it.
  for (const other of others) {
    if (other === car) continue;
    const dx = other.x - car.x;
    const dy = other.y - car.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 90) {
      const ahead = dx * Math.cos(car.angle) + dy * Math.sin(car.angle);
      if (ahead > 0) {
        const lateral = -dx * Math.sin(car.angle) + dy * Math.cos(car.angle);
        side += lateral > 0 ? -26 * rival.defend : 26 * rival.defend;
      }
    }
  }

  const target = linePoint(track, car.sample, lookAhead, side);
  const want = Math.atan2(target.y - car.y, target.x - car.x);
  const steer = clamp(angleDelta(want, car.angle) * 2.4, -1, 1);

  // Braking: the slowest corner inside the braking window sets the target
  // speed; the rival's brake trait moves that point earlier or later.
  const window = Math.round((speed * 0.9) / 14) + 10;
  const cornerCap = brakingSpeed(track, car.sample, window) * rival.brake;

  // Rubber band: at most ±5% pace, easing in over a long gap so a close
  // field stays close without ever feeling scripted.
  const gap = (playerProgress - car.progress) / track.samples.length;
  const band = clamp(gap * 0.06, -0.05, 0.05);
  const cruise = car.def.topSpeed * rival.pace * (1 + band);

  const targetSpeed = Math.min(cruise, cornerCap * (1 + band));
  let throttle = 0;
  let brake = 0;
  if (car.speed < targetSpeed - 6) throttle = 1;
  else if (car.speed > targetSpeed + 10) brake = clamp((car.speed - targetSpeed) / 120, 0.25, 1);
  else throttle = 0.45;

  const handbrake = Math.abs(steer) > 0.92 && speed > cornerCap * 1.25 && rival.brake > 1.02;
  return { throttle, brake, steer, handbrake, nitro: speed > cruise * 0.96 && car.nitro > 0.7 };
}
