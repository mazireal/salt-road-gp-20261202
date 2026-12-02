// Synthesised sound for Salt Road GP: an engine note that follows speed, tyre
// scrub while drifting, start-light beeps and a short finish jingle. Audio
// starts on the first user gesture, as browsers require.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.engine = null;
    this.engineGain = null;
    this.scrub = null;
    this.scrubGain = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.engine = this.ctx.createOscillator();
    this.engine.type = 'sawtooth';
    this.engine.frequency.value = 60;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 700;
    this.engine.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
    this.engine.start();

    const noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.scrub = this.ctx.createBufferSource();
    this.scrub.buffer = noise;
    this.scrub.loop = true;
    this.scrubGain = this.ctx.createGain();
    this.scrubGain.gain.value = 0;
    const band = this.ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1800;
    this.scrub.connect(band).connect(this.scrubGain).connect(this.ctx.destination);
    this.scrub.start();
  }

  drive(speedRatio, drifting, boosting) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this.engine.frequency.setTargetAtTime(55 + speedRatio * 190 + (boosting ? 30 : 0), t, 0.05);
    this.engineGain.gain.setTargetAtTime(0.015 + speedRatio * 0.05, t, 0.08);
    this.scrubGain.gain.setTargetAtTime(drifting ? 0.06 : 0, t, 0.05);
  }

  beep(freq, seconds, gain = 0.12) {
    if (!this.ctx || this.muted) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + seconds);
    osc.connect(g).connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + seconds);
  }

  lightBeep(green) {
    this.beep(green ? 880 : 440, green ? 0.4 : 0.16);
  }

  thud(strength) {
    this.beep(70 + Math.min(60, strength * 0.4), 0.12, 0.16);
  }

  jingle() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.beep(f, 0.22, 0.1), i * 130);
    });
  }
}
