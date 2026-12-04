export { POWERUP_TYPES } from '../shared/constants.js';

export class PowerUp {
  constructor(id, x, y, type) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.type = type;
  }
}
