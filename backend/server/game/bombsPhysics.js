// Server-authoritative bomb pushing & sliding physics

const { TILE_SIZE, PLAYER_SIZE, PUSH_SPEED } = require('./config');
const { rectsOverlap } = require('./grid');

function isBombTileBlocked(room, bomb, tx, ty) {
  if (!room.map.isInsideMap(tx, ty)) return true;
  if (room.map.isWall(tx, ty)) return true;
  if (room.map.isBlock(tx, ty)) return true;

  const gs = room.gameState;
  const rx = tx * TILE_SIZE;
  const ry = ty * TILE_SIZE;

  // Another bomb blocking that tile
  if (
    gs.bombs.some((other) => {
      if (other.id === bomb.id) return false;
      const ox = typeof other.px === 'number' ? other.px : other.x * TILE_SIZE;
      const oy = typeof other.py === 'number' ? other.py : other.y * TILE_SIZE;
      return rectsOverlap(rx, ry, TILE_SIZE, TILE_SIZE, ox, oy, TILE_SIZE, TILE_SIZE);
    })
  ) {
    return true;
  }

  // A living player blocking that tile
  if (
    room.players.some(
      (p) =>
        p.alive &&
        !p.ghost &&
        !p.eliminated &&
        rectsOverlap(rx, ry, TILE_SIZE, TILE_SIZE, p.x, p.y, PLAYER_SIZE, PLAYER_SIZE),
    )
  ) {
    return true;
  }

  return false;
}

// Start a bomb sliding in (dx, dy) if the player with bombPush bumps into it
function tryPushBomb(room, player, dx, dy, broadcast) {
  if (!player.alive || player.ghost || player.eliminated || !player.bombPush) return false;
  if (Math.abs(dx) + Math.abs(dy) !== 1) return false;

  const gs = room.gameState;
  const nextX = player.x + dx * Math.max(1, player.speed);
  const nextY = player.y + dy * Math.max(1, player.speed);

  for (const bomb of gs.bombs) {
    if (bomb.vx || bomb.vy) continue; // already sliding

    const bx = typeof bomb.px === 'number' ? bomb.px : bomb.x * TILE_SIZE;
    const by = typeof bomb.py === 'number' ? bomb.py : bomb.y * TILE_SIZE;

    // Player must be stepping INTO this bomb (not already overlapping it)
    const nowOverlaps = rectsOverlap(
      nextX,
      nextY,
      PLAYER_SIZE,
      PLAYER_SIZE,
      bx,
      by,
      TILE_SIZE,
      TILE_SIZE,
    );
    const alreadyOverlaps = rectsOverlap(
      player.x,
      player.y,
      PLAYER_SIZE,
      PLAYER_SIZE,
      bx,
      by,
      TILE_SIZE,
      TILE_SIZE,
    );

    if (!nowOverlaps || alreadyOverlaps) continue;

    const targetX = bomb.x + dx;
    const targetY = bomb.y + dy;
    if (isBombTileBlocked(room, bomb, targetX, targetY)) return false;

    bomb.px = bx;
    bomb.py = by;
    bomb.vx = dx * PUSH_SPEED;
    bomb.vy = dy * PUSH_SPEED;

    broadcast?.(room, {
      type: 'bomb_moved',
      bombId: bomb.id,
      x: bomb.x,
      y: bomb.y,
      px: bomb.px,
      py: bomb.py,
    });
    return true;
  }

  return false;
}

// Move all sliding bombs each tick, stopping cleanly at walls, blocks, bombs, players, or edges
function advanceSlidingBombs(room, broadcast) {
  const gs = room.gameState;
  if (!gs) return;

  for (const bomb of gs.bombs) {
    if (!bomb.vx && !bomb.vy) continue;

    const curPx = typeof bomb.px === 'number' ? bomb.px : bomb.x * TILE_SIZE;
    const curPy = typeof bomb.py === 'number' ? bomb.py : bomb.y * TILE_SIZE;
    const nextPx = curPx + bomb.vx;
    const nextPy = curPy + bomb.vy;

    const dx = Math.sign(bomb.vx);
    const dy = Math.sign(bomb.vy);

    // Leading tile check
    const leadCol = dx > 0
      ? Math.floor((nextPx + TILE_SIZE - 1) / TILE_SIZE)
      : Math.floor(nextPx / TILE_SIZE);
    const leadRow = dy > 0
      ? Math.floor((nextPy + TILE_SIZE - 1) / TILE_SIZE)
      : Math.floor(nextPy / TILE_SIZE);

    const outOfBounds =
      nextPx < 0 ||
      nextPy < 0 ||
      nextPx + TILE_SIZE > room.map.width * TILE_SIZE ||
      nextPy + TILE_SIZE > room.map.height * TILE_SIZE;

    const hitTerrain =
      outOfBounds ||
      !room.map.isInsideMap(leadCol, leadRow) ||
      room.map.isWall(leadCol, leadRow) ||
      room.map.isBlock(leadCol, leadRow);

    const hitOtherBomb = gs.bombs.some((other) => {
      if (other.id === bomb.id) return false;
      const ox = typeof other.px === 'number' ? other.px : other.x * TILE_SIZE;
      const oy = typeof other.py === 'number' ? other.py : other.y * TILE_SIZE;
      return rectsOverlap(nextPx, nextPy, TILE_SIZE, TILE_SIZE, ox, oy, TILE_SIZE, TILE_SIZE);
    });

    const hitPlayer = room.players.some(
      (p) =>
        p.alive &&
        !p.ghost &&
        !p.eliminated &&
        rectsOverlap(nextPx, nextPy, TILE_SIZE, TILE_SIZE, p.x, p.y, PLAYER_SIZE, PLAYER_SIZE),
    );

    if (hitTerrain || hitOtherBomb || hitPlayer) {
      bomb.x = Math.round(curPx / TILE_SIZE);
      bomb.y = Math.round(curPy / TILE_SIZE);
      bomb.px = bomb.x * TILE_SIZE;
      bomb.py = bomb.y * TILE_SIZE;
      bomb.vx = 0;
      bomb.vy = 0;
    } else {
      bomb.px = nextPx;
      bomb.py = nextPy;
      bomb.x = Math.round(nextPx / TILE_SIZE);
      bomb.y = Math.round(nextPy / TILE_SIZE);
    }

    broadcast(room, {
      type: 'bomb_moved',
      bombId: bomb.id,
      x: bomb.x,
      y: bomb.y,
      px: bomb.px,
      py: bomb.py,
    });
  }
}

module.exports = {
  tryPushBomb,
  advanceSlidingBombs,
};
