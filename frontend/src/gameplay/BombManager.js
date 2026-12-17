import { TILE_SIZE, PLAYER_SIZE } from '../world/map/Map.js';
import { CELL_EMPTY } from '../world/map/Collision.js';
import { Bomb } from './Bomb.js';
import { Explosion } from './Explosion.js';
import { PowerUp, POWERUP_TYPES } from './PowerUp.js';

const EXPLOSION_DURATION = 500;
export const MAX_RANGE = 10;

export function resolveBlastKind(tile, origin, tileSet) {
  if (tile.x === origin.x && tile.y === origin.y) return 'center';

  const dx = Math.sign(tile.x - origin.x);
  const dy = Math.sign(tile.y - origin.y);
  const hasNext = tileSet.has(`${tile.x + dx},${tile.y + dy}`);

  if (dx !== 0) {
    if (hasNext) return 'arm-h';
    return dx > 0 ? 'tip-right' : 'tip-left';
  }
  if (hasNext) return 'arm-v';
  return dy > 0 ? 'tip-down' : 'tip-up';
}

export class BombManager {
  constructor() {
    this.nextId = 1;
    this.eventHandler = null;
    this.explosionHandler = null;
    this.announced = false;
  }

  onEvent(callback) {
    this.eventHandler = callback;
  }

  onExplosion(callback) {
    this.explosionHandler = callback;
  }

  placeBomb(player, state) {
    if (!player?.alive || !state) return;

    const tile = this.tileOf(player);
    for (let i = 0; i < state.bombs.length; i++) {
      if (state.bombs[i].x === tile.x && state.bombs[i].y === tile.y) return;
    }

    this.emit({ type: 'place_bomb' });
  }

  update(frameTime, state, map) {
    if (!state || !map) return;

    if (state.bombs.length > 0) {
      let bombExpired = false;
      for (let i = 0; i < state.bombs.length; i++) {
        state.bombs[i].tick(frameTime);
        if (state.bombs[i].expired) bombExpired = true;
      }
      if (bombExpired) {
        state.bombs = state.bombs.filter((bomb) => !bomb.expired);
        state.bombVersion++;
      }
    }

    if (state.explosions.length > 0) {
      let expExpired = false;
      for (let i = 0; i < state.explosions.length; i++) {
        state.explosions[i].tick(frameTime);
        if (state.explosions[i].expired) expExpired = true;
      }
      if (expExpired) {
        state.explosions = state.explosions.filter((explosion) => !explosion.expired);
        state.explosionVersion++;
      }
    }
  }

  applyRemote(event, state) {
    if (!event || !state) return;

    if (event.type === 'place_bomb') {
      const range = Math.max(1, Math.min(MAX_RANGE, event.range || 1));
      const exists = state.bombs.some((b) => b.x === event.x && b.y === event.y);
      if (!exists) {
        state.bombs.push(
          new Bomb(this.newId('bomb'), event.playerId, event.x, event.y, range, 3000),
        );
        state.bombVersion++;
      }
      return;
    }

    if (event.type === 'explosion') {
      const tiles = event.tiles || [];
      if (tiles.length > 0) {
        const origin = tiles[0];
        const tileSet = new Set(tiles.map((t) => `${t.x},${t.y}`));

        tiles.forEach((tile) => {
          const kind = resolveBlastKind(tile, origin, tileSet);
          state.explosions.push(
            new Explosion(this.newId('exp'), tile.x, tile.y, EXPLOSION_DURATION, kind),
          );
        });
        state.explosionVersion++;

        const prevLen = state.bombs.length;
        state.bombs = state.bombs.filter(
          (b) => !(b.x === origin.x && b.y === origin.y),
        );
        if (state.bombs.length !== prevLen) state.bombVersion++;

        this.explosionHandler?.(tiles);
      }
      return;
    }

    if (event.type === 'block_destroyed') {
      if (state.map) {
        state.map.tiles = state.map.tiles.filter(
          (t) => !(t.type === 'block' && t.x === event.x && t.y === event.y),
        );
        if (state.map.grid && event.y >= 0 && event.y < state.map.height && event.x >= 0 && event.x < state.map.width) {
          state.map.grid[event.y * state.map.width + event.x] = CELL_EMPTY;
        }
        state.map.blockVersion++;
      }
      return;
    }

    if (event.type === 'powerup_spawn') {
      if (!POWERUP_TYPES.includes(event.powerUpType)) return;
      if (!Number.isInteger(event.x) || !Number.isInteger(event.y)) return;
      state.powerUps.push(
        new PowerUp(this.newId('power'), event.x, event.y, event.powerUpType),
      );
      state.powerUpVersion++;
      return;
    }

    if (event.type === 'powerup_collected') {
      state.powerUps = state.powerUps.filter(
        (item) => !(item.x === event.x && item.y === event.y),
      );
      state.powerUpVersion++;
      if (event.stats) {
        const player = state.players.get(event.playerId);
        if (player) {
          player.setStats(event.stats);
        }
      }
      return;
    }

    if (event.type === 'player_hit') {
      const player = state.players.get(event.playerId);
      if (player) {
        player.setServerState(event.lives, event.alive);
      }
      return;
    }

    if (event.type === 'game_over') {
      const winnerId = event.winnerId ?? null;
      if (winnerId !== null && !state.players.has(winnerId)) return;

      state.winner = winnerId;
      this.announced = true;
    }
  }

  emit(fact) {
    this.eventHandler?.(fact);
  }

  newId(prefix) {
    return `${prefix}-${this.nextId++}`;
  }

  tileOf(player) {
    return {
      x: Math.floor((player.x + PLAYER_SIZE / 2) / TILE_SIZE),
      y: Math.floor((player.y + PLAYER_SIZE / 2) / TILE_SIZE),
    };
  }
}
