const test = require('node:test');
const assert = require('node:assert/strict');

const { GRID_WIDTH, GRID_HEIGHT, SPAWNS, TILE_SIZE, PLAYER_SIZE } = require('../server/game/config');
const { GameMap } = require('../server/game/map');
const {
  MAP_IDS,
  MAP_LIST,
  MAPS,
  RANDOM_MAP_ID,
  isValidMapSelection,
  resolveMapId,
  getMapMeta,
} = require('../server/game/maps');
const Room = require('../server/game/room');
const { updateAI, createPig } = require('../server/game/ai');
const { tileOf } = require('../server/game/grid');

function bfsReachable(map) {
  const start = SPAWNS[0];
  const seen = new Set([`${start.x},${start.y}`]);
  const queue = [start];
  while (queue.length) {
    const { x, y } = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      const key = `${nx},${ny}`;
      if (!map.isInsideMap(nx, ny) || seen.has(key) || map.isWall(nx, ny)) continue;
      seen.add(key);
      queue.push({ x: nx, y: ny });
    }
  }
  return seen;
}

test('map registry exposes five distinct themed maps plus Random option', () => {
  assert.equal(MAP_IDS.length, 5);
  assert.deepEqual(MAP_IDS, ['classic', 'fortress', 'canyon', 'ice', 'bamboo']);

  const themes = new Set();
  const names = new Set();
  for (const id of MAP_IDS) {
    const def = MAPS[id];
    assert.ok(def);
    assert.ok(def.name);
    assert.ok(def.description);
    assert.match(def.theme, /^theme-/);
    assert.equal(typeof def.blockDensity, 'number');
    assert.equal(typeof def.isWall, 'function');
    assert.equal(typeof def.isSpawn, 'function');
    assert.equal(def.theme, `theme-${id}`);
    themes.add(def.theme);
    names.add(def.name);
  }
  assert.equal(themes.size, 5);
  assert.equal(names.size, 5);

  assert.equal(isValidMapSelection(RANDOM_MAP_ID), true);
  assert.equal(isValidMapSelection('nope'), false);
  assert.equal(getMapMeta(RANDOM_MAP_ID).theme, 'theme-random');

  // Random resolves to a concrete playable map (and deterministic rng works)
  assert.equal(resolveMapId('random', () => 0), 'classic');
  assert.equal(resolveMapId('random', () => 0.99), 'bamboo');
  assert.equal(resolveMapId('unknown'), 'classic');
});

test('every map keeps spawn L-zones clear, never blocks isSpawn tiles, and stays connected', () => {
  for (const id of MAP_IDS) {
    const mapWithoutBlocks = new GameMap(GRID_WIDTH, GRID_HEIGHT, {
      mapId: id,
      generate: false,
    });
    assert.equal(mapWithoutBlocks.mapId, id);
    assert.equal(mapWithoutBlocks.theme, MAPS[id].theme);

    const reachable = bfsReachable(mapWithoutBlocks);
    for (const spawn of SPAWNS) {
      assert.ok(
        reachable.has(`${spawn.x},${spawn.y}`),
        `${id}: spawn (${spawn.x},${spawn.y}) must be reachable once crates are cleared`,
      );
    }

    // Generate several layouts so density randomness can never block a spawn pad
    for (let trial = 0; trial < 25; trial++) {
      const map = new GameMap(GRID_WIDTH, GRID_HEIGHT, { mapId: id });

      for (let y = 0; y < GRID_HEIGHT; y++) {
        for (let x = 0; x < GRID_WIDTH; x++) {
          if (map.isSpawn(x, y)) {
            assert.equal(map.isWall(x, y), false, `${id}: wall in spawn zone at ${x},${y}`);
            assert.equal(map.isBlock(x, y), false, `${id}: crate in spawn zone at ${x},${y}`);
          }
        }
      }

      // 3-tile L pad around each corner spawn: spawn, horizontal neighbor, vertical neighbor
      for (const spawn of SPAWNS) {
        const hx = spawn.x === 1 ? 2 : GRID_WIDTH - 3;
        const vy = spawn.y === 1 ? 2 : GRID_HEIGHT - 3;
        for (const [x, y] of [
          [spawn.x, spawn.y],
          [hx, spawn.y],
          [spawn.x, vy],
        ]) {
          assert.equal(map.isWall(x, y), false, `${id}: spawn pad wall at ${x},${y}`);
          assert.equal(map.isBlock(x, y), false, `${id}: spawn pad crate at ${x},${y}`);
        }
      }
    }
  }
});

test('fortress always contains its central crate cluster and open gates', () => {
  const map = new GameMap(GRID_WIDTH, GRID_HEIGHT, { mapId: 'fortress' });
  for (let y = 5; y <= 7; y++) {
    for (let x = 6; x <= 8; x++) {
      assert.equal(map.isBlock(x, y), true, `fortress vault block missing at ${x},${y}`);
    }
  }
  for (const [x, y] of [[7, 4], [7, 8], [4, 6], [10, 6]]) {
    assert.equal(map.isWall(x, y), false);
    assert.equal(map.isBlock(x, y), false);
  }
});

test('room stores map selection, exposes mapId/mapTheme, and picks random concrete map at start', () => {
  const room = new Room();
  room.id = 7;
  room.name = 'Map Room';
  room.setMode('coop');
  room.setPigCount(1);

  assert.equal(room.mapId, 'classic');
  assert.equal(room.setMap('nope'), false);
  assert.equal(room.setMap('fortress'), true);
  assert.equal(room.mapId, 'fortress');
  assert.equal(room.getPublicInfo().mapId, 'fortress');
  assert.equal(room.getPublicInfo().mapTheme, 'theme-fortress');
  assert.equal(room.getState().mapId, 'fortress');
  assert.equal(room.getState().mapTheme, 'theme-fortress');

  const human = {
    id: 1,
    nickname: 'Bird',
    socket: null,
    roomId: 7,
    isAI: false,
    team: null,
    x: 0,
    y: 0,
  };
  room.addPlayer(human);
  assert.equal(room.startNow(), true);
  assert.equal(room.map.mapId, 'fortress');
  assert.equal(room.map.theme, 'theme-fortress');
  assert.equal(room.getState().mapId, 'fortress');
  assert.equal(room.getState().mapTheme, 'theme-fortress');

  // Map cannot change while a match is active
  assert.equal(room.setMap('ice'), false);
  assert.equal(room.map.mapId, 'fortress');

  // Random picks a concrete map at start while the lobby keeps "random" selected
  room.reset();
  room.setMap(RANDOM_MAP_ID);
  assert.equal(room.getPublicInfo().mapId, 'random');
  assert.equal(room.getPublicInfo().mapTheme, 'theme-random');
  assert.equal(room.startNow(), true);
  const startedInfo = room.getState();
  assert.ok(MAP_IDS.includes(startedInfo.mapId));
  assert.equal(startedInfo.mapTheme, MAPS[startedInfo.mapId].theme);
  assert.equal(room.map.mapId, startedInfo.mapId);
  assert.equal(room.map.theme, startedInfo.mapTheme);
});

test('AI Pigs navigate every map without entering walls', () => {
  for (const id of MAP_IDS) {
    const room = new Room();
    room.id = 11;
    room.name = `AI ${id}`;
    room.setMode('coop');
    room.setPigCount(3);
    room.setMap(id);
    const human = {
      id: 1,
      nickname: 'Bird',
      socket: null,
      roomId: 11,
      isAI: false,
      team: null,
      x: 0,
      y: 0,
    };
    room.addPlayer(human);
    assert.equal(room.startNow(), true);

    for (let frame = 0; frame < 90; frame++) {
      updateAI(room, () => {});
      for (const pig of room.players.filter((p) => p.isAI)) {
        const tile = tileOf(pig);
        assert.equal(room.map.isInsideMap(tile.x, tile.y), true);
        assert.equal(
          room.map.isWall(tile.x, tile.y),
          false,
          `${id}: AI Pig entered wall at (${tile.x},${tile.y})`,
        );
      }
    }
  }
});

test('createPig spawns on a valid non-wall spawn tile on every map', () => {
  for (const id of MAP_IDS) {
    const room = new Room();
    room.id = 1;
    room.name = `Spawn ${id}`;
    room.setMode('coop');
    room.gameState = { bombs: [], powerUps: [] };
    room.map = new GameMap(GRID_WIDTH, GRID_HEIGHT, { mapId: id, generate: false });
    const pig = createPig(room, SPAWNS[0], 0, 'medium');
    const tile = tileOf(pig);
    assert.equal(room.map.isWall(tile.x, tile.y), false);
    assert.ok(pig.x >= TILE_SIZE && pig.x + PLAYER_SIZE <= GRID_WIDTH * TILE_SIZE);
    assert.ok(pig.y >= TILE_SIZE && pig.y + PLAYER_SIZE <= GRID_HEIGHT * TILE_SIZE);
  }
});
