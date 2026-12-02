// Keyboard and mouse input for Salt Road GP. Driving keys are read as held
// state; menu keys and clicks arrive as discrete events the screens consume.

export class Input {
  constructor(canvas) {
    this.held = new Set();
    this.pressed = new Set();
    this.clicks = [];
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
      if (!this.held.has(key)) this.pressed.add(key);
      this.held.add(key);
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.key.toLowerCase()));
    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.clicks.push({
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      });
    });
  }

  down(...keys) {
    return keys.some((k) => this.held.has(k));
  }

  // The driving input for one physics step.
  driving() {
    return {
      throttle: this.down('arrowup', 'w') ? 1 : 0,
      brake: this.down('arrowdown', 's') ? 1 : 0,
      steer: (this.down('arrowleft', 'a') ? -1 : 0) + (this.down('arrowright', 'd') ? 1 : 0),
      handbrake: this.down(' '),
      nitro: this.down('shift'),
    };
  }

  takePressed() {
    const out = this.pressed;
    this.pressed = new Set();
    return out;
  }

  takeClicks() {
    const out = this.clicks;
    this.clicks = [];
    return out;
  }
}

export function hitBox(click, box) {
  return click.x >= box.x && click.x <= box.x + box.w && click.y >= box.y && click.y <= box.y + box.h;
}
