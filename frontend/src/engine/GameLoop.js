export class GameLoop {
  constructor(update, render, performanceMonitor) {
    this.update = update;
    this.render = render;
    this.performance = performanceMonitor;

    this.step = 1000 / 60;
    this.maxDelta = 120;

    this._lastTime = 0;
    this._accumulator = 0;
    this._frameId = null;
    this._running = false;

    this._loop = this._loop.bind(this);
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    this._accumulator = 0;
    this._frameId = requestAnimationFrame(this._loop);
  }

  stop() {
    this._running = false;
    if (this._frameId !== null) {
      cancelAnimationFrame(this._frameId);
      this._frameId = null;
    }
  }

  _loop(now) {
    if (!this._running) return;

    let delta = now - this._lastTime;
    this._lastTime = now;

    if (delta > this.maxDelta) delta = this.maxDelta;
    if (delta < 0) delta = 0;

    this._accumulator += delta;

    while (this._accumulator >= this.step) {
      this.update(this.step);
      this._accumulator -= this.step;
    }

    const alpha = this._accumulator / this.step;
    this.render(alpha < 0 ? 0 : alpha > 1 ? 1 : alpha);

    this.performance.measure(now);
    this._frameId = requestAnimationFrame(this._loop);
  }
}
