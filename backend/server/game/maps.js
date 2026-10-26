// Server-authoritative map registry.
// Every map keeps the same 15x13 grid, but owns its own wall layout, spawn-safe
// zones, destructible block rules, and visual theme class.

const { GRID_WIDTH, GRID_HEIGHT, BLOCK_DENSITY } = require('./config');

const RANDOM_MAP_ID = 'random';

function isBorder(x, y) {
  return x <= 0 || y <= 0 || x >= GRID_WIDTH - 1 || y >= GRID_HEIGHT - 1;
}

// Corner safe zones (the 2x2 playable corner: spawn L-shape + inner corner):
// no destructible crates ever spawn inside them, and maps keep the whole 2x2
// playable corner free of walls as well.
function isCornerSpawnZone(x, y) {
  if (isBorder(x, y)) return false;
  return (
    (x <= 2 && y <= 2) ||
    (x >= GRID_WIDTH - 3 && y <= 2) ||
    (x <= 2 && y >= GRID_HEIGHT - 3) ||
    (x >= GRID_WIDTH - 3 && y >= GRID_HEIGHT - 3)
  );
}

// 3-tile L around each corner spawn: (spawn tile + the two adjacent tiles).
const SPAWN_PADS = [
  [1, 1, 2, 1, 1, 2],
  [GRID_WIDTH - 2, 1, GRID_WIDTH - 3, 1, GRID_WIDTH - 2, 2],
  [1, GRID_HEIGHT - 2, 2, GRID_HEIGHT - 2, 1, GRID_HEIGHT - 3],
  [
    GRID_WIDTH - 2, GRID_HEIGHT - 2,
    GRID_WIDTH - 3, GRID_HEIGHT - 2,
    GRID_WIDTH - 2, GRID_HEIGHT - 3,
  ],
];

function isSpawnPad(x, y) {
  for (const pad of SPAWN_PADS) {
    for (let i = 0; i < pad.length; i += 2) {
      if (pad[i] === x && pad[i + 1] === y) return true;
    }
  }
  return false;
}

function makeKey(x, y) {
  return `${x},${y}`;
}

const MAP_LIST = [
  {
    id: 'classic',
    name: 'Green Meadows',
    description: 'Classic checkerboard stone pillars on lush grass with wooden crates.',
    theme: 'theme-classic',
    blockDensity: BLOCK_DENSITY,
    // Classic keeps its checkerboard pillar at (2,2), so only the 3-tile spawn
    // L-shape is marked as the safe spawn pad (still clear of walls + crates).
    isSpawn: isSpawnPad,
    isWall(x, y) {
      if (isBorder(x, y)) return true;
      // Classic Bomberman checkerboard pillars
      return x % 2 === 0 && y % 2 === 0;
    },
  },
  {
    id: 'fortress',
    name: 'Piggy Fortress',
    description: 'A stone castle ring with four entry gates guarding a rich crate vault.',
    theme: 'theme-fortress',
    blockDensity: 0.42,
    isSpawn: isCornerSpawnZone,
    isWall(x, y) {
      if (isBorder(x, y)) return true;

      // Outer corner watchtowers
      if (
        (x === 3 && y === 3) ||
        (x === 11 && y === 3) ||
        (x === 3 && y === 9) ||
        (x === 11 && y === 9)
      ) {
        return true;
      }

      // Central castle ring x=4..10, y=4..8 with 4 entry gates:
      // top (7,4), bottom (7,8), left (4,6), right (10,6)
      const onRingX = x >= 4 && x <= 10 && (y === 4 || y === 8);
      const onRingY = y >= 4 && y <= 8 && (x === 4 || x === 10);
      if (onRingX && !(x === 7)) return true;
      if (onRingY && !(y === 6)) return true;

      return false;
    },
    noBlock(x, y) {
      // Keep the four castle gates open so the ring reads clearly
      return (
        (x === 7 && y === 4) ||
        (x === 7 && y === 8) ||
        (x === 4 && y === 6) ||
        (x === 10 && y === 6)
      );
    },
    forcedBlocks: [],
    presetBlockPattern(x, y) {
      // High-value crate cluster inside the castle walls
      return x >= 6 && x <= 8 && y >= 5 && y <= 7;
    },
  },
  {
    id: 'canyon',
    name: 'Crossroads Canyon',
    description: 'Wide open cross lanes and red-rock corner mazes built for bomb-pushing brawls.',
    theme: 'theme-canyon',
    blockDensity: 0.42,
    isSpawn: isCornerSpawnZone,
    isWall(x, y) {
      if (isBorder(x, y)) return true;

      // Giant cross x=6..8 / y=5..7 stays completely open.
      // Symmetric rock L-mazes sit in the four corners.
      const rocks = new Set([
        '3,3', '4,3', '3,4', '5,4',
        '11,3', '10,3', '11,4', '9,4',
        '3,9', '4,9', '3,8', '5,8',
        '11,9', '10,9', '11,8', '9,8',
      ]);
      return rocks.has(makeKey(x, y));
    },
  },
  {
    id: 'ice',
    name: 'Ice Arena',
    description: 'A wide frozen arena dotted with symmetric ice pillars for fast 2v2 and detonator duels.',
    theme: 'theme-ice',
    blockDensity: 0.36,
    isSpawn: isCornerSpawnZone,
    isWall(x, y) {
      if (isBorder(x, y)) return true;

      // Few interior walls, perfectly symmetric around the center
      const pillars = new Set([
        '5,4', '9,4', '5,8', '9,8',
        '7,2', '7,10', '2,6', '12,6',
      ]);
      return pillars.has(makeKey(x, y));
    },
  },
  {
    id: 'bamboo',
    name: 'Bamboo Maze',
    description: 'A fair symmetric corridor maze with tight choke points for strategic trapping.',
    theme: 'theme-bamboo',
    blockDensity: 0.46,
    isSpawn: isCornerSpawnZone,
    isWall(x, y) {
      if (isBorder(x, y)) return true;

      const walls = new Set([
        // Side hedge segments (left + mirrored right)
        '3,4', '3,5', '3,7', '3,8',
        '11,4', '11,5', '11,7', '11,8',
        // Top / bottom choke gates with a single central opening at x=7
        '5,3', '6,3', '8,3', '9,3',
        '5,9', '6,9', '8,9', '9,9',
        // Inner bamboo walls framing the central room
        '5,5', '5,6', '5,7',
        '9,5', '9,6', '9,7',
      ]);
      return walls.has(makeKey(x, y));
    },
  },
];

const MAPS = Object.fromEntries(MAP_LIST.map((definition) => [definition.id, definition]));
const MAP_IDS = MAP_LIST.map((definition) => definition.id);

const RANDOM_MAP_META = {
  id: RANDOM_MAP_ID,
  name: 'Random Map',
  description: 'Surprise match — a random map is picked when the game starts.',
  theme: 'theme-random',
  blockDensity: null,
  random: true,
};

const SELECTABLE_MAP_IDS = [...MAP_IDS, RANDOM_MAP_ID];

function isValidMapSelection(mapId) {
  return SELECTABLE_MAP_IDS.includes(mapId);
}

function resolveMapId(mapId, rng = Math.random) {
  if (mapId === RANDOM_MAP_ID) {
    const index = Math.min(MAP_IDS.length - 1, Math.floor(rng() * MAP_IDS.length));
    return MAP_IDS[index];
  }
  return MAPS[mapId] ? mapId : 'classic';
}

function getMapDefinition(mapId) {
  return MAPS[mapId] || MAPS.classic;
}

function getMapMeta(mapId) {
  if (mapId === RANDOM_MAP_ID) return RANDOM_MAP_META;
  const definition = MAPS[mapId] || MAPS.classic;
  return {
    id: definition.id,
    name: definition.name,
    description: definition.description,
    theme: definition.theme,
    blockDensity: definition.blockDensity,
    random: false,
  };
}

function getMapTheme(mapId) {
  return getMapMeta(mapId).theme;
}

function pickRandomMapId(rng = Math.random) {
  return resolveMapId(RANDOM_MAP_ID, rng);
}

module.exports = {
  RANDOM_MAP_ID,
  MAP_LIST,
  MAPS,
  MAP_IDS,
  SELECTABLE_MAP_IDS,
  RANDOM_MAP_META,
  isValidMapSelection,
  resolveMapId,
  getMapDefinition,
  getMapMeta,
  getMapTheme,
  pickRandomMapId,
  isCornerSpawnZone,
  isSpawnPad,
};
