// Resolving bomb blasts: chain reactions, blocks, power-up drops, i-frames, ghost elimination

const {
  TICK_MS,
  EXPLOSION_DURATION,
  DROP_CHANCE,
  POWERUP_TYPES,
  INVULN_MS,
  TEAM_FRIENDLY_FIRE,
} = require('./config');
const { explosionCover, isCovered, tileOf } = require('./grid');
const { newId } = require('./gameState');
const { popDroppedPowerUp, playerStats } = require('./playerStats');

function advanceBombs(gs) {
  const detonated = [];

  gs.bombs.forEach((bomb) => {
    bomb.timer -= TICK_MS;
    if (bomb.timer <= 0) detonated.push(bomb);
  });

  if (detonated.length) {
    gs.bombs = gs.bombs.filter((bomb) => bomb.timer > 0);
  }

  return detonated;
}

function addExplosion(gs, tile) {
  gs.explosions.push({
    id: newId(gs, 'exp'),
    x: tile.x,
    y: tile.y,
    remaining: EXPLOSION_DURATION,
  });
}

function spawnPowerUp(room, gs, tile, type, broadcast) {
  const id = newId(gs, 'pu');
  gs.powerUps.push({
    id,
    x: tile.x,
    y: tile.y,
    type,
  });

  broadcast(room, {
    type: 'powerup_spawn',
    id,
    x: tile.x,
    y: tile.y,
    powerUpType: type,
  });
}

function dropPowerUpFromBlock(room, gs, tile, broadcast) {
  if (Math.random() >= DROP_CHANCE) return;

  const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
  spawnPowerUp(room, gs, tile, type, broadcast);
}

// Drop one power-up when a player loses their last life (becomes a ghost):
// if they collected any, drop one of theirs; otherwise drop a random one.
function dropPowerUpOnDeath(room, gs, player, broadcast) {
  const start = tileOf(player);
  const freeTile = room.map.findNearestFreeTile(start.x, start.y, gs.bombs);
  const owned = popDroppedPowerUp(player);
  const type = owned || POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];

  spawnPowerUp(room, gs, freeTile, type, broadcast);
}

function destroyBlock(room, gs, tile, broadcast) {
  room.map.removeBlock(tile.x, tile.y);
  broadcast(room, { type: 'block_destroyed', x: tile.x, y: tile.y });

  dropPowerUpFromBlock(room, gs, tile, broadcast);
}

function isFriendlyFireBlocked(room, bomb, player) {
  if (TEAM_FRIENDLY_FIRE) return false;
  if (room.mode !== 'team' && room.mode !== 'coop') return false;
  if (!bomb || !bomb.ownerTeam || !player.team) return false;
  if (bomb.ownerId === player.id) return false; // self-damage still applies
  return bomb.ownerTeam === player.team;
}

function damagePlayers(room, covered, bomb, broadcast) {
  const gs = room.gameState;

  room.players.forEach((player) => {
    if (player.eliminated) return;
    if (!player.alive && !player.ghost) return;
    if (!isCovered(player, covered)) return;
    if (isFriendlyFireBlocked(room, bomb, player)) return;
    if ((player.invulnMs || 0) > 0) return;

    // Ghost caught in a blast is permanently eliminated
    if (player.ghost && !player.alive) {
      player.ghost = false;
      player.eliminated = true;
      player.alive = false;
      player.invulnMs = 0;

      broadcast(room, {
        type: 'player_eliminated',
        playerId: player.id,
        lives: 0,
        alive: false,
        ghost: false,
        eliminated: true,
        stats: playerStats(player),
      });
      return;
    }

    // Living player takes 1 heart of damage
    player.lives = Math.max(0, player.lives - 1);

    if (player.lives <= 0) {
      player.alive = false;
      player.ghost = true;
      player.eliminated = false;
      player.invulnMs = INVULN_MS; // brief grace so same-tick chain blast doesn't instant-eliminate

      dropPowerUpOnDeath(room, gs, player, broadcast);

      broadcast(room, {
        type: 'player_hit',
        playerId: player.id,
        lives: 0,
        alive: false,
        ghost: true,
        eliminated: false,
        invulnMs: player.invulnMs,
        stats: playerStats(player),
      });
    } else {
      player.invulnMs = INVULN_MS;

      broadcast(room, {
        type: 'player_hit',
        playerId: player.id,
        lives: player.lives,
        alive: true,
        ghost: false,
        eliminated: false,
        invulnMs: player.invulnMs,
        stats: playerStats(player),
      });
    }
  });
}

// Resolve a bomb and immediately chain-detonate any other live bomb hit by its blast
function detonate(room, initialBomb, broadcast) {
  const gs = room.gameState;
  const map = room.map;
  const queue = [initialBomb];
  const seen = new Set();

  while (queue.length) {
    const bomb = queue.shift();
    if (!bomb || seen.has(bomb.id)) continue;
    seen.add(bomb.id);

    const covered = explosionCover(bomb.x, bomb.y, bomb.range, map);

    covered.forEach((tile) => {
      addExplosion(gs, tile);

      if (map.isBlock(tile.x, tile.y)) {
        destroyBlock(room, gs, tile, broadcast);
      }
    });

    broadcast(room, {
      type: 'explosion',
      bombId: bomb.id,
      tiles: covered.map((tile) => ({ x: tile.x, y: tile.y })),
    });

    // Chain-detonate any other live bomb covered by this blast
    const chained = [];
    gs.bombs = gs.bombs.filter((other) => {
      const hit = covered.some((tile) => tile.x === other.x && tile.y === other.y);
      if (hit) {
        chained.push(other);
        return false;
      }
      return true;
    });
    chained.forEach((other) => queue.push(other));

    damagePlayers(room, covered, bomb, broadcast);
  }
}

module.exports = {
  advanceBombs,
  detonate,
  dropPowerUpOnDeath,
  spawnPowerUp,
};
