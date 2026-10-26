// The server owns the map: it generates the layout, sends it to every client,
// and uses it to validate player and AI moves.

const { TILE_SIZE, PLAYER_SIZE } = require('./config');
const { resolveMapId, getMapDefinition } = require('./maps');

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

class GameMap {
  constructor(width, height, { generate = true, mapId = 'classic', rng = Math.random } = {}) {
    this.width = width;
    this.height = height;
    this.tiles = [];

    this.mapId = resolveMapId(mapId, rng);
    this.definition = getMapDefinition(this.mapId);
    this.name = this.definition.name;
    this.description = this.definition.description;
    this.theme = this.definition.theme;
    this.blockDensity = this.definition.blockDensity ?? 0.5;

    this.createWalls();
    if (generate) this.generateBlocks(rng);
  }

  isWall(x, y) {
    return this.definition.isWall(x, y);
  }

  isInsideMap(x, y) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  isBlock(x, y) {
    return this.tiles.some(
      (tile) => tile.type === 'block' && tile.x === x && tile.y === y,
    );
  }

  isSpawn(x, y) {
    return Boolean(this.definition.isSpawn?.(x, y));
  }

  createWalls() {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.isWall(x, y)) this.tiles.push({ x, y, type: 'wall' });
      }
    }
  }

  generateBlocks(rng = Math.random) {
    const definition = this.definition;
    const forced = new Set();
    if (Array.isArray(definition.forcedBlocks)) {
      definition.forcedBlocks.forEach(([x, y]) => {
        if (!this.isWall(x, y) && !this.isSpawn(x, y)) forced.add(`${x},${y}`);
      });
    }

    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.isWall(x, y) || this.isSpawn(x, y)) continue;
        if (definition.noBlock?.(x, y)) continue;

        const preset = Boolean(definition.presetBlockPattern?.(x, y));
        const key = `${x},${y}`;
        if (preset || forced.has(key) || rng() < this.blockDensity) {
          this.tiles.push({ x, y, type: 'block' });
        }
      }
    }
  }

  isWalkableTile(x, y, passBlocks = false) {
    if (!this.isInsideMap(x, y)) return false;
    if (this.isWall(x, y)) return false;
    if (this.isBlock(x, y) && !passBlocks) return false;
    return true;
  }

  // Optional 5th argument lets both humans and AI share identical collision rules:
  // { passBlocks, passBombs, bombs, fromX, fromY }
  // When fromX/fromY overlap a bomb, the mover is allowed to step off it.
  canMoveTo(x, y, width = PLAYER_SIZE, height = PLAYER_SIZE, options = {}) {
    const {
      passBlocks = false,
      passBombs = false,
      bombs = [],
      fromX = null,
      fromY = null,
    } = options || {};

    const left = x;
    const top = y;
    const right = x + width;
    const bottom = y + height;

    if (
      left < 0 ||
      top < 0 ||
      right > this.width * TILE_SIZE ||
      bottom > this.height * TILE_SIZE
    ) {
      return false;
    }

    const startCol = Math.floor(left / TILE_SIZE);
    const endCol = Math.ceil(right / TILE_SIZE) - 1;
    const startRow = Math.floor(top / TILE_SIZE);
    const endRow = Math.ceil(bottom / TILE_SIZE) - 1;

    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        if (!this.isInsideMap(col, row)) return false;
        if (this.isWall(col, row)) return false;
        if (this.isBlock(col, row) && !passBlocks) return false;
      }
    }

    if (!passBombs && bombs && bombs.length) {
      for (const bomb of bombs) {
        const bx = typeof bomb.px === 'number' ? bomb.px : bomb.x * TILE_SIZE;
        const by = typeof bomb.py === 'number' ? bomb.py : bomb.y * TILE_SIZE;

        if (!rectsOverlap(left, top, width, height, bx, by, TILE_SIZE, TILE_SIZE)) {
          continue;
        }

        // Allow stepping off a bomb the player is currently overlapping
        if (
          fromX !== null &&
          fromY !== null &&
          rectsOverlap(fromX, fromY, width, height, bx, by, TILE_SIZE, TILE_SIZE)
        ) {
          continue;
        }

        return false;
      }
    }

    return true;
  }

  // BFS for nearest walkable tile not blocked by wall, block, or bomb
  findNearestFreeTile(startX, startY, bombs = []) {
    const visited = new Set();
    const queue = [{ x: startX, y: startY }];
    visited.add(`${startX},${startY}`);

    const hasBomb = (x, y) => bombs.some((b) => b.x === x && b.y === y);

    while (queue.length) {
      const tile = queue.shift();
      if (this.isWalkableTile(tile.x, tile.y, false) && !hasBomb(tile.x, tile.y)) {
        return tile;
      }

      const nexts = [
        { x: tile.x + 1, y: tile.y },
        { x: tile.x - 1, y: tile.y },
        { x: tile.x, y: tile.y + 1 },
        { x: tile.x, y: tile.y - 1 },
      ];

      for (const n of nexts) {
        const k = `${n.x},${n.y}`;
        if (visited.has(k) || !this.isInsideMap(n.x, n.y)) continue;
        visited.add(k);
        queue.push(n);
      }
    }

    return { x: startX, y: startY };
  }

  removeBlock(x, y) {
    this.tiles = this.tiles.filter(
      (tile) => !(tile.type === 'block' && tile.x === x && tile.y === y),
    );
  }
}

module.exports = { GameMap, TILE_SIZE, PLAYER_SIZE, rectsOverlap };
