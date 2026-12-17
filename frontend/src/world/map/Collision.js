import { TILE_SIZE, PLAYER_SIZE } from './Map.js';

export const CELL_EMPTY = 0;
export const CELL_WALL = 1;
export const CELL_BLOCK = 2;

const SLIDE_TOLERANCE = 18;

export function buildMapGrid(map) {
  const grid = new Uint8Array(map.width * map.height);
  for (let i = 0; i < map.tiles.length; i++) {
    const t = map.tiles[i];
    if (t.x >= 0 && t.y >= 0 && t.x < map.width && t.y < map.height) {
      grid[t.y * map.width + t.x] = t.type === 'wall' ? CELL_WALL : CELL_BLOCK;
    }
  }
  map.grid = grid;
  map.blockVersion = 0;
  return map;
}

export function isSolidTile(map, col, row) {
  if (!map || col < 0 || row < 0 || col >= map.width || row >= map.height) {
    return true;
  }
  return map.grid[row * map.width + col] !== CELL_EMPTY;
}

function hasBombAt(bombs, col, row) {
  if (!bombs) return false;
  for (let i = 0; i < bombs.length; i++) {
    if (bombs[i].x === col && bombs[i].y === row) return true;
  }
  return false;
}

function overlapsRectTile(x, y, col, row) {
  const tx = col * TILE_SIZE;
  const ty = row * TILE_SIZE;
  return (
    x < tx + TILE_SIZE &&
    x + PLAYER_SIZE > tx &&
    y < ty + TILE_SIZE &&
    y + PLAYER_SIZE > ty
  );
}

export function canMoveTo(x, y, map, bombs = null, curX = x, curY = y) {
  if (!map) return false;
  const right = x + PLAYER_SIZE;
  const bottom = y + PLAYER_SIZE;

  if (x < 0 || y < 0 || right > map.width * TILE_SIZE || bottom > map.height * TILE_SIZE) {
    return false;
  }

  const startCol = Math.floor(x / TILE_SIZE);
  const endCol = Math.ceil(right / TILE_SIZE) - 1;
  const startRow = Math.floor(y / TILE_SIZE);
  const endRow = Math.ceil(bottom / TILE_SIZE) - 1;

  for (let row = startRow; row <= endRow; row++) {
    for (let col = startCol; col <= endCol; col++) {
      if (isSolidTile(map, col, row)) return false;
      if (bombs && hasBombAt(bombs, col, row) && !overlapsRectTile(curX, curY, col, row)) {
        return false;
      }
    }
  }
  return true;
}

const slideOut = { dx: 0, dy: 0 };

// Resolves a cardinal move with Bomberman-style corner forgiveness/sliding.
export function resolveCornerSlide(x, y, dx, dy, speed, map, bombs = null) {
  slideOut.dx = 0;
  slideOut.dy = 0;
  if (!map || (dx === 0 && dy === 0)) return slideOut;

  if (canMoveTo(x + dx * speed, y + dy * speed, map, bombs, x, y)) {
    slideOut.dx = dx;
    slideOut.dy = dy;
    return slideOut;
  }

  const centerX = x + PLAYER_SIZE * 0.5;
  const centerY = y + PLAYER_SIZE * 0.5;
  const curCol = Math.floor(centerX / TILE_SIZE);
  const curRow = Math.floor(centerY / TILE_SIZE);

  if (dy !== 0) {
    const targetRow = dy > 0
      ? Math.floor((y + PLAYER_SIZE + dy * speed) / TILE_SIZE)
      : Math.floor((y + dy * speed) / TILE_SIZE);
    const startCol = Math.floor(x / TILE_SIZE);
    const endCol = Math.ceil((x + PLAYER_SIZE) / TILE_SIZE) - 1;

    if (startCol !== endCol) {
      const leftBlocked = isSolidTile(map, startCol, targetRow) || (bombs && hasBombAt(bombs, startCol, targetRow));
      const rightBlocked = isSolidTile(map, endCol, targetRow) || (bombs && hasBombAt(bombs, endCol, targetRow));

      if (leftBlocked && !rightBlocked) {
        const dist = (startCol + 1) * TILE_SIZE - x;
        if (dist <= SLIDE_TOLERANCE && canMoveTo(x + speed, y, map, bombs, x, y)) {
          slideOut.dx = 1;
          return slideOut;
        }
      } else if (rightBlocked && !leftBlocked) {
        const dist = x + PLAYER_SIZE - endCol * TILE_SIZE;
        if (dist <= SLIDE_TOLERANCE && canMoveTo(x - speed, y, map, bombs, x, y)) {
          slideOut.dx = -1;
          return slideOut;
        }
      }
    } else if (!isSolidTile(map, curCol, targetRow)) {
      const laneX = curCol * TILE_SIZE + (TILE_SIZE - PLAYER_SIZE) * 0.5;
      const offset = laneX - x;
      if (Math.abs(offset) > 0.5 && Math.abs(offset) <= SLIDE_TOLERANCE) {
        const dir = Math.sign(offset);
        if (canMoveTo(x + dir * speed, y, map, bombs, x, y)) {
          slideOut.dx = dir;
          return slideOut;
        }
      }
    }
  } else if (dx !== 0) {
    const targetCol = dx > 0
      ? Math.floor((x + PLAYER_SIZE + dx * speed) / TILE_SIZE)
      : Math.floor((x + dx * speed) / TILE_SIZE);
    const startRow = Math.floor(y / TILE_SIZE);
    const endRow = Math.ceil((y + PLAYER_SIZE) / TILE_SIZE) - 1;

    if (startRow !== endRow) {
      const topBlocked = isSolidTile(map, targetCol, startRow) || (bombs && hasBombAt(bombs, targetCol, startRow));
      const bottomBlocked = isSolidTile(map, targetCol, endRow) || (bombs && hasBombAt(bombs, targetCol, endRow));

      if (topBlocked && !bottomBlocked) {
        const dist = (startRow + 1) * TILE_SIZE - y;
        if (dist <= SLIDE_TOLERANCE && canMoveTo(x, y + speed, map, bombs, x, y)) {
          slideOut.dy = 1;
          return slideOut;
        }
      } else if (bottomBlocked && !topBlocked) {
        const dist = y + PLAYER_SIZE - endRow * TILE_SIZE;
        if (dist <= SLIDE_TOLERANCE && canMoveTo(x, y - speed, map, bombs, x, y)) {
          slideOut.dy = -1;
          return slideOut;
        }
      }
    } else if (!isSolidTile(map, targetCol, curRow)) {
      const laneY = curRow * TILE_SIZE + (TILE_SIZE - PLAYER_SIZE) * 0.5;
      const offset = laneY - y;
      if (Math.abs(offset) > 0.5 && Math.abs(offset) <= SLIDE_TOLERANCE) {
        const dir = Math.sign(offset);
        if (canMoveTo(x, y + dir * speed, map, bombs, x, y)) {
          slideOut.dy = dir;
          return slideOut;
        }
      }
    }
  }

  return slideOut;
}

export function movePlayerWithSlide(player, dx, dy, map, bombs = null) {
  const dir = resolveCornerSlide(player.x, player.y, dx, dy, player.speed, map, bombs);
  if (dir.dx === 0 && dir.dy === 0) return false;

  const nx = player.x + dir.dx * player.speed;
  const ny = player.y + dir.dy * player.speed;
  if (!canMoveTo(nx, ny, map, bombs, player.x, player.y)) return false;

  player.x = nx;
  player.y = ny;
  player.lastMoveAt = performance.now();
  return true;
}
