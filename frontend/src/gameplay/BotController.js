import { TILE_SIZE, PLAYER_SIZE } from '../world/map/Map.js';
import {
  CELL_EMPTY,
  CELL_WALL,
  CELL_BLOCK,
  movePlayerWithSlide,
} from '../world/map/Collision.js';

const MAX_CELLS = 15 * 13;
const DIRS_DX = [0, 0, -1, 1];
const DIRS_DY = [-1, 1, 0, 0];

const STATE_ESCAPE = 0;
const STATE_ATTACK = 1;
const STATE_ROAM = 2;

export class BotController {
  constructor(botIds = []) {
    this.bots = new Map();
    for (let i = 0; i < botIds.length; i++) {
      this.bots.set(botIds[i], {
        state: STATE_ROAM,
        dx: 0,
        dy: 0,
        decisionTimer: i * 45, // Staggered initial ticks across bots
        bombCooldown: 300 + i * 100,
        lastTileIdx: -1,
      });
    }

    // Zero-allocation scratch buffers reused across all bots & frames
    this._dangerGrid = new Uint8Array(MAX_CELLS);
    this._simDangerGrid = new Uint8Array(MAX_CELLS);
    this._bombGrid = new Uint8Array(MAX_CELLS);
    this._powerGrid = new Uint8Array(MAX_CELLS);
    this._bfsQueue = new Int16Array(MAX_CELLS);
    this._bfsDist = new Int16Array(MAX_CELLS);
    this._bfsFirstDir = new Int8Array(MAX_CELLS);
    this._dangerKey = '';
  }

  update(step, state, placeBombFn) {
    const map = state.map;
    if (!map) return;

    this._syncHazardGrids(state, map);

    for (const [id, ai] of this.bots) {
      const bot = state.players.get(id);
      if (!bot || !bot.alive) continue;

      if (ai.bombCooldown > 0) ai.bombCooldown -= step;
      ai.decisionTimer -= step;

      const cx = Math.floor((bot.x + PLAYER_SIZE * 0.5) / TILE_SIZE);
      const cy = Math.floor((bot.y + PLAYER_SIZE * 0.5) / TILE_SIZE);
      const curIdx = cy * map.width + cx;
      const inDanger = this._isPlayerInDanger(bot, map);

      if (inDanger && ai.state !== STATE_ESCAPE) {
        ai.state = STATE_ESCAPE;
        ai.decisionTimer = 0;
      } else if (curIdx !== ai.lastTileIdx) {
        ai.lastTileIdx = curIdx;
        ai.decisionTimer = 0;
      }

      if (ai.decisionTimer <= 0) {
        ai.decisionTimer = inDanger ? 95 : 140;
        this._decide(bot, ai, cx, cy, curIdx, inDanger, state, placeBombFn);
      }

      if (ai.dx !== 0 || ai.dy !== 0) {
        bot.setFacing(ai.dx, ai.dy);
        const moved = movePlayerWithSlide(bot, ai.dx, ai.dy, map, state.bombs);
        if (!moved) {
          ai.decisionTimer = 0;
        }
      }
    }
  }

  _syncHazardGrids(state, map) {
    const w = map.width;
    const h = map.height;
    const total = w * h;

    this._dangerGrid.fill(0, 0, total);
    this._bombGrid.fill(0, 0, total);
    this._powerGrid.fill(0, 0, total);

    for (let i = 0; i < state.bombs.length; i++) {
      const b = state.bombs[i];
      if (b.x < 0 || b.y < 0 || b.x >= w || b.y >= h) continue;
      this._bombGrid[b.y * w + b.x] = 1;
      this._markBlastCross(this._dangerGrid, b.x, b.y, b.range, map);
    }

    for (let i = 0; i < state.explosions.length; i++) {
      const e = state.explosions[i];
      if (e.x >= 0 && e.y >= 0 && e.x < w && e.y < h) {
        this._dangerGrid[e.y * w + e.x] = 1;
      }
    }

    for (let i = 0; i < state.powerUps.length; i++) {
      const p = state.powerUps[i];
      if (p.x >= 0 && p.y >= 0 && p.x < w && p.y < h) {
        this._powerGrid[p.y * w + p.x] = 1;
      }
    }
  }

  _markBlastCross(grid, bx, by, range, map) {
    const w = map.width;
    const h = map.height;
    grid[by * w + bx] = 1;

    for (let d = 0; d < 4; d++) {
      const ddx = DIRS_DX[d];
      const ddy = DIRS_DY[d];
      for (let s = 1; s <= range; s++) {
        const tx = bx + ddx * s;
        const ty = by + ddy * s;
        if (tx < 0 || ty < 0 || tx >= w || ty >= h) break;
        const cell = map.grid[ty * w + tx];
        if (cell === CELL_WALL) break;
        grid[ty * w + tx] = 1;
        if (cell === CELL_BLOCK) break;
      }
    }
  }

  _isPlayerInDanger(bot, map) {
    const startCol = Math.floor(bot.x / TILE_SIZE);
    const endCol = Math.ceil((bot.x + PLAYER_SIZE) / TILE_SIZE) - 1;
    const startRow = Math.floor(bot.y / TILE_SIZE);
    const endRow = Math.ceil((bot.y + PLAYER_SIZE) / TILE_SIZE) - 1;
    const w = map.width;

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        if (c >= 0 && r >= 0 && c < w && r < map.height) {
          if (this._dangerGrid[r * w + c] !== 0) return true;
        }
      }
    }
    return false;
  }

  _decide(bot, ai, cx, cy, curIdx, inDanger, state, placeBombFn) {
    const map = state.map;

    // 1. ESCAPE (highest priority)
    if (inDanger) {
      ai.state = STATE_ESCAPE;
      const escDir = this._findEscapeDir(cx, cy, map, this._dangerGrid, 5);
      if (escDir !== -1) {
        ai.dx = DIRS_DX[escDir];
        ai.dy = DIRS_DY[escDir];
        return;
      }
      // Fallback: step onto any walkable neighbor not actively exploding
      const fallback = this._pickWalkableFallback(cx, cy, map);
      ai.dx = fallback !== -1 ? DIRS_DX[fallback] : 0;
      ai.dy = fallback !== -1 ? DIRS_DY[fallback] : 0;
      return;
    }

    // 2. ATTACK / DESTROY (if safe escape route exists after placing bomb)
    if (ai.bombCooldown <= 0 && this._countBotBombs(bot.id, state.bombs) < bot.bombs && this._bombGrid[curIdx] === 0) {
      if (this._hasBombTarget(bot, cx, cy, state) && this._canEscapeSimulatedBomb(cx, cy, bot.flameRange, map)) {
        if (placeBombFn(bot)) {
          ai.bombCooldown = 700;
          ai.state = STATE_ESCAPE;
          this._syncHazardGrids(state, map);
          const escDir = this._findEscapeDir(cx, cy, map, this._dangerGrid, 5);
          ai.dx = escDir !== -1 ? DIRS_DX[escDir] : 0;
          ai.dy = escDir !== -1 ? DIRS_DY[escDir] : 0;
          return;
        }
      }
    }

    // 3. ROAM / SEEK (power-ups first, then closest enemy or breakable crate)
    ai.state = STATE_ROAM;
    const seekDir = this._findSeekDir(bot, cx, cy, state);
    if (seekDir !== -1) {
      ai.dx = DIRS_DX[seekDir];
      ai.dy = DIRS_DY[seekDir];
    } else {
      ai.dx = 0;
      ai.dy = 0;
    }
  }

  _countBotBombs(botId, bombs) {
    let count = 0;
    for (let i = 0; i < bombs.length; i++) {
      if (bombs[i].ownerId === botId) count++;
    }
    return count;
  }

  _hasBombTarget(bot, cx, cy, state) {
    const map = state.map;
    const w = map.width;
    const h = map.height;

    for (let d = 0; d < 4; d++) {
      const ddx = DIRS_DX[d];
      const ddy = DIRS_DY[d];
      for (let s = 1; s <= bot.flameRange; s++) {
        const tx = cx + ddx * s;
        const ty = cy + ddy * s;
        if (tx < 0 || ty < 0 || tx >= w || ty >= h) break;
        const cell = map.grid[ty * w + tx];
        if (cell === CELL_WALL) break;
        if (cell === CELL_BLOCK) return true;

        for (const other of state.players.values()) {
          if (other.id === bot.id || !other.alive) continue;
          const ox = Math.floor((other.x + PLAYER_SIZE * 0.5) / TILE_SIZE);
          const oy = Math.floor((other.y + PLAYER_SIZE * 0.5) / TILE_SIZE);
          if (ox === tx && oy === ty) return true;
        }
      }
    }
    return false;
  }

  _canEscapeSimulatedBomb(bx, by, range, map) {
    const total = map.width * map.height;
    this._simDangerGrid.set(this._dangerGrid.subarray(0, total));
    this._markBlastCross(this._simDangerGrid, bx, by, range, map);
    return this._findEscapeDir(bx, by, map, this._simDangerGrid, 4, bx, by) !== -1;
  }

  _findEscapeDir(sx, sy, map, dangerGrid, maxDepth, extraBombX = -1, extraBombY = -1) {
    const w = map.width;
    const h = map.height;
    const total = w * h;
    const startIdx = sy * w + sx;

    this._bfsDist.fill(-1, 0, total);
    this._bfsFirstDir.fill(-1, 0, total);

    let head = 0;
    let tail = 0;
    this._bfsQueue[tail++] = startIdx;
    this._bfsDist[startIdx] = 0;

    while (head < tail) {
      const idx = this._bfsQueue[head++];
      const dist = this._bfsDist[idx];

      if (dist > 0 && dangerGrid[idx] === 0) {
        return this._bfsFirstDir[idx];
      }
      if (dist >= maxDepth) continue;

      const cx = idx % w;
      const cy = (idx / w) | 0;

      for (let d = 0; d < 4; d++) {
        const nx = cx + DIRS_DX[d];
        const ny = cy + DIRS_DY[d];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const nIdx = ny * w + nx;
        if (this._bfsDist[nIdx] !== -1) continue;
        if (map.grid[nIdx] !== CELL_EMPTY) continue;
        if (this._bombGrid[nIdx] !== 0) continue;
        if (nx === extraBombX && ny === extraBombY) continue;

        this._bfsDist[nIdx] = dist + 1;
        this._bfsFirstDir[nIdx] = dist === 0 ? d : this._bfsFirstDir[idx];
        this._bfsQueue[tail++] = nIdx;
      }
    }

    return -1;
  }

  _findSeekDir(bot, sx, sy, state) {
    const map = state.map;
    const w = map.width;
    const h = map.height;
    const total = w * h;
    const startIdx = sy * w + sx;

    // 1. Bounded BFS for reachable safe power-ups
    this._bfsDist.fill(-1, 0, total);
    this._bfsFirstDir.fill(-1, 0, total);

    let head = 0;
    let tail = 0;
    this._bfsQueue[tail++] = startIdx;
    this._bfsDist[startIdx] = 0;

    let bestEnemyDist = 9999;
    let bestEnemyDir = -1;

    // Find closest living enemy position
    let targetX = -1;
    let targetY = -1;
    let minManhattan = 9999;
    for (const other of state.players.values()) {
      if (other.id === bot.id || !other.alive) continue;
      const ox = Math.floor((other.x + PLAYER_SIZE * 0.5) / TILE_SIZE);
      const oy = Math.floor((other.y + PLAYER_SIZE * 0.5) / TILE_SIZE);
      const m = Math.abs(ox - sx) + Math.abs(oy - sy);
      if (m < minManhattan) {
        minManhattan = m;
        targetX = ox;
        targetY = oy;
      }
    }

    while (head < tail) {
      const idx = this._bfsQueue[head++];
      const dist = this._bfsDist[idx];

      if (dist > 0 && this._powerGrid[idx] === 1) {
        return this._bfsFirstDir[idx];
      }

      if (dist > 0 && targetX !== -1) {
        const cx = idx % w;
        const cy = (idx / w) | 0;
        const score = Math.abs(cx - targetX) + Math.abs(cy - targetY);
        if (score < bestEnemyDist) {
          bestEnemyDist = score;
          bestEnemyDir = this._bfsFirstDir[idx];
        }
      }

      if (dist >= 6) continue;

      const cx = idx % w;
      const cy = (idx / w) | 0;

      for (let d = 0; d < 4; d++) {
        const nx = cx + DIRS_DX[d];
        const ny = cy + DIRS_DY[d];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const nIdx = ny * w + nx;
        if (this._bfsDist[nIdx] !== -1) continue;
        if (map.grid[nIdx] !== CELL_EMPTY) continue;
        if (this._bombGrid[nIdx] !== 0) continue;
        if (this._dangerGrid[nIdx] !== 0) continue;

        this._bfsDist[nIdx] = dist + 1;
        this._bfsFirstDir[nIdx] = dist === 0 ? d : this._bfsFirstDir[idx];
        this._bfsQueue[tail++] = nIdx;
      }
    }

    if (bestEnemyDir !== -1) return bestEnemyDir;
    return this._pickSafeRandomNeighbor(sx, sy, map);
  }

  _pickSafeRandomNeighbor(sx, sy, map) {
    const w = map.width;
    const h = map.height;
    const offset = (Math.random() * 4) | 0;
    for (let i = 0; i < 4; i++) {
      const d = (offset + i) & 3;
      const nx = sx + DIRS_DX[d];
      const ny = sy + DIRS_DY[d];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const idx = ny * w + nx;
      if (map.grid[idx] === CELL_EMPTY && this._bombGrid[idx] === 0 && this._dangerGrid[idx] === 0) {
        return d;
      }
    }
    return -1;
  }

  _pickWalkableFallback(sx, sy, map) {
    const w = map.width;
    const h = map.height;
    for (let d = 0; d < 4; d++) {
      const nx = sx + DIRS_DX[d];
      const ny = sy + DIRS_DY[d];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const idx = ny * w + nx;
      if (map.grid[idx] === CELL_EMPTY && this._bombGrid[idx] === 0) {
        return d;
      }
    }
    return -1;
  }
}
