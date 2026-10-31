// Living (non-ghost, non-eliminated) players pick up power-ups on their tile

const { TICK_MS, TILE_SIZE, PLAYER_SIZE } = require('./config');
const { isCovered, occupiedTiles, rectsOverlap } = require('./grid');
const { applyPowerUp, playerStats } = require('./playerStats');

function isInsideBlock(room, player) {
  if (!room?.map) return false;
  return occupiedTiles(player).some((tile) => room.map.isBlock(tile.x, tile.y));
}

function isInsideBomb(room, player) {
  const bombs = room?.gameState?.bombs;
  if (!bombs || !bombs.length) return false;
  return bombs.some((bomb) => {
    const bx = typeof bomb.px === 'number' ? bomb.px : bomb.x * TILE_SIZE;
    const by = typeof bomb.py === 'number' ? bomb.py : bomb.y * TILE_SIZE;
    return rectsOverlap(
      player.x,
      player.y,
      PLAYER_SIZE,
      PLAYER_SIZE,
      bx,
      by,
      TILE_SIZE,
      TILE_SIZE,
    );
  });
}

function stripPowerUp(player, type) {
  if (!Array.isArray(player.collectedPowerUps)) return;
  player.collectedPowerUps = player.collectedPowerUps.filter((t) => t !== type);
}

// Tick timed pass abilities; if timer hits 0 while overlapping a crate/bomb,
// hold the ability active until the player moves completely clear, then disable.
function advanceTimedPowerUps(room, broadcast) {
  if (!room?.players || !room.map || !room.gameState) return;

  for (const player of room.players) {
    let changed = false;

    if (player.bombPass) {
      if ((player.bombPassMs || 0) > 0) {
        player.bombPassMs = Math.max(0, player.bombPassMs - TICK_MS);
      }
      if ((player.bombPassMs || 0) <= 0 && !isInsideBomb(room, player)) {
        player.bombPass = false;
        player.bombPassMs = 0;
        stripPowerUp(player, 'bombPass');
        changed = true;
      }
    }

    if (player.blockPass) {
      if ((player.blockPassMs || 0) > 0) {
        player.blockPassMs = Math.max(0, player.blockPassMs - TICK_MS);
      }
      if ((player.blockPassMs || 0) <= 0 && !isInsideBlock(room, player)) {
        player.blockPass = false;
        player.blockPassMs = 0;
        stripPowerUp(player, 'blockPass');
        changed = true;
      }
    }

    if (changed && broadcast) {
      broadcast(room, {
        type: 'player_stats',
        playerId: player.id,
        stats: playerStats(player),
      });
    }
  }
}

function collectPowerUps(room, broadcast) {
  const gs = room.gameState;

  gs.powerUps.slice().forEach((powerUp) => {
    for (const player of room.players) {
      if (!player.alive || player.ghost || player.eliminated) continue;
      if (!isCovered(player, [{ x: powerUp.x, y: powerUp.y }])) continue;

      applyPowerUp(player, powerUp.type);
      gs.powerUps = gs.powerUps.filter((p) => p !== powerUp);

      broadcast(room, {
        type: 'powerup_collected',
        id: powerUp.id,
        playerId: player.id,
        x: powerUp.x,
        y: powerUp.y,
        powerUpType: powerUp.type,
        stats: playerStats(player),
      });

      break;
    }
  });
}

module.exports = {
  collectPowerUps,
  advanceTimedPowerUps,
};
