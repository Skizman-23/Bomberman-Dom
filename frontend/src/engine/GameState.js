import { buildMapGrid } from '../world/map/Collision.js';

export class GameState {
  constructor() {
    this.localPlayerId = null;
    this.map = null;

    this.players = new Map();
    this.bombs = [];
    this.explosions = [];
    this.powerUps = [];
    this.winner = null;

    this.bombVersion = 0;
    this.explosionVersion = 0;
    this.powerUpVersion = 0;
  }

  setMap(map) {
    if (Array.isArray(map)) {
      this.map = buildMapGrid({
        width: map.reduce((w, t) => Math.max(w, t.x + 1), 0),
        height: map.reduce((h, t) => Math.max(h, t.y + 1), 0),
        tiles: map,
      });
    } else if (map) {
      this.map = buildMapGrid(map);
    } else {
      this.map = null;
    }
  }

  reset() {
    this.localPlayerId = null;
    this.map = null;
    this.players.clear();
    this.bombs = [];
    this.explosions = [];
    this.powerUps = [];
    this.winner = null;
    this.bombVersion = 0;
    this.explosionVersion = 0;
    this.powerUpVersion = 0;
  }
}
