export class Performance {
  constructor(sampleIntervalMs = 350) {
    this.fps = 60;
    this.frameTime = 16.67;
    this.sampleIntervalMs = sampleIntervalMs;

    this._frames = 0;
    this._lastSample = performance.now();
    this._dirty = true;
    this._lastReportedFps = -1;
    this._lastReportedMs = -1;
  }

  measure(now = performance.now()) {
    this._frames++;
    const elapsed = now - this._lastSample;

    if (elapsed >= this.sampleIntervalMs) {
      const nextFps = Math.round((this._frames * 1000) / elapsed);
      const nextMs = +(elapsed / this._frames).toFixed(2);
      this._frames = 0;
      this._lastSample = now;

      if (nextFps !== this._lastReportedFps || Math.abs(nextMs - this._lastReportedMs) >= 0.05) {
        this.fps = nextFps;
        this.frameTime = nextMs;
        this._lastReportedFps = nextFps;
        this._lastReportedMs = nextMs;
        this._dirty = true;
      }
    }
  }

  consumeDirty() {
    if (!this._dirty) return false;
    this._dirty = false;
    return true;
  }
}
