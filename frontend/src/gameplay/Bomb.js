import { TILE_SIZE } from '../world/map/Map.js';

export class Bomb {
  constructor(id, ownerId, x, y, range, timer, px = null, py = null) {
    this.id = id;
    this.ownerId = ownerId;
    this.x = x;
    this.y = y;
    this.px = typeof px === 'number' ? px : x * TILE_SIZE;
    this.py = typeof py === 'number' ? py : y * TILE_SIZE;
    this.range = range;
    this.timer = timer;
  }

  tick(frameTime) {
    this.timer -= frameTime;
  }

  get expired() {
    return this.timer <= 0;
  }
}
