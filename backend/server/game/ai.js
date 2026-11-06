// Server-side human-like AI Pigs for Co-Op / Solo mode.
//
// Features:
// - Full chain-reaction & sliding-bomb aware danger map
// - Time-aware survival BFS (never drops suicidal bombs or walks into blasts)
// - Smart target scoring: avoids traps, prioritizes power-ups, flanks living Birds,
//   breaks high-value crate clusters, and uses slight per-pig lane bias so Pigs spread out
// - Smart remote detonator usage when safe and hitting a Bird or crate
// - Ghost Pigs glide toward living Pig teammates to get revived
// - Strictly uses the same canMoveTo() and createBomb() checks as human players

const {
  TICK_MS,
  TILE_SIZE,
  PLAYER_SIZE,
  BOMB_TIMER,
  GHOST_SPEED,
  MAX_SPEED,
  AI_THINK_MS,
  AI_BOMB_COOLDOWN_MS,
  AI_ESCAPE_BUFFER_MS,
  AI_DIFFICULTIES,
  DEFAULT_AI_DIFFICULTY,
  AI_DIFFICULTY_PROFILES,
} = require('./config');
const { tileOf, occupiedTiles, explosionCover } = require('./grid');
const { createBomb } = require('../sockets/bombs');
const { detonate } = require('./detonation');
const { checkWinner } = require('./finish');
const { initPlayerStats } = require('./playerStats');

const SPAWN_OFFSET = (TILE_SIZE - PLAYER_SIZE) / 2;

const POWERUP_PRIORITY = {
  flame: -5.5,
  bomb: -5.2,
  speed: -5.0,
  oneUp: -5.8,
  detonator: -4.8,
  bombPush: -3.5,
  bombPass: -3.2,
  blockPass: -3.2,
};

function key(x, y) {
  return `${x},${y}`;
}

function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function msPerTileFor(player) {
  const speed = player.ghost ? GHOST_SPEED : Math.max(1, player.speed || 3);
  return (TILE_SIZE / speed) * TICK_MS;
}

function resolveDifficulty(difficulty) {
  return AI_DIFFICULTIES.includes(difficulty) ? difficulty : DEFAULT_AI_DIFFICULTY;
}

function getProfile(room, player) {
  const diff = resolveDifficulty(player?.ai?.difficulty || room?.aiDifficulty);
  return AI_DIFFICULTY_PROFILES[diff] || AI_DIFFICULTY_PROFILES[DEFAULT_AI_DIFFICULTY];
}

function createPig(room, spawn, index, difficulty) {
  const resolvedDifficulty = resolveDifficulty(difficulty || room?.aiDifficulty);
  const profile = AI_DIFFICULTY_PROFILES[resolvedDifficulty] || AI_DIFFICULTY_PROFILES[DEFAULT_AI_DIFFICULTY];
  const pig = {
    id: `ai-${room.id}-${index + 1}`,
    nickname: `Pig ${index + 1}`,
    socket: null,
    roomId: room.id,
    isAI: true,
    team: 'pigs',
    x: spawn.x * TILE_SIZE + SPAWN_OFFSET,
    y: spawn.y * TILE_SIZE + SPAWN_OFFSET,
    ai: {
      difficulty: resolvedDifficulty,
      path: [],
      thinkAt: 0,
      lastBombAt: 0,
      thinkJitter: (index * 23) % 50,
      seed: (index + 1) * 1.37,
      lastTileKey: null,
      stuckTicks: 0,
    },
  };
  initPlayerStats(pig);
  pig.speed = Math.max(2, Math.min(MAX_SPEED, pig.speed + (profile.speedDelta || 0)));
  pig.bombs = Math.max(pig.bombs, profile.startingBombs || 1);
  pig.flameRange = Math.max(pig.flameRange, profile.startingFlame || 1);
  return pig;
}

function bombAt(gs, x, y) {
  return gs.bombs.find((bomb) => bomb.x === x && bomb.y === y) || null;
}

function walkable(map, player, x, y) {
  if (!map.isInsideMap(x, y)) return false;
  if (map.isWall(x, y)) return false;
  const canPassBlocks = Boolean(player.ghost || (player.blockPass && (player.blockPassMs || 0) > 1200));
  if (map.isBlock(x, y) && !canPassBlocks) return false;
  return true;
}

function neighbors(tile) {
  return [
    { x: tile.x, y: tile.y - 1 },
    { x: tile.x, y: tile.y + 1 },
    { x: tile.x - 1, y: tile.y },
    { x: tile.x + 1, y: tile.y },
  ];
}

// Compute effective detonation time of every bomb accounting for chain reactions
// and projected paths of sliding bombs.
function buildDanger(room, extraBombs = []) {
  const gs = room.gameState;
  const map = room.map;
  const allBombs = [...gs.bombs, ...extraBombs];
  const danger = new Map();

  const setMin = (x, y, timeMs) => {
    const k = key(x, y);
    const prev = danger.get(k);
    if (prev === undefined || timeMs < prev) {
      danger.set(k, Math.max(0, timeMs));
    }
  };

  // Active flames are lethal right now
  gs.explosions.forEach((tile) => setMin(tile.x, tile.y, 0));

  // Propagate chain reactions across bomb list
  const effectiveTimers = allBombs.map((b) => Math.max(0, b.timer ?? BOMB_TIMER));
  const covers = allBombs.map((b) => explosionCover(b.x, b.y, b.range, map));

  let changed = true;
  let guard = 0;
  while (changed && guard < allBombs.length + 2) {
    changed = false;
    guard++;
    for (let i = 0; i < allBombs.length; i++) {
      const ti = effectiveTimers[i];
      for (let j = 0; j < allBombs.length; j++) {
        if (i === j || effectiveTimers[j] <= ti) continue;
        const bj = allBombs[j];
        if (covers[i].some((t) => t.x === bj.x && t.y === bj.y)) {
          effectiveTimers[j] = ti;
          changed = true;
        }
      }
    }
  }

  for (let i = 0; i < allBombs.length; i++) {
    const timer = effectiveTimers[i];
    covers[i].forEach((tile) => setMin(tile.x, tile.y, timer));

    // Predict sliding bomb trajectory so Pigs dodge incoming kicked bombs
    const bomb = allBombs[i];
    if (bomb.vx || bomb.vy) {
      const stepX = Math.sign(bomb.vx || 0);
      const stepY = Math.sign(bomb.vy || 0);
      let cx = bomb.x + stepX;
      let cy = bomb.y + stepY;
      let dist = 1;
      while (map.isInsideMap(cx, cy) && !map.isWall(cx, cy) && !map.isBlock(cx, cy) && dist <= 8) {
        setMin(cx, cy, Math.min(timer, dist * 160));
        cx += stepX;
        cy += stepY;
        dist++;
      }
    }
  }

  return danger;
}

function canEnterTile(room, player, x, y, arrivalMs, { danger = null, allowDanger = false, extraBombs = [], ignoreTime = false, escapeBufferMs = AI_ESCAPE_BUFFER_MS } = {}) {
  if (!walkable(room.map, player, x, y)) return false;

  const gs = room.gameState;
  const canPassBombs = Boolean(player.ghost || (player.bombPass && (player.bombPassMs || 0) > 1200));
  if (!canPassBombs) {
    if (bombAt(gs, x, y)) return false;
    if (extraBombs.some((b) => b.x === x && b.y === y)) return false;
  }

  if (danger && danger.has(key(x, y))) {
    const tileDanger = danger.get(key(x, y));
    if (tileDanger <= 0) return false; // never walk into active explosion!
    if (!allowDanger) return false;
    if (!ignoreTime && arrivalMs + escapeBufferMs >= tileDanger) return false;
  }

  return true;
}

function explore(room, player, start, options = {}) {
  const stepMs = msPerTileFor(player);
  const queue = [{ tile: start, dist: 0 }];
  const dist = new Map([[key(start.x, start.y), 0]]);
  const prev = new Map([[key(start.x, start.y), null]]);
  const order = [];

  while (queue.length) {
    const { tile, dist: d } = queue.shift();
    const tileKey = key(tile.x, tile.y);
    order.push({ tile, dist: d });

    const nextDist = d + 1;
    const arrivalMs = nextDist * stepMs;

    for (const next of neighbors(tile)) {
      const nextKey = key(next.x, next.y);
      if (dist.has(nextKey)) continue;
      if (!canEnterTile(room, player, next.x, next.y, arrivalMs, options)) continue;

      dist.set(nextKey, nextDist);
      prev.set(nextKey, tileKey);
      queue.push({ tile: next, dist: nextDist });
    }
  }

  return { dist, prev, order };
}

function rebuildPath(prev, start, goal) {
  const path = [];
  let current = key(goal.x, goal.y);
  const startKey = key(start.x, start.y);

  while (current && current !== startKey) {
    const [x, y] = current.split(',').map(Number);
    path.unshift({ x, y });
    current = prev.get(current);
  }

  return path;
}

// Find the closest reachable safe tile with verified timing margin.
// Prefers safe tiles that also have >= 2 walkable exits (never corner-traps itself).
function findEscapePath(room, player, start, danger, extraBombs = [], allowDesperation = false) {
  const escapeBufferMs = getProfile(room, player).escapeBufferMs ?? AI_ESCAPE_BUFFER_MS;
  const pickBest = (result) => {
    const safeCandidates = result.order.filter(
      ({ tile }) => !danger.has(key(tile.x, tile.y)),
    );
    if (!safeCandidates.length) return [];

    // Score shortest escape first, breaking ties toward tiles with more open exits
    let best = null;
    for (const { tile, dist } of safeCandidates) {
      if (dist === 0) return [];
      const exits = neighbors(tile).filter((n) => walkable(room.map, player, n.x, n.y)).length;
      const score = dist - (exits >= 2 ? 0.35 : 0);
      if (!best || score < best.score) {
        best = { tile, score };
      }
    }
    return best ? rebuildPath(result.prev, start, best.tile) : [];
  };

  const safePath = pickBest(
    explore(room, player, start, {
      danger,
      allowDanger: true,
      extraBombs,
      escapeBufferMs,
    }),
  );
  if (safePath.length || !allowDesperation) return safePath;

  // Desperation sprint when already trapped in a tight chain reaction:
  // still refuse active lethal flames (<= 0), but run toward the closest exit.
  return pickBest(
    explore(room, player, start, {
      danger,
      allowDanger: true,
      ignoreTime: true,
      extraBombs,
      escapeBufferMs,
    }),
  );
}

function evaluateBombValue(room, player, tile) {
  const cover = explosionCover(tile.x, tile.y, player.flameRange, room.map);
  let blocks = 0;
  let hitsBird = false;

  for (const t of cover) {
    if (room.map.isBlock(t.x, t.y)) blocks++;
    for (const other of room.players) {
      if (other.isAI || !other.alive || other.ghost || other.eliminated) continue;
      const ot = tileOf(other);
      if (ot.x === t.x && ot.y === t.y) hitsBird = true;
    }
  }

  return { blocks, hitsBird, cover };
}

function chooseGhostPath(room, player, start) {
  const danger = buildDanger(room);
  const allies = room.players.filter(
    (p) => p.id !== player.id && p.team === player.team && p.alive && !p.ghost && !p.eliminated,
  );
  if (!allies.length) return [];

  const result = explore(room, player, start, { danger, allowDanger: true });
  let best = null;
  for (const ally of allies) {
    const at = tileOf(ally);
    const k = key(at.x, at.y);
    if (!result.dist.has(k)) continue;
    const d = result.dist.get(k);
    if (!best || d < best.score) best = { tile: at, score: d };
  }
  return best ? rebuildPath(result.prev, start, best.tile) : [];
}

function chooseGoalPath(room, player, start, danger) {
  const gs = room.gameState;
  const profile = getProfile(room, player);
  const result = explore(room, player, start, { danger });
  const { dist, prev } = result;
  const birds = room.players.filter((p) => !p.isAI && p.alive && !p.ghost && !p.eliminated);
  const seed = player.ai?.seed || 1;
  const jitterScale = profile.laneJitterScale ?? 1.0;

  let best = null;
  const consider = (tile, bonus) => {
    const k = key(tile.x, tile.y);
    if (!dist.has(k)) return;
    const d = dist.get(k);
    if (d === 0) return;

    // Tiny deterministic spatial jitter so multiple Pigs naturally split lanes
    const jitter = (((tile.x * 31 + tile.y * 17) * seed) % 10) * 0.04 * jitterScale;
    const score = d + bonus + jitter;
    if (!best || score < best.score) best = { tile, score };
  };

  // 1. Safe power-ups first (Medium & Hard)
  if (profile.seekPowerUps) {
    const hardBoost = player.ai?.difficulty === 'hard' ? -1.2 : 0;
    for (const pu of gs.powerUps) {
      if (danger.has(key(pu.x, pu.y))) continue;
      consider(pu, (POWERUP_PRIORITY[pu.type] ?? -4) + hardBoost);
    }
  }

  // 2. Attack positions flanking living Birds (Medium & Hard)
  if (profile.huntBirds) {
    const attackBonus = player.ai?.difficulty === 'hard' ? -3.8 : -2.5;
    for (const bird of birds) {
      const bt = tileOf(bird);
      consider(bt, attackBonus + 1.0);
      for (const { tile } of result.order) {
        const m = manhattan(tile, bt);
        if (m === 1 || (m <= player.flameRange && (tile.x === bt.x || tile.y === bt.y))) {
          consider(tile, attackBonus);
        }
      }
    }
  }

  // 3. High-value crate-breaking positions (more adjacent crates = higher priority)
  for (const { tile } of result.order) {
    let adjacentBlocks = 0;
    for (const n of neighbors(tile)) {
      if (room.map.isBlock(n.x, n.y)) adjacentBlocks++;
    }
    if (adjacentBlocks > 0) {
      let birdBonus = 0;
      if (profile.huntBirds && birds.length) {
        const nearestBirdDist = Math.min(...birds.map((b) => manhattan(tile, tileOf(b))));
        birdBonus = Math.min(2.5, nearestBirdDist * 0.14);
      }
      consider(tile, 3.2 - adjacentBlocks * 0.85 + birdBonus);
    }
  }

  // Occasional casual hesitation on Easy so beginners can outplay Pigs
  if (profile.randomMistakeChance > 0 && Math.random() < profile.randomMistakeChance) {
    const reachable = result.order.filter(({ dist: d }) => d >= 1 && d <= 2);
    if (reachable.length) {
      const pick = reachable[Math.floor(Math.random() * reachable.length)];
      return rebuildPath(prev, start, pick.tile);
    }
  }

  if (!best) return [];
  return rebuildPath(prev, start, best.tile);
}

function tryPlaceBomb(room, player, now, broadcast) {
  const profile = getProfile(room, player);
  const cooldown = profile.bombCooldownMs ?? AI_BOMB_COOLDOWN_MS;
  if (now - player.ai.lastBombAt < cooldown) return null;

  const gs = room.gameState;
  const liveCount = gs.bombs.filter((bomb) => bomb.ownerId === player.id).length;
  if (liveCount >= player.bombs) return null;

  const start = tileOf(player);
  if (bombAt(gs, start.x, start.y)) return null;

  const { blocks, hitsBird } = evaluateBombValue(room, player, start);
  if (!hitsBird && blocks === 0) return null;

  // Simulate full chain-reaction danger WITH this new bomb before committing
  const hypotheticalBomb = {
    id: '__hypo__',
    ownerId: player.id,
    x: start.x,
    y: start.y,
    range: player.flameRange,
    timer: BOMB_TIMER,
  };
  const futureDanger = buildDanger(room, [hypotheticalBomb]);
  const escape = findEscapePath(room, player, start, futureDanger, [hypotheticalBomb]);
  if (!escape.length) return null;

  const bomb = createBomb(room, player, broadcast);
  if (!bomb) return null;

  player.ai.lastBombAt = now;
  player.ai.path = escape;
  return bomb;
}

function step(room, player, broadcast) {
  const path = player.ai.path;
  if (!path || !path.length) return;

  const target = path[0];
  const targetX = target.x * TILE_SIZE + SPAWN_OFFSET;
  const targetY = target.y * TILE_SIZE + SPAWN_OFFSET;
  const speed = player.ghost ? GHOST_SPEED : Math.max(1, player.speed);

  const curTile = tileOf(player);
  let nextX = player.x;
  let nextY = player.y;

  // Align the orthogonal axis first so Pigs turn cleanly around 50px pillars
  const movingHoriz = target.x !== curTile.x;
  const movingVert = target.y !== curTile.y;
  if (movingHoriz && nextY !== targetY) {
    nextY += Math.sign(targetY - nextY) * Math.min(speed, Math.abs(targetY - nextY));
  } else if (movingVert && nextX !== targetX) {
    nextX += Math.sign(targetX - nextX) * Math.min(speed, Math.abs(targetX - nextX));
  } else if (nextX !== targetX) {
    nextX += Math.sign(targetX - nextX) * Math.min(speed, Math.abs(targetX - nextX));
  } else if (nextY !== targetY) {
    nextY += Math.sign(targetY - nextY) * Math.min(speed, Math.abs(targetY - nextY));
  }

  if (nextX === player.x && nextY === player.y) {
    player.ai.path.shift();
    return;
  }

  const gs = room.gameState;
  const canMove = room.map.canMoveTo(
    nextX,
    nextY,
    PLAYER_SIZE,
    PLAYER_SIZE,
    {
      passBlocks: Boolean(player.ghost || player.blockPass),
      passBombs: Boolean(player.ghost || player.bombPass),
      bombs: gs.bombs,
      fromX: player.x,
      fromY: player.y,
    },
  );

  if (!canMove) {
    player.ai.path = [];
    player.ai.thinkAt = 0;
    return;
  }

  player.x = nextX;
  player.y = nextY;

  broadcast(room, {
    type: 'player_moved',
    playerId: player.id,
    x: player.x,
    y: player.y,
  });

  if (player.x === targetX && player.y === targetY) {
    player.ai.path.shift();
  }
}

function maybeDetonate(room, player, broadcast) {
  if (!player.detonator) return;
  if (!getProfile(room, player).useDetonator) return;

  const danger = buildDanger(room);
  if (occupiedTiles(player).some((t) => danger.has(key(t.x, t.y)))) return; // Never blow yourself up!

  const gs = room.gameState;
  const bomb = gs.bombs.find((candidate) => candidate.ownerId === player.id);
  if (!bomb) return;

  const cover = explosionCover(bomb.x, bomb.y, bomb.range, room.map);
  const hitsBird = room.players.some(
    (other) =>
      !other.isAI &&
      other.alive &&
      !other.ghost &&
      !other.eliminated &&
      cover.some((t) => t.x === tileOf(other).x && t.y === tileOf(other).y),
  );
  const hitsBlock = cover.some((t) => room.map.isBlock(t.x, t.y));

  if (!hitsBird && !hitsBlock) return;

  gs.bombs = gs.bombs.filter((candidate) => candidate !== bomb);
  detonate(room, bomb, broadcast);
  checkWinner(room, broadcast);
}

function updateAI(room, broadcast) {
  const gs = room.gameState;
  if (!gs || gs.finished || room.mode !== 'coop') return;

  const now = Date.now();

  room.players
    .filter((player) => player.isAI && !player.eliminated && (player.alive || player.ghost))
    .forEach((player) => {
      if (!player.ai) return;

      const start = tileOf(player);
      const startKey = key(start.x, start.y);
      const danger = buildDanger(room);
      const occ = occupiedTiles(player);
      const inDanger = occ.some((t) => danger.has(key(t.x, t.y)));
      const aligned =
        (player.x - SPAWN_OFFSET) % TILE_SIZE === 0 &&
        (player.y - SPAWN_OFFSET) % TILE_SIZE === 0;

      const profile = getProfile(room, player);
      const thinkMs = profile.thinkMs ?? AI_THINK_MS;
      const escapeBufferMs = profile.escapeBufferMs ?? AI_ESCAPE_BUFFER_MS;

      // Track if stuck on same tile too long
      if (player.ai.lastTileKey === startKey) {
        player.ai.stuckTicks++;
      } else {
        player.ai.lastTileKey = startKey;
        player.ai.stuckTicks = 0;
      }

      // Ghosts glide toward living Pig teammates to revive
      if (player.ghost) {
        if (now >= player.ai.thinkAt || !player.ai.path.length) {
          player.ai.thinkAt = now + thinkMs + (player.ai.thinkJitter || 0);
          player.ai.path = chooseGhostPath(room, player, start);
        }
        step(room, player, broadcast);
        return;
      }

      // Emergency dodge always interrupts immediately until the ENTIRE 36x36 hitbox is safe
      if (inDanger) {
        const nextTile = player.ai.path[0];
        const pathUnsafe =
          !nextTile ||
          !canEnterTile(room, player, nextTile.x, nextTile.y, msPerTileFor(player), {
            danger,
            allowDanger: true,
            escapeBufferMs,
          });
        if (!player.ai.path.length || pathUnsafe) {
          if (!danger.has(startKey) && !aligned) {
            // Center is already in a safe tile — finish sliding fully inside it
            player.ai.path = [{ x: start.x, y: start.y }];
          } else {
            player.ai.path = findEscapePath(room, player, start, danger, [], Boolean(profile.desperationEscape));
          }
          player.ai.thinkAt = now + thinkMs;
        }
      } else if (now >= player.ai.thinkAt && (aligned || !player.ai.path.length || player.ai.stuckTicks > 45)) {
        player.ai.thinkAt = now + thinkMs + (player.ai.thinkJitter || 0);
        const bomb = tryPlaceBomb(room, player, now, broadcast);
        if (!bomb) {
          player.ai.path = chooseGoalPath(room, player, start, danger);
        }
      }

      // Abort stepping into sudden new danger unless fleeing from a worse spot
      if (!inDanger && player.ai.path.length) {
        const nextTile = player.ai.path[0];
        if (danger.has(key(nextTile.x, nextTile.y))) {
          player.ai.path = [];
          player.ai.thinkAt = 0;
        }
      }

      step(room, player, broadcast);
      maybeDetonate(room, player, broadcast);
    });
}

module.exports = {
  createPig,
  updateAI,
};
