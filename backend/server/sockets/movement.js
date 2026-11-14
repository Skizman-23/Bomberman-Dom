const { broadcastToRoom } = require('./broadcast');
const { TILE_SIZE, PLAYER_SIZE, GHOST_SPEED, CORNER_ASSIST_PX } = require('../game/config');
const { tryPushBomb } = require('../game/bombsPhysics');

const LANE_OFFSET = (TILE_SIZE - PLAYER_SIZE) / 2;

function tryStepAxis(map, x, y, dx, dy, speed, moveOptions) {
  for (let step = speed; step >= 1; step--) {
    const newX = x + dx * step;
    const newY = y + dy * step;
    if (map.canMoveTo(newX, newY, PLAYER_SIZE, PLAYER_SIZE, moveOptions)) {
      return { x: newX, y: newY };
    }
  }
  return null;
}

// Smoothly nudge a player toward the nearest open corridor lane when clipping the
// edge of a pillar or crate (classic Bomberman corner-sliding feel).
function tryCornerAssist(map, player, dx, dy, speed, moveOptions) {
  if (Math.abs(dx) + Math.abs(dy) !== 1) return null;

  if (dx !== 0) {
    const baseLane = Math.round((player.y - LANE_OFFSET) / TILE_SIZE);
    const candidates = [baseLane, baseLane - 1, baseLane + 1];

    let bestLaneY = null;
    let bestDist = Infinity;

    for (const laneRow of candidates) {
      const laneY = laneRow * TILE_SIZE + LANE_OFFSET;
      const dist = Math.abs(laneY - player.y);
      if (dist === 0 || dist > CORNER_ASSIST_PX || dist >= bestDist) continue;

      // Only nudge toward a lane that actually opens forward in direction dx
      if (!map.canMoveTo(player.x + dx, laneY, PLAYER_SIZE, PLAYER_SIZE, moveOptions)) {
        continue;
      }

      const nudgeDir = Math.sign(laneY - player.y);
      const nudgeStep = Math.min(speed, dist);
      if (map.canMoveTo(player.x, player.y + nudgeDir * nudgeStep, PLAYER_SIZE, PLAYER_SIZE, moveOptions)) {
        bestDist = dist;
        bestLaneY = player.y + nudgeDir * nudgeStep;
      }
    }

    if (bestLaneY !== null) {
      // If nudging immediately clears forward motion, step forward slightly too
      const nudgedForward = map.canMoveTo(player.x + dx, bestLaneY, PLAYER_SIZE, PLAYER_SIZE, moveOptions);
      return {
        x: nudgedForward ? player.x + dx : player.x,
        y: bestLaneY,
      };
    }
  } else {
    const baseLane = Math.round((player.x - LANE_OFFSET) / TILE_SIZE);
    const candidates = [baseLane, baseLane - 1, baseLane + 1];

    let bestLaneX = null;
    let bestDist = Infinity;

    for (const laneCol of candidates) {
      const laneX = laneCol * TILE_SIZE + LANE_OFFSET;
      const dist = Math.abs(laneX - player.x);
      if (dist === 0 || dist > CORNER_ASSIST_PX || dist >= bestDist) continue;

      if (!map.canMoveTo(laneX, player.y + dy, PLAYER_SIZE, PLAYER_SIZE, moveOptions)) {
        continue;
      }

      const nudgeDir = Math.sign(laneX - player.x);
      const nudgeStep = Math.min(speed, dist);
      if (map.canMoveTo(player.x + nudgeDir * nudgeStep, player.y, PLAYER_SIZE, PLAYER_SIZE, moveOptions)) {
        bestDist = dist;
        bestLaneX = player.x + nudgeDir * nudgeStep;
      }
    }

    if (bestLaneX !== null) {
      const nudgedForward = map.canMoveTo(bestLaneX, player.y + dy, PLAYER_SIZE, PLAYER_SIZE, moveOptions);
      return {
        x: bestLaneX,
        y: nudgedForward ? player.y + dy : player.y,
      };
    }
  }

  return null;
}

function move(player, roomManager, msg) {
  const room = roomManager.getRoom(player.roomId);

  if (!room || room.state !== 'playing' || !room.map || !room.gameState) {
    return;
  }

  // Eliminated spectators cannot move; ghosts CAN move
  if (player.eliminated || (!player.alive && !player.ghost)) {
    return;
  }

  const dx = msg.dx;
  const dy = msg.dy;

  if (![-1, 0, 1].includes(dx) || ![-1, 0, 1].includes(dy)) {
    return;
  }

  if (dx === 0 && dy === 0) {
    return;
  }

  const speed = player.ghost ? GHOST_SPEED : Math.max(1, player.speed);
  const moveOptions = {
    passBlocks: Boolean(player.ghost || player.blockPass),
    passBombs: Boolean(player.ghost || player.bombPass),
    bombs: room.gameState.bombs,
    fromX: player.x,
    fromY: player.y,
  };

  let next = tryStepAxis(room.map, player.x, player.y, dx, dy, speed, moveOptions);

  // Diagonal wall-sliding: if blocked diagonally, glide along whichever open axis works
  if (!next && dx !== 0 && dy !== 0) {
    next =
      tryStepAxis(room.map, player.x, player.y, dx, 0, speed, moveOptions) ||
      tryStepAxis(room.map, player.x, player.y, 0, dy, speed, moveOptions);
  }

  // Corner-assist lane nudging for silky turns around pillars and crates
  if (!next && dx !== 0 !== (dy !== 0)) {
    next = tryCornerAssist(room.map, player, dx, dy, speed, moveOptions);
  }

  if (!next) {
    // Living players with bombPush can kick/slide a bomb they run into
    if (player.alive && !player.ghost && player.bombPush) {
      tryPushBomb(room, player, dx, dy, broadcastToRoom);
    }
    return;
  }

  player.x = next.x;
  player.y = next.y;

  broadcastToRoom(room, {
    type: 'player_moved',
    playerId: player.id,
    x: player.x,
    y: player.y,
  });
}

module.exports = { move };
