export class GameState {
  constructor() {
    this.localPlayerId = null;
    this.map = null;
    this.mode = 'ffa';

    this.players = new Map();
    this.bombs = [];
    this.explosions = [];
    this.powerUps = [];
    this.winner = null;
    this.winningTeam = null;
  }

  setMap(map, { mapId = 'classic', mapTheme = 'theme-classic' } = {}) {
    if (Array.isArray(map)) {
      this.map = {
        width: map.reduce((w, t) => Math.max(w, t.x + 1), 0),
        height: map.reduce((h, t) => Math.max(h, t.y + 1), 0),
        tiles: map,
        mapId,
        mapTheme,
      };
    } else if (map) {
      this.map = {
        ...map,
        mapId: mapId || map.mapId || 'classic',
        mapTheme: mapTheme || map.mapTheme || 'theme-classic',
      };
    } else {
      this.map = null;
    }
  }

  reset() {
    this.localPlayerId = null;
    this.map = null;
    this.mode = 'ffa';
    this.players.clear();
    this.bombs = [];
    this.explosions = [];
    this.powerUps = [];
    this.winner = null;
    this.winningTeam = null;
  }
}
