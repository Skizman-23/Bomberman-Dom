import { TILE_SIZE, PLAYER_SIZE } from '../world/map/Map.js';
import {
  CELL_EMPTY,
  CELL_WALL,
  CELL_BLOCK,
  movePlayerWithSlide,
} from '../world/map/Collision.js';
import { Bomb } from './Bomb.js';
import { Explosion } from './Explosion.js';
import { PowerUp, POWERUP_TYPES } from './PowerUp.js';
import { resolveBlastKind, MAX_RANGE } from './BombManager.js';
import { BotController } from './BotController.js';

const MAP_WIDTH = 15;
const MAP_HEIGHT = 13;
const BOMB_TIMER_MS = 3000;
const EXPLOSION_MS = 500;
const DROP_CHANCE = 0.3;
const MAX_SPEED = 5;
const MAX_BOMBS = 8;

const BOT_PROFILES = [
  { id: 'bot-1', nickname: 'ByteBot' },
  { id: 'bot-2', nickname: 'NovaAI' },
  { id: 'bot-3', nickname: 'VoltBot' },
];

export function generateOfflineMap() {
  const tiles = [];
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const isWall =
        x === 0 ||
        y === 0 ||
        x === MAP_WIDTH - 1 ||
        y === MAP_HEIGHT - 1 ||
        (x % 2 === 0 && y % 2 === 0);

      if (isWall) {
        tiles.push({ x, y, type: 'wall' });
        continue;
      }

      const isSpawn =
        (x <= 2 && y <= 2) ||
        (x >= MAP_WIDTH - 3 && y <= 2) ||
        (x <= 2 && y >= MAP_HEIGHT - 3) ||
        (x >= MAP_WIDTH - 3 && y >= MAP_HEIGHT - 3);

      if (!isSpawn && Math.random() < 0.5) {
        tiles.push({ x, y, type: 'block' });
      }
    }
  }
  return { width: MAP_WIDTH, height: MAP_HEIGHT, tiles };
}

export function createOfflineSetup(nickname = 'You') {
  const stats = { lives: 3, alive: true, speed: 2, bombs: 1, flameRange: 1 };
  return {
    localPlayerId: 'local',
    mode: 'offline',
    map: generateOfflineMap(),
    players: [
      { id: 'local', nickname: nickname || 'You', ...stats },
      ...BOT_PROFILES.map((b) => ({ ...b, ...stats })),
    ],
  };
}

export class OfflineMatch {
  constructor() {
    this.bots = new BotController(BOT_PROFILES.map((b) => b.id));
    this.nextId = 1;
    this.finished = false;
  }

  newId(prefix) {
    return `${prefix}-off-${this.nextId++}`;
  }

  placeBomb(player, state) {
    if (!player?.alive || !state?.map) return false;

    const tx = Math.floor((player.x + PLAYER_SIZE * 0.5) / TILE_SIZE);
    const ty = Math.floor((player.y + PLAYER_SIZE * 0.5) / TILE_SIZE);

    let activeCount = 0;
    for (let i = 0; i < state.bombs.length; i++) {
      const b = state.bombs[i];
      if (b.x === tx && b.y === ty) return false;
      if (b.ownerId === player.id) activeCount++;
    }
    if (activeCount >= player.bombs) return false;

    state.bombs.push(
      new Bomb(this.newId('bomb'), player.id, tx, ty, player.flameRange, BOMB_TIMER_MS),
    );
    state.bombVersion++;
    return true;
  }

  update(step, state, input, gameplay, onExplosion) {
    const map = state.map;
    if (!map) return;

    // 1. Capture previous positions for exact alpha render interpolation
    for (const player of state.players.values()) {
      player.capturePrev();
    }

    // 2. Human player input & movement (if alive and match active)
    if (!this.finished) {
      const local = state.players.get(state.localPlayerId);
      if (local?.alive) {
        if (input.consumeBomb()) {
          this.placeBomb(local, state);
        }
        const dir = input.getDirection();
        if (dir.dx !== 0 || dir.dy !== 0) {
          local.setFacing(dir.dx, dir.dy);
          movePlayerWithSlide(local, dir.dx, dir.dy, map, state.bombs);
        }
      }

      // 3. AI Bots FSM update
      this.bots.update(step, state, (bot) => this.placeBomb(bot, state));
    }

    // 4. Advance & detonate bombs
    if (state.bombs.length > 0) {
      const detonated = [];
      for (let i = 0; i < state.bombs.length; i++) {
        const bomb = state.bombs[i];
        bomb.tick(step);
        if (bomb.expired) detonated.push(bomb);
      }

      if (detonated.length > 0) {
        state.bombs = state.bombs.filter((b) => !b.expired);
        state.bombVersion++;

        for (let i = 0; i < detonated.length; i++) {
          this._detonate(detonated[i], state, onExplosion);
        }
      }
    }

    // 5. Advance & expire explosions
    if (state.explosions.length > 0) {
      let anyExpired = false;
      for (let i = 0; i < state.explosions.length; i++) {
        state.explosions[i].tick(step);
        if (state.explosions[i].expired) anyExpired = true;
      }
      if (anyExpired) {
        state.explosions = state.explosions.filter((e) => !e.expired);
        state.explosionVersion++;
      }
    }

    // 6. Power-up collection
    if (state.powerUps.length > 0) {
      this._collectPowerUps(state);
    }

    // 7. Win/loss check
    if (!this.finished) {
      let aliveCount = 0;
      let lastAliveId = null;
      for (const player of state.players.values()) {
        if (player.alive) {
          aliveCount++;
          lastAliveId = player.id;
        }
      }
      if (aliveCount <= 1) {
        this.finished = true;
        state.winner = aliveCount === 1 ? lastAliveId : null;
        gameplay.announced = true;
      }
    }
  }

  _detonate(bomb, state, onExplosion) {
    const map = state.map;
    const w = map.width;
    const h = map.height;
    const covered = [{ x: bomb.x, y: bomb.y }];
    const dirs = [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ];

    for (let d = 0; d < 4; d++) {
      const dx = dirs[d][0];
      const dy = dirs[d][1];
      for (let s = 1; s <= bomb.range; s++) {
        const tx = bomb.x + dx * s;
        const ty = bomb.y + dy * s;
        if (tx < 0 || ty < 0 || tx >= w || ty >= h) break;
        const cell = map.grid[ty * w + tx];
        if (cell === CELL_WALL) break;
        covered.push({ x: tx, y: ty });
        if (cell === CELL_BLOCK) {
          this._destroyBlock(tx, ty, state);
          break;
        }
      }
    }

    const origin = covered[0];
    const tileSet = new Set(covered.map((t) => `${t.x},${t.y}`));
    for (let i = 0; i < covered.length; i++) {
      const t = covered[i];
      const kind = resolveBlastKind(t, origin, tileSet);
      state.explosions.push(new Explosion(this.newId('exp'), t.x, t.y, EXPLOSION_MS, kind));
    }
    state.explosionVersion++;
    onExplosion?.();

    const now = performance.now();
    for (const player of state.players.values()) {
      if (!player.alive || now < player.hitUntil) continue;
      if (this._isPlayerCovered(player, covered)) {
        const nextLives = Math.max(0, player.lives - 1);
        player.setServerState(nextLives, nextLives > 0);
      }
    }
  }

  _destroyBlock(tx, ty, state) {
    const map = state.map;
    map.grid[ty * map.width + tx] = CELL_EMPTY;
    map.tiles = map.tiles.filter((t) => !(t.type === 'block' && t.x === tx && t.y === ty));
    map.blockVersion++;

    if (Math.random() < DROP_CHANCE) {
      const type = POWERUP_TYPES[(Math.random() * POWERUP_TYPES.length) | 0];
      state.powerUps.push(new PowerUp(this.newId('pu'), tx, ty, type));
      state.powerUpVersion++;
    }
  }

  _isPlayerCovered(player, covered) {
    const startCol = Math.floor(player.x / TILE_SIZE);
    const endCol = Math.ceil((player.x + PLAYER_SIZE) / TILE_SIZE) - 1;
    const startRow = Math.floor(player.y / TILE_SIZE);
    const endRow = Math.ceil((player.y + PLAYER_SIZE) / TILE_SIZE) - 1;

    for (let i = 0; i < covered.length; i++) {
      const t = covered[i];
      if (t.x >= startCol && t.x <= endCol && t.y >= startRow && t.y <= endRow) {
        return true;
      }
    }
    return false;
  }

  _collectPowerUps(state) {
    let collectedAny = false;
    for (let i = state.powerUps.length - 1; i >= 0; i--) {
      const pu = state.powerUps[i];
      for (const player of state.players.values()) {
        if (!player.alive) continue;
        const px = Math.floor((player.x + PLAYER_SIZE * 0.5) / TILE_SIZE);
        const py = Math.floor((player.y + PLAYER_SIZE * 0.5) / TILE_SIZE);
        if (px === pu.x && py === pu.y) {
          if (pu.type === 'bomb') {
            player.setStats({ bombs: Math.min(player.bombs + 1, MAX_BOMBS) });
          } else if (pu.type === 'flame') {
            player.setStats({ flameRange: Math.min(player.flameRange + 1, MAX_RANGE) });
          } else if (pu.type === 'speed') {
            player.setStats({ speed: Math.min(player.speed + 1, MAX_SPEED) });
          }
          state.powerUps.splice(i, 1);
          collectedAny = true;
          break;
        }
      }
    }
    if (collectedAny) state.powerUpVersion++;
  }
}
