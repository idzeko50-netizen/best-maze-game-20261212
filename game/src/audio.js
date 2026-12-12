// Synthesised WebAudio sounds — no audio files. A lantern game should
// sound close and small: soft steps on stone, a brass chime, a gate sigh.

export class LanternAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  wake() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, seconds, { type = 'sine', gain = 0.12, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  noise(seconds, { gain = 0.05, freq = 900, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    try { this.noiseInner(seconds, gain, freq, delay); } catch { /* sound must never stop the game */ }
  }

  noiseInner(seconds, gain, freq, delay) {
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const amp = this.ctx.createGain();
    amp.gain.value = gain;
    src.connect(filter).connect(amp).connect(this.ctx.destination);
    src.start(t0);
  }

  footstep() { this.noise(0.07, { gain: 0.028, freq: 620 }); }
  bump() { this.noise(0.09, { gain: 0.05, freq: 300 }); this.tone(82, 0.1, { type: 'triangle', gain: 0.05 }); }
  chalkMark() { this.noise(0.14, { gain: 0.045, freq: 2600 }); }
  keyChime() {
    this.tone(1568, 0.5, { gain: 0.1 });
    this.tone(2093, 0.65, { gain: 0.08, delay: 0.09 });
    this.tone(2637, 0.8, { gain: 0.05, delay: 0.18 });
  }
  flaskGlug() { this.tone(420, 0.22, { type: 'sine', gain: 0.09, slideTo: 760 }); }
  gateSealed() { this.tone(196, 0.35, { type: 'triangle', gain: 0.1 }); this.tone(185, 0.4, { type: 'triangle', gain: 0.08, delay: 0.1 }); }
  gateOpens() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.7, { gain: 0.09, delay: i * 0.11 }));
    this.noise(0.9, { gain: 0.03, freq: 1800 });
  }
  levelDone() { [659, 784, 988, 1319].forEach((f, i) => this.tone(f, 0.8, { gain: 0.09, delay: i * 0.12 })); }
  oilDies() { this.tone(660, 1.4, { type: 'sine', gain: 0.1, slideTo: 110 }); }
  compassTick() { this.tone(2400, 0.04, { gain: 0.025 }); }
}
