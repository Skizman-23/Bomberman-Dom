export class Explosion {
  constructor(id, x, y, duration, kind = 'center') {
    this.id = id;
    this.x = x;
    this.y = y;
    this.remaining = duration;
    this.kind = kind;
  }

  tick(frameTime) {
    this.remaining -= frameTime;
  }

  get expired() {
    return this.remaining <= 0;
  }
}
