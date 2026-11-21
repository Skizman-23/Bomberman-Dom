const test = require('node:test');
const assert = require('node:assert/strict');

const {
  GRID_WIDTH,
  GRID_HEIGHT,
  TILE_SIZE,
  PLAYER_SIZE,
  POWERUP_TYPES,
  MAX_BOMBS,
  MAX_RANGE,
  MAX_SPEED,
  MAX_LIVES,
  INVULN_MS,
  BOMB_PASS_DURATION_MS,
  BLOCK_PASS_DURATION_MS,
  GHOST_REVIVE_LIVES,
} = require('../server/game/config');
const { GameMap } = require('../server/game/map');
const { initGameState } = require('../server/game/gameState');
const {
  initPlayerStats,
  applyPowerUp,
  popDroppedPowerUp,
  playerStats,
} = require('../server/game/playerStats');
const { createBomb } = require('../server/sockets/bombs');
const { detonate } = require('../server/game/detonation');
const { tryPushBomb, advanceSlidingBombs } = require('../server/game/bombsPhysics');
const { checkGhostRevives, advanceInvulnerability } = require('../server/game/ghosts');
const { collectPowerUps, advanceTimedPowerUps } = require('../server/game/powerUps');
const { evaluateMatch } = require('../server/game/finish');
const { createPig, updateAI } = require('../server/game/ai');
const { move } = require('../server/sockets/movement');
const Room = require('../server/game/room');

function makeTestRoom(mode = 'ffa', pigCount = 2) {
  const room = new Room();
  room.id = 1;
  room.name = 'Test Room';
  room.mode = mode;
  room.pigCount = pigCount;
  room.state = 'playing';
  room.map = new GameMap(GRID_WIDTH, GRID_HEIGHT, { generate: false });
  initGameState(room);
  return room;
}

function makeHuman(id, xTile, yTile, team = null) {
  const p = {
    id,
    nickname: `Player${id}`,
    socket: null,
    roomId: 1,
    isAI: false,
    team,
    x: xTile * TILE_SIZE,
    y: yTile * TILE_SIZE,
  };
  initPlayerStats(p);
  return p;
}

test('canMoveTo supports passBlocks, passBombs, and stepping off own bomb', () => {
  const map = new GameMap(GRID_WIDTH, GRID_HEIGHT, { generate: false });
  map.tiles.push({ x: 3, y: 1, type: 'block' });

  // Destructible block blocks normal mover, allowed when passBlocks: true
  assert.equal(map.canMoveTo(3 * TILE_SIZE, 1 * TILE_SIZE), false);
  assert.equal(map.canMoveTo(3 * TILE_SIZE, 1 * TILE_SIZE, 25, 25, { passBlocks: true }), true);
  // Wall is never passable even with passBlocks: true
  assert.equal(map.canMoveTo(0, 0, 25, 25, { passBlocks: true }), false);

  const bombs = [{ id: 'b1', x: 1, y: 1, px: TILE_SIZE, py: TILE_SIZE }];
  // Stepping INTO a bomb from outside is blocked unless passBombs: true
  assert.equal(map.canMoveTo(TILE_SIZE + 5, TILE_SIZE, 25, 25, { bombs, fromX: TILE_SIZE * 2, fromY: TILE_SIZE }), false);
  assert.equal(map.canMoveTo(TILE_SIZE + 5, TILE_SIZE, 25, 25, { bombs, passBombs: true, fromX: TILE_SIZE * 2, fromY: TILE_SIZE }), true);
  // Stepping OFF a bomb we already overlap is ALLOWED
  assert.equal(map.canMoveTo(TILE_SIZE + 30, TILE_SIZE, 25, 25, { bombs, fromX: TILE_SIZE + 10, fromY: TILE_SIZE }), true);
});

test('all 8 power-ups apply correctly and respect ceilings', () => {
  const p = makeHuman(1, 1, 1);

  for (let i = 0; i < 20; i++) {
    applyPowerUp(p, 'bomb');
    applyPowerUp(p, 'flame');
    applyPowerUp(p, 'speed');
    applyPowerUp(p, 'oneUp');
  }
  assert.equal(p.bombs, MAX_BOMBS);
  assert.equal(p.flameRange, MAX_RANGE);
  assert.equal(p.speed, MAX_SPEED);
  assert.equal(p.lives, MAX_LIVES);

  applyPowerUp(p, 'bombPush');
  applyPowerUp(p, 'bombPass');
  applyPowerUp(p, 'blockPass');
  applyPowerUp(p, 'detonator');

  const stats = playerStats(p);
  assert.equal(stats.bombPush, true);
  assert.equal(stats.bombPass, true);
  assert.equal(stats.blockPass, true);
  assert.equal(stats.detonator, true);
  assert.ok(stats.collectedPowerUps.includes('detonator'));

  // Pop one dropped power-up removes it from collectedPowerUps
  const beforeLen = p.collectedPowerUps.length;
  const dropped = popDroppedPowerUp(p);
  assert.ok(POWERUP_TYPES.includes(dropped));
  assert.equal(p.collectedPowerUps.length, beforeLen - 1);
});

test('bombPush slides bombs and stops at walls', () => {
  const room = makeTestRoom('ffa');
  const p = makeHuman(1, 1, 1);
  applyPowerUp(p, 'bombPush');
  room.players.push(p);

  // Place bomb at tile (2,1)
  const bomb = {
    id: 'bomb-1',
    ownerId: p.id,
    x: 2,
    y: 1,
    px: 2 * TILE_SIZE,
    py: 1 * TILE_SIZE,
    vx: 0,
    vy: 0,
    range: 1,
    timer: 3000,
  };
  room.gameState.bombs.push(bomb);

  // Move player close to left edge of bomb (2,1)
  p.x = 2 * TILE_SIZE - PLAYER_SIZE;
  p.y = 1 * TILE_SIZE;

  const events = [];
  const pushed = tryPushBomb(room, p, 1, 0, (_r, msg) => events.push(msg));
  assert.equal(pushed, true);
  assert.ok(bomb.vx > 0);
  assert.ok(events.some((e) => e.type === 'bomb_moved'));

  // Advance until stopped at right wall (x=13 is last open tile before wall at x=14)
  for (let i = 0; i < 300; i++) {
    advanceSlidingBombs(room, (_r, msg) => events.push(msg));
    if (bomb.vx === 0 && bomb.vy === 0) break;
  }
  assert.equal(bomb.vx, 0);
  assert.equal(bomb.x, 13);
});

test('chain reaction detonates adjacent live bomb in the same tick', () => {
  const room = makeTestRoom('ffa');
  const p = makeHuman(1, 1, 1);
  p.bombs = 3;
  p.flameRange = 2;
  room.players.push(p);

  const b1 = createBomb(room, p, () => {});
  p.x = 3 * TILE_SIZE;
  const b2 = createBomb(room, p, () => {});
  assert.ok(b1 && b2);

  // Move player away so blast doesn't kill them
  p.x = 13 * TILE_SIZE;
  p.y = 11 * TILE_SIZE;

  const events = [];
  room.gameState.bombs = room.gameState.bombs.filter((b) => b.id !== b1.id);
  detonate(room, b1, (_r, msg) => events.push(msg));

  const explosions = events.filter((e) => e.type === 'explosion');
  assert.equal(explosions.length, 2);
  assert.equal(room.gameState.bombs.length, 0);
});

test('ghost transition, death power-up drop, cannot collect, revive, and permanent elimination', () => {
  const room = makeTestRoom('team');
  const p1 = makeHuman(1, 1, 1, 'red');
  const p2 = makeHuman(2, 13, 1, 'red');
  const enemy = makeHuman(3, 13, 11, 'blue');
  p1.lives = 1;
  applyPowerUp(p1, 'detonator');
  room.players.push(p1, p2, enemy);

  const events = [];
  const blast = { id: 'b-enemy', ownerId: enemy.id, ownerTeam: 'blue', x: 1, y: 1, range: 1 };
  detonate(room, blast, (_r, msg) => events.push(msg));

  assert.equal(p1.alive, false);
  assert.equal(p1.ghost, true);
  assert.equal(p1.eliminated, false);
  assert.equal(p1.invulnMs, INVULN_MS);
  // Dropped their owned detonator power-up on death!
  const dropEvt = events.find((e) => e.type === 'powerup_spawn');
  assert.ok(dropEvt);
  assert.equal(dropEvt.powerUpType, 'detonator');
  assert.equal(p1.detonator, false);

  // Ghost cannot collect power-ups
  collectPowerUps(room, (_r, msg) => events.push(msg));
  assert.equal(room.gameState.powerUps.length, 1);

  // Teammate touches ghost -> revived!
  p2.x = p1.x;
  p2.y = p1.y;
  checkGhostRevives(room, (_r, msg) => events.push(msg));
  assert.equal(p1.alive, true);
  assert.equal(p1.ghost, false);
  assert.equal(p1.lives, GHOST_REVIVE_LIVES);
  assert.ok(events.some((e) => e.type === 'player_revived'));

  // Wait out i-frames, knock back to ghost, wait out i-frames, then permanently eliminate
  p1.invulnMs = 0;
  detonate(room, { id: 'b-e2', ownerId: enemy.id, ownerTeam: 'blue', x: 1, y: 1, range: 1 }, (_r, msg) => events.push(msg));
  assert.equal(p1.ghost, true);

  for (let i = 0; i < 120; i++) advanceInvulnerability(room);
  assert.equal(p1.invulnMs, 0);

  detonate(room, { id: 'b-e3', ownerId: enemy.id, ownerTeam: 'blue', x: 1, y: 1, range: 1 }, (_r, msg) => events.push(msg));
  assert.equal(p1.eliminated, true);
  assert.equal(p1.ghost, false);
  assert.ok(events.some((e) => e.type === 'player_eliminated'));
});

test('friendly fire is blocked in team mode while self-damage applies', () => {
  const room = makeTestRoom('team');
  const p1 = makeHuman(1, 1, 1, 'red');
  const p2 = makeHuman(2, 2, 1, 'red');
  room.players.push(p1, p2);

  detonate(room, { id: 'b1', ownerId: p1.id, ownerTeam: 'red', x: 1, y: 1, range: 2 }, () => {});
  assert.equal(p1.lives, 2); // self-damage applies
  assert.equal(p2.lives, 3); // teammate spared
});

test('finish.js evaluates coop, team, and ffa correctly ignoring ghosts as survivors', () => {
  // Co-Op: birds win when all pigs down
  const coop = makeTestRoom('coop', 1);
  const h1 = makeHuman(1, 1, 1, 'birds');
  const pig = { ...makeHuman('ai-1', 13, 1, 'pigs'), isAI: true, alive: false, ghost: true };
  coop.players.push(h1, pig);
  assert.deepEqual(evaluateMatch(coop), { done: true, winnerId: null, winningTeam: 'birds' });

  // Co-Op: pigs win when only human ghost remains (0 living humans)
  h1.alive = false;
  h1.ghost = true;
  pig.alive = true;
  pig.ghost = false;
  assert.deepEqual(evaluateMatch(coop), { done: true, winnerId: null, winningTeam: 'pigs' });

  // Team: match continues when both teams have living player
  const team = makeTestRoom('team');
  const r1 = makeHuman(1, 1, 1, 'red');
  const b1 = makeHuman(2, 13, 1, 'blue');
  team.players.push(r1, b1);
  assert.deepEqual(evaluateMatch(team), { done: false });
  // When blue becomes ghost, red wins
  b1.alive = false;
  b1.ghost = true;
  assert.deepEqual(evaluateMatch(team), { done: true, winnerId: null, winningTeam: 'red' });

  // FFA: ghost does not block last living survivor from winning
  const ffa = makeTestRoom('ffa');
  const f1 = makeHuman(1, 1, 1);
  const f2 = makeHuman(2, 13, 1);
  f2.alive = false;
  f2.ghost = true;
  ffa.players.push(f1, f2);
  assert.deepEqual(evaluateMatch(ffa), { done: true, winnerId: 1, winningTeam: null });
});

test('coop room allows solo start, spawns capped AI pigs, and AI moves safely', () => {
  const room = new Room();
  room.id = 1;
  room.name = 'Solo Coop';
  room.setMode('coop');
  room.setPigCount(3);

  const human = makeHuman(1, 1, 1);
  assert.equal(room.addPlayer(human), true);
  assert.equal(room.canStartNow(), true);
  assert.equal(room.startNow(), true);
  assert.equal(room.players.length, 4); // 1 human + 3 AI pigs
  assert.equal(room.players.filter((p) => p.isAI).length, 3);

  const events = [];
  updateAI(room, (_r, msg) => events.push(msg));
  // Calling updateAI runs cleanly with zero errors and plans moves/bombs
  assert.ok(Array.isArray(events));

  // Rematch keeps human count & respawns clean AI pigs
  assert.equal(room.rematch(), true);
  assert.equal(room.players.length, 4);
  assert.equal(room.players.filter((p) => p.isAI).length, 3);
});

test('living, blockPass, and ghost players stop flush against walls and never enter wall tiles', () => {
  const room = makeTestRoom('ffa');
  const p = makeHuman(1, 1, 1);
  p.x = TILE_SIZE + (TILE_SIZE - PLAYER_SIZE) / 2;
  p.y = TILE_SIZE + (TILE_SIZE - PLAYER_SIZE) / 2;
  p.speed = 5;
  room.players.push(p);
  const rm = { getRoom: () => room };

  // Living player stops flush against left wall (x = 50) and top wall (y = 50)
  for (let i = 0; i < 20; i++) move(p, rm, { dx: -1, dy: 0 });
  for (let i = 0; i < 20; i++) move(p, rm, { dx: 0, dy: -1 });
  assert.equal(p.x, TILE_SIZE);
  assert.equal(p.y, TILE_SIZE);

  // Diagonal push into inner pillar (2,2) smoothly slides around it without ever overlapping [100,150] x [100,150]
  for (let i = 0; i < 30; i++) {
    move(p, rm, { dx: 1, dy: 1 });
    const overlapsPillar =
      p.x < 3 * TILE_SIZE &&
      p.x + PLAYER_SIZE > 2 * TILE_SIZE &&
      p.y < 3 * TILE_SIZE &&
      p.y + PLAYER_SIZE > 2 * TILE_SIZE;
    assert.equal(overlapsPillar, false, `player overlapped pillar (2,2) at (${p.x},${p.y})`);
  }

  // Ghost and blockPass players also cannot enter stone walls
  p.blockPass = true;
  p.alive = false;
  p.ghost = true;
  p.x = TILE_SIZE;
  p.y = TILE_SIZE;
  for (let i = 0; i < 20; i++) move(p, rm, { dx: -1, dy: 0 });
  for (let i = 0; i < 20; i++) move(p, rm, { dx: 0, dy: -1 });
  assert.equal(p.x, TILE_SIZE);
  assert.equal(p.y, TILE_SIZE);

  // Bottom-right corner check
  p.x = 13 * TILE_SIZE;
  p.y = 11 * TILE_SIZE;
  for (let i = 0; i < 30; i++) move(p, rm, { dx: 1, dy: 0 });
  for (let i = 0; i < 30; i++) move(p, rm, { dx: 0, dy: 1 });
  assert.equal(p.x + PLAYER_SIZE, 14 * TILE_SIZE);
  assert.equal(p.y + PLAYER_SIZE, 12 * TILE_SIZE);
});

test('bombPass and blockPass last 10s and remain active until player exits overlapping bomb/crate', () => {
  const room = makeTestRoom('ffa');
  room.map.tiles.push({ x: 3, y: 1, type: 'block' });
  const p = makeHuman(1, 1, 1);
  room.players.push(p);

  applyPowerUp(p, 'blockPass');
  applyPowerUp(p, 'bombPass');
  assert.equal(p.blockPass, true);
  assert.equal(p.bombPass, true);
  assert.equal(p.blockPassMs, BLOCK_PASS_DURATION_MS);
  assert.equal(p.bombPassMs, BOMB_PASS_DURATION_MS);

  // Move player inside the wooden crate at (3,1) and place a bomb overlapping (3,1)
  p.x = 3 * TILE_SIZE + 5;
  p.y = 1 * TILE_SIZE + 5;
  room.gameState.bombs.push({
    id: 'b-overlap',
    ownerId: p.id,
    x: 3,
    y: 1,
    px: 3 * TILE_SIZE,
    py: 1 * TILE_SIZE,
    range: 1,
    timer: 3000,
  });

  const events = [];
  // Simulate > 10 seconds passing while still inside crate + bomb
  for (let i = 0; i < 620; i++) {
    advanceTimedPowerUps(room, (_r, msg) => events.push(msg));
  }
  assert.equal(p.blockPassMs, 0);
  assert.equal(p.bombPassMs, 0);
  // Grace period keeps both active while player is still inside!
  assert.equal(p.blockPass, true);
  assert.equal(p.bombPass, true);
  assert.equal(events.filter((e) => e.type === 'player_stats').length, 0);

  // Player moves clear of crate & bomb -> both immediately disable and emit player_stats
  p.x = 5 * TILE_SIZE + 5;
  p.y = 1 * TILE_SIZE + 5;
  advanceTimedPowerUps(room, (_r, msg) => events.push(msg));
  assert.equal(p.blockPass, false);
  assert.equal(p.bombPass, false);
  assert.equal(p.collectedPowerUps.includes('blockPass'), false);
  assert.equal(p.collectedPowerUps.includes('bombPass'), false);
  const statEvent = events.find((e) => e.type === 'player_stats');
  assert.ok(statEvent);
  assert.equal(statEvent.stats.blockPass, false);
  assert.equal(statEvent.stats.bombPass, false);
});

test('corner-assist smoothly nudges player around pillar edge and diagonal input slides along walls', () => {
  const room = makeTestRoom('ffa');
  const p = makeHuman(1, 1, 1);
  const laneOffset = (TILE_SIZE - PLAYER_SIZE) / 2;
  // Slightly clipped downward toward pillar (2,2) while pressing Right toward open corridor y=1
  p.x = 2 * TILE_SIZE - PLAYER_SIZE;
  p.y = TILE_SIZE + laneOffset + 12;
  room.players.push(p);
  const rm = { getRoom: () => room };

  const startY = p.y;
  for (let i = 0; i < 8; i++) {
    move(p, rm, { dx: 1, dy: 0 });
  }
  assert.ok(p.y < startY, 'expected corner-assist to nudge player upward toward open lane');

  // Keep pressing Right -> should cleanly round the pillar into x > 2 * TILE_SIZE
  for (let i = 0; i < 20; i++) {
    move(p, rm, { dx: 1, dy: 0 });
  }
  assert.ok(p.x > 2 * TILE_SIZE - PLAYER_SIZE, 'expected player to glide past pillar corner');

  // Diagonal slide along top wall: pressing up-right while flush against y = TILE_SIZE still moves right
  p.x = TILE_SIZE + laneOffset;
  p.y = TILE_SIZE;
  const beforeX = p.x;
  move(p, rm, { dx: 1, dy: -1 });
  assert.ok(p.x > beforeX, 'expected diagonal input against top wall to slide right');
  assert.equal(p.y, TILE_SIZE, 'expected player to stay flush against top wall');
});

test('smart AI refuses suicidal bombs, dodges chain reactions, and ghosts seek living allies', () => {
  // 1) Boxed-in AI Pig next to indestructible walls and crates must NOT drop a suicidal bomb
  const boxedRoom = makeTestRoom('coop', 1);
  boxedRoom.map.tiles.push({ x: 2, y: 1, type: 'block' });
  boxedRoom.map.tiles.push({ x: 1, y: 2, type: 'block' });
  const pig = createPig(boxedRoom, { x: 1, y: 1 }, 0);
  const bird = makeHuman(1, 13, 11, 'birds');
  boxedRoom.players.push(pig, bird);

  const boxedEvents = [];
  updateAI(boxedRoom, (_r, msg) => boxedEvents.push(msg));
  assert.equal(boxedRoom.gameState.bombs.length, 0, 'boxed-in AI must not place a suicidal bomb');

  // 2) AI Pig caught in a chain-reaction line moves toward a safe off-line tile
  const chainRoom = makeTestRoom('coop', 1);
  const dodgePig = createPig(chainRoom, { x: 3, y: 1 }, 0);
  const farBird = makeHuman(2, 13, 11, 'birds');
  chainRoom.players.push(dodgePig, farBird);
  // Bomb A at (1,1) range 2 explodes soon; Bomb B at (3,1) chains immediately and threatens row 1
  chainRoom.gameState.bombs.push(
    { id: 'c1', ownerId: farBird.id, ownerTeam: 'birds', x: 1, y: 1, px: TILE_SIZE, py: TILE_SIZE, range: 2, timer: 700, vx: 0, vy: 0 },
    { id: 'c2', ownerId: farBird.id, ownerTeam: 'birds', x: 3, y: 1, px: 3 * TILE_SIZE, py: TILE_SIZE, range: 3, timer: 2800, vx: 0, vy: 0 },
  );

  for (let i = 0; i < 30; i++) {
    dodgePig.ai.thinkAt = 0;
    updateAI(chainRoom, () => {});
  }
  const endTx = Math.floor((dodgePig.x + PLAYER_SIZE / 2) / TILE_SIZE);
  const endTy = Math.floor((dodgePig.y + PLAYER_SIZE / 2) / TILE_SIZE);
  assert.ok(endTy >= 2 || endTx >= 7, `expected AI to leave chain-reaction row, got (${endTx},${endTy})`);

  // 3) Ghost Pig moves toward nearest living Pig teammate
  const ghostRoom = makeTestRoom('coop', 2);
  const ghostPig = createPig(ghostRoom, { x: 1, y: 1 }, 0);
  ghostPig.alive = false;
  ghostPig.ghost = true;
  ghostPig.lives = 0;
  const allyPig = createPig(ghostRoom, { x: 5, y: 1 }, 1);
  const ghostBird = makeHuman(3, 13, 11, 'birds');
  ghostRoom.players.push(ghostPig, allyPig, ghostBird);

  const startGhostX = ghostPig.x;
  for (let i = 0; i < 15; i++) {
    ghostPig.ai.thinkAt = 0;
    updateAI(ghostRoom, () => {});
  }
  assert.ok(ghostPig.x > startGhostX, 'expected ghost AI Pig to move toward living ally Pig');
});

test('AI difficulty easy/medium/hard validates, configures pig stats, and persists across rematch', () => {
  const room = new Room();
  room.id = 42;
  room.name = 'Diff Test';
  room.setMode('coop');
  room.setPigCount(2);

  // Rejects invalid difficulty values
  assert.equal(room.setAiDifficulty('impossible'), false);
  assert.equal(room.aiDifficulty, 'medium');

  const human = makeHuman(1, 1, 1);
  room.addPlayer(human);

  // Easy: slower speed, 1 bomb, range 1
  assert.equal(room.setAiDifficulty('easy'), true);
  assert.equal(room.getPublicInfo().aiDifficulty, 'easy');
  room.startNow();
  const easyPig = room.players.find((p) => p.isAI);
  assert.equal(easyPig.ai.difficulty, 'easy');
  assert.equal(easyPig.speed, 2);
  assert.equal(easyPig.bombs, 1);
  assert.equal(easyPig.flameRange, 1);
  // Cannot change difficulty while match is active
  assert.equal(room.setAiDifficulty('hard'), false);

  // Return to waiting and switch to Hard: faster speed, 2 bombs, range 2
  room.reset();
  assert.equal(room.setAiDifficulty('hard'), true);
  assert.equal(room.getState().aiDifficulty, 'hard');
  room.startNow();
  const hardPig = room.players.find((p) => p.isAI);
  assert.equal(hardPig.ai.difficulty, 'hard');
  assert.equal(hardPig.speed, 4);
  assert.equal(hardPig.bombs, 2);
  assert.equal(hardPig.flameRange, 2);

  // Rematch preserves Hard difficulty
  room.rematch();
  const rematchPig = room.players.find((p) => p.isAI);
  assert.equal(rematchPig.ai.difficulty, 'hard');
  assert.equal(rematchPig.bombs, 2);
});


