// Lightweight Web Audio API synthesized SFX manager with mute persistence

const STORAGE_KEY = 'bomberman_dom_muted';

class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = this._loadMuted();
  }

  _loadMuted() {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  _saveMuted() {
    try {
      localStorage.setItem(STORAGE_KEY, this.muted ? '1' : '0');
    } catch {
      // ignore storage quota errors
    }
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    this._saveMuted();
    return this.muted;
  }

  _tone({ freq = 440, endFreq = null, duration = 0.12, type = 'sine', gain = 0.12, delay = 0 } = {}) {
    const ctx = this._ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.001, now);
    amp.gain.linearRampToValueAtTime(gain, now + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise({ duration = 0.28, gain = 0.18, filterFreq = 600 } = {}) {
    const ctx = this._ensureCtx();
    if (!ctx) return;

    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + duration);

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    src.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    src.start();
  }

  playBombDrop() {
    this._tone({ freq: 240, endFreq: 110, duration: 0.09, type: 'triangle', gain: 0.14 });
  }

  playExplosion() {
    this._noise({ duration: 0.32, gain: 0.2, filterFreq: 950 });
    this._tone({ freq: 115, endFreq: 34, duration: 0.28, type: 'sawtooth', gain: 0.12 });
  }

  playBlockBreak() {
    this._noise({ duration: 0.11, gain: 0.09, filterFreq: 1600 });
    this._tone({ freq: 290, endFreq: 130, duration: 0.08, type: 'square', gain: 0.06 });
  }

  playPowerUp() {
    this._tone({ freq: 523, duration: 0.07, type: 'triangle', gain: 0.12, delay: 0 });
    this._tone({ freq: 659, duration: 0.07, type: 'triangle', gain: 0.12, delay: 0.06 });
    this._tone({ freq: 784, duration: 0.14, type: 'triangle', gain: 0.14, delay: 0.12 });
  }

  playGhostRevive() {
    this._tone({ freq: 392, duration: 0.09, type: 'sine', gain: 0.12, delay: 0 });
    this._tone({ freq: 523, duration: 0.09, type: 'sine', gain: 0.12, delay: 0.08 });
    this._tone({ freq: 784, duration: 0.18, type: 'sine', gain: 0.14, delay: 0.16 });
  }

  playPigOink() {
    this._tone({ freq: 260, endFreq: 185, duration: 0.08, type: 'sawtooth', gain: 0.08, delay: 0 });
    this._tone({ freq: 220, endFreq: 310, duration: 0.1, type: 'sawtooth', gain: 0.08, delay: 0.08 });
  }

  playHit() {
    this._tone({ freq: 210, endFreq: 80, duration: 0.18, type: 'sawtooth', gain: 0.13 });
  }

  playWin() {
    [523, 659, 784, 1046].forEach((freq, i) => {
      this._tone({ freq, duration: i === 3 ? 0.28 : 0.11, type: 'triangle', gain: 0.13, delay: i * 0.09 });
    });
  }

  playLose() {
    [330, 294, 247, 196].forEach((freq, i) => {
      this._tone({ freq, duration: i === 3 ? 0.3 : 0.12, type: 'sawtooth', gain: 0.08, delay: i * 0.1 });
    });
  }
}

export const sfx = new SoundFX();
