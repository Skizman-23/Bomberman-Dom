import { TILE_SIZE, PLAYER_SIZE } from '../world/map/Map.js';
import { BOMB_TIMER, EXPLOSION_DURATION, MAX_RANGE } from '../shared/constants.js';
import { CLIENT_EVENTS, SERVER_EVENTS } from '../shared/events.js';
import { sfx } from '../shared/audio.js';
import { Bomb } from './Bomb.js';
import { Explosion } from './Explosion.js';
import { PowerUp, POWERUP_TYPES } from './PowerUp.js';

export { MAX_RANGE };

export class BombManager {
  constructor({ onShake } = {}) {
    this.nextId = 1;
    this.eventHandler = null;
    this.onShake = onShake || null;
    this.announced = false;
  }

  onEvent(callback) {
    this.eventHandler = callback;
  }

  placeBomb(player, state) {
    if (!player?.alive || player.ghost || player.eliminated || !state) return;

    const tile = this.tileOf(player);
    const taken = state.bombs.some((bomb) => bomb.x === tile.x && bomb.y === tile.y);
    if (taken) return;

    this.emit({ type: CLIENT_EVENTS.PLACE_BOMB });
  }

  detonateBomb(player) {
    if (!player?.alive || player.ghost || player.eliminated || !player.detonator) return;
    this.emit({ type: CLIENT_EVENTS.DETONATE_BOMB });
  }

  update(frameTime, state, map) {
    if (!state || !map) return;

    state.bombs.forEach((bomb) => bomb.tick(frameTime));
    state.bombs = state.bombs.filter((bomb) => !bomb.expired);

    state.explosions.forEach((explosion) => explosion.tick(frameTime));
    state.explosions = state.explosions.filter((explosion) => !explosion.expired);

    state.players.forEach((p) => p.tickInvuln?.(frameTime));
  }

  applyRemote(event, state) {
    if (!event || !state) return;

    if (event.type === SERVER_EVENTS.PLACE_BOMB) {
      const range = Math.max(1, Math.min(MAX_RANGE, event.range || 1));
      const bombId = event.bombId || this.newId('bomb');
      const exists = state.bombs.some((b) => b.id === bombId || (b.x === event.x && b.y === event.y));
      if (!exists) {
        state.bombs.push(
          new Bomb(
            bombId,
            event.playerId,
            event.x,
            event.y,
            range,
            event.timer || BOMB_TIMER,
            event.px,
            event.py,
          ),
        );
        sfx.playBombDrop();
      }
      return;
    }

    if (event.type === SERVER_EVENTS.BOMB_MOVED) {
      const bomb = state.bombs.find((b) => b.id === event.bombId);
      if (bomb) {
        bomb.x = event.x;
        bomb.y = event.y;
        if (typeof event.px === 'number') bomb.px = event.px;
        if (typeof event.py === 'number') bomb.py = event.py;
      }
      return;
    }

    if (event.type === SERVER_EVENTS.EXPLOSION) {
      (event.tiles || []).forEach((tile) => {
        state.explosions.push(
          new Explosion(this.newId('exp'), tile.x, tile.y, EXPLOSION_DURATION),
        );
      });

      if (event.bombId) {
        state.bombs = state.bombs.filter((b) => b.id !== event.bombId);
      } else if (event.tiles && event.tiles.length > 0) {
        const origin = event.tiles[0];
        state.bombs = state.bombs.filter(
          (b) => !(b.x === origin.x && b.y === origin.y),
        );
      }

      sfx.playExplosion();
      this.onShake?.();
      return;
    }

    if (event.type === SERVER_EVENTS.BLOCK_DESTROYED) {
      if (state.map) {
        state.map.tiles = state.map.tiles.filter(
          (t) => !(t.type === 'block' && t.x === event.x && t.y === event.y),
        );
      }
      sfx.playBlockBreak();
      return;
    }

    if (event.type === SERVER_EVENTS.POWERUP_SPAWN) {
      if (!POWERUP_TYPES.includes(event.powerUpType)) return;
      if (!Number.isInteger(event.x) || !Number.isInteger(event.y)) return;
      const puId = event.id || this.newId('power');
      if (!state.powerUps.some((p) => p.id === puId)) {
        state.powerUps.push(new PowerUp(puId, event.x, event.y, event.powerUpType));
      }
      return;
    }

    if (event.type === SERVER_EVENTS.POWERUP_COLLECTED) {
      state.powerUps = state.powerUps.filter((item) =>
        event.id ? item.id !== event.id : !(item.x === event.x && item.y === event.y),
      );
      if (event.stats) {
        const player = state.players.get(event.playerId);
        if (player) player.setStats(event.stats);
      }
      sfx.playPowerUp();
      return;
    }

    if (event.type === SERVER_EVENTS.PLAYER_HIT) {
      const player = state.players.get(event.playerId);
      if (player) {
        if (event.stats) {
          player.setStats(event.stats);
        } else {
          player.setServerState(event.lives, event.alive, event.ghost, event.eliminated, event.invulnMs);
        }
        if (player.isAI && !player.alive) sfx.playPigOink();
        else sfx.playHit();
      }
      return;
    }

    if (event.type === SERVER_EVENTS.PLAYER_REVIVED) {
      const player = state.players.get(event.playerId);
      if (player) {
        if (event.stats) {
          player.setStats(event.stats);
        } else {
          player.setServerState(event.lives, true, false, false, event.invulnMs);
        }
      }
      sfx.playGhostRevive();
      return;
    }

    if (event.type === SERVER_EVENTS.PLAYER_ELIMINATED) {
      const player = state.players.get(event.playerId);
      if (player) {
        if (event.stats) {
          player.setStats(event.stats);
        } else {
          player.setServerState(0, false, false, true, 0);
        }
        if (player.isAI) sfx.playPigOink();
        else sfx.playHit();
      }
      return;
    }

    if (event.type === SERVER_EVENTS.PLAYER_STATS) {
      if (event.stats) {
        const player = state.players.get(event.playerId);
        if (player) player.setStats(event.stats);
      }
      return;
    }

    if (event.type === SERVER_EVENTS.GAME_OVER) {
      state.winner = event.winnerId ?? null;
      state.winningTeam = event.winningTeam ?? null;
      state.mode = event.mode || state.mode;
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
