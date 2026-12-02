import { Player } from './Player.js';
import { TILE_SIZE, PLAYER_SIZE } from '../map/Map.js';

export class PlayerManager {
  constructor() {
    this.players = [];

    this.spawnPositions = [
      { x: 1, y: 1 },
      { x: 13, y: 1 },
      { x: 1, y: 11 },
      { x: 13, y: 11 },
    ];
  }

  addPlayer(id, nickname, meta = {}) {
    const playerIndex = this.players.length;
    if (playerIndex >= this.spawnPositions.length) {
      return null;
    }

    const spawn = this.spawnPositions[playerIndex];
    const offset = (TILE_SIZE - PLAYER_SIZE) / 2;
    const x = typeof meta.x === 'number' ? meta.x : spawn.x * TILE_SIZE + offset;
    const y = typeof meta.y === 'number' ? meta.y : spawn.y * TILE_SIZE + offset;

    const player = new Player(id, nickname, x, y, {
      team: meta.team,
      isAI: meta.isAI,
      spriteIndex: playerIndex,
    });

    this.players.push(player);
    return player;
  }
}
