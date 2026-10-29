// Player stats: defaults, power-up application, death drops, and socket payload

const {
  DEFAULT_STATS,
  MAX_SPEED,
  MAX_BOMBS,
  MAX_RANGE,
  MAX_LIVES,
  BOMB_PASS_DURATION_MS,
  BLOCK_PASS_DURATION_MS,
} = require('./config');

function initPlayerStats(player) {
  Object.assign(player, {
    ...DEFAULT_STATS,
    collectedPowerUps: [],
    liveBombs: [],
  });
}

function applyStatDelta(player, type) {
  if (type === 'bomb') player.bombs = Math.min(player.bombs + 1, MAX_BOMBS);
  if (type === 'flame') player.flameRange = Math.min(player.flameRange + 1, MAX_RANGE);
  if (type === 'speed') player.speed = Math.min(player.speed + 1, MAX_SPEED);
  if (type === 'bombPush') player.bombPush = true;
  if (type === 'bombPass') {
    player.bombPass = true;
    player.bombPassMs = BOMB_PASS_DURATION_MS;
  }
  if (type === 'blockPass') {
    player.blockPass = true;
    player.blockPassMs = BLOCK_PASS_DURATION_MS;
  }
  if (type === 'detonator') player.detonator = true;
  if (type === 'oneUp') player.lives = Math.min(player.lives + 1, MAX_LIVES);
}

function applyPowerUp(player, type) {
  if (!Array.isArray(player.collectedPowerUps)) {
    player.collectedPowerUps = [];
  }
  applyStatDelta(player, type);
  player.collectedPowerUps.push(type);
}

// Recompute stat ceilings and boolean abilities from remaining collectedPowerUps
// while keeping current lives and remaining pass timers intact.
function recomputeFromCollected(player) {
  const lives = player.lives;
  const alive = player.alive;
  const ghost = player.ghost;
  const eliminated = player.eliminated;
  const invulnMs = player.invulnMs;
  const prevBombPassMs = Math.max(0, player.bombPassMs || 0);
  const prevBlockPassMs = Math.max(0, player.blockPassMs || 0);
  const prevBombPass = Boolean(player.bombPass);
  const prevBlockPass = Boolean(player.blockPass);
  const collected = Array.isArray(player.collectedPowerUps)
    ? [...player.collectedPowerUps]
    : [];

  Object.assign(player, {
    ...DEFAULT_STATS,
    lives,
    alive,
    ghost,
    eliminated,
    invulnMs,
    collectedPowerUps: collected,
  });

  for (const type of collected) {
    if (type !== 'oneUp') applyStatDelta(player, type);
  }

  // Keep remaining duration (rather than resetting to 10s) when recomputing after a drop
  if (player.bombPass && prevBombPass) {
    player.bombPassMs = prevBombPassMs;
  }
  if (player.blockPass && prevBlockPass) {
    player.blockPassMs = prevBlockPassMs;
  }
}

// Pop one owned power-up when a player dies, returning its type or null
function popDroppedPowerUp(player) {
  if (!Array.isArray(player.collectedPowerUps) || !player.collectedPowerUps.length) {
    return null;
  }

  const index = Math.floor(Math.random() * player.collectedPowerUps.length);
  const [removed] = player.collectedPowerUps.splice(index, 1);
  recomputeFromCollected(player);
  return removed;
}

// Safe plain object to send over WebSocket
function playerStats(player) {
  return {
    lives: player.lives,
    alive: Boolean(player.alive),
    ghost: Boolean(player.ghost),
    eliminated: Boolean(player.eliminated),
    speed: player.speed,
    bombs: player.bombs,
    flameRange: player.flameRange,
    bombPush: Boolean(player.bombPush),
    bombPass: Boolean(player.bombPass),
    blockPass: Boolean(player.blockPass),
    bombPassMs: Math.max(0, Math.round(player.bombPassMs || 0)),
    blockPassMs: Math.max(0, Math.round(player.blockPassMs || 0)),
    detonator: Boolean(player.detonator),
    invulnMs: Math.max(0, Math.round(player.invulnMs || 0)),
    collectedPowerUps: Array.isArray(player.collectedPowerUps)
      ? [...player.collectedPowerUps]
      : [],
    team: player.team || null,
    isAI: Boolean(player.isAI),
  };
}

module.exports = {
  initPlayerStats,
  applyPowerUp,
  popDroppedPowerUp,
  recomputeFromCollected,
  playerStats,
};
