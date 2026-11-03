// Invincibility frame countdown and ghost revive checks

const { TICK_MS, INVULN_MS, GHOST_REVIVE_LIVES, REVIVE_ANY_IN_FFA } = require('./config');
const { playersOverlap } = require('./grid');
const { playerStats } = require('./playerStats');

function advanceInvulnerability(room) {
  room.players.forEach((player) => {
    if ((player.invulnMs || 0) > 0) {
      player.invulnMs = Math.max(0, player.invulnMs - TICK_MS);
    }
  });
}

function canRevive(room, ghost, savior) {
  if (savior.id === ghost.id) return false;
  if (!savior.alive || savior.ghost || savior.eliminated) return false;

  if (room.mode === 'coop' || room.mode === 'team') {
    return Boolean(ghost.team && savior.team && ghost.team === savior.team);
  }

  return REVIVE_ANY_IN_FFA;
}

function checkGhostRevives(room, broadcast) {
  for (const ghost of room.players) {
    if (!ghost.ghost || ghost.alive || ghost.eliminated) continue;

    for (const savior of room.players) {
      if (!canRevive(room, ghost, savior)) continue;
      if (!playersOverlap(ghost, savior)) continue;

      ghost.alive = true;
      ghost.ghost = false;
      ghost.eliminated = false;
      ghost.lives = GHOST_REVIVE_LIVES;
      ghost.invulnMs = INVULN_MS;

      broadcast(room, {
        type: 'player_revived',
        playerId: ghost.id,
        revivedBy: savior.id,
        lives: ghost.lives,
        alive: true,
        ghost: false,
        eliminated: false,
        invulnMs: ghost.invulnMs,
        stats: playerStats(ghost),
      });
      break;
    }
  }
}

module.exports = {
  advanceInvulnerability,
  checkGhostRevives,
};
