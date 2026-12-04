export class Explosion {
  constructor(id, x, y, duration) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.remaining = duration;
  }

  tick(frameTime) {
    this.remaining -= frameTime;
  }

  get expired() {
    return this.remaining <= 0;
  }
}
