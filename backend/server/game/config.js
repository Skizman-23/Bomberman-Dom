// All tunable game rules and limits, shared by the game modules

const TICK_RATE = 60;             // ticks per second
const TICK_MS = 1000 / TICK_RATE; // one tick in ms, about 16.67

const GRID_WIDTH = 15;
const GRID_HEIGHT = 13;
const TILE_SIZE = 50;
const PLAYER_SIZE = 36;

const BOMB_TIMER = 3000;          // ms until a bomb detonates
const EXPLOSION_DURATION = 500;   // ms a flame stays on the board
const DROP_CHANCE = 0.35;         // chance a broken block drops a power-up
const BLOCK_DENSITY = 0.5;        // probability of destructible crate per open tile

const POWERUP_TYPES = [
  'bomb',
  'flame',
  'speed',
  'bombPush',
  'bombPass',
  'blockPass',
  'detonator',
  'oneUp',
];

const DEFAULT_STATS = {
  lives: 3,
  alive: true,
  ghost: false,
  eliminated: false,
  speed: 3,
  bombs: 1,
  flameRange: 1,
  bombPush: false,
  bombPass: false,
  blockPass: false,
  detonator: false,
  bombPassMs: 0,
  blockPassMs: 0,
  invulnMs: 0,
};

// Ceilings that power-ups can never push a stat past
const MAX_SPEED = 6;
const MAX_BOMBS = 8;
const MAX_RANGE = 10;
const MAX_LIVES = 5;

// Movement & physics speeds (px per tick)
const PUSH_SPEED = 5;
const GHOST_SPEED = 3;
const CORNER_ASSIST_PX = 18;

// Timed power-up durations (ms)
const BOMB_PASS_DURATION_MS = 10000;
const BLOCK_PASS_DURATION_MS = 10000;

// Ghost & damage tuning
const INVULN_MS = 1500;
const GHOST_REVIVE_LIVES = 1;
const REVIVE_ANY_IN_FFA = true;

// AI Pig tuning
const AI_THINK_MS = 180;
const AI_BOMB_COOLDOWN_MS = 1650;
const AI_ESCAPE_BUFFER_MS = 380;

const AI_DIFFICULTIES = ['easy', 'medium', 'hard'];
const DEFAULT_AI_DIFFICULTY = 'medium';

const AI_DIFFICULTY_PROFILES = {
  easy: {
    thinkMs: 440,
    bombCooldownMs: 3600,
    escapeBufferMs: 460,
    huntBirds: false,
    seekPowerUps: false,
    useDetonator: false,
    speedDelta: -1,
    desperationEscape: false,
    startingBombs: 1,
    startingFlame: 1,
    randomMistakeChance: 0.25,
    laneJitterScale: 1.5,
  },
  medium: {
    thinkMs: 180,
    bombCooldownMs: 1650,
    escapeBufferMs: 380,
    huntBirds: true,
    seekPowerUps: true,
    useDetonator: true,
    speedDelta: 0,
    desperationEscape: true,
    startingBombs: 1,
    startingFlame: 1,
    randomMistakeChance: 0.04,
    laneJitterScale: 1.0,
  },
  hard: {
    thinkMs: 85,
    bombCooldownMs: 950,
    escapeBufferMs: 280,
    huntBirds: true,
    seekPowerUps: true,
    useDetonator: true,
    speedDelta: 1,
    desperationEscape: true,
    startingBombs: 2,
    startingFlame: 2,
    randomMistakeChance: 0,
    laneJitterScale: 0.6,
  },
};

// Rooms & modes
const GAME_MODES = ['ffa', 'coop', 'team'];
const DEFAULT_MODE = 'ffa';
const MAX_PLAYERS = 4;
const MIN_PLAYERS = 2;
const MIN_COOP_PIGS = 1;
const MAX_COOP_PIGS = 3;
const WAIT_TIMER_DURATION = 20 * 1000;
const READY_TIMER_DURATION = 10 * 1000;
const ROOM_TICK_INTERVAL = 1000;

// Corner spawn tiles matching frontend PlayerManager
const SPAWNS = [
  { x: 1, y: 1 },
  { x: 13, y: 1 },
  { x: 1, y: 11 },
  { x: 13, y: 11 },
];

// Friendly-fire rules for team/coop modes
const TEAM_FRIENDLY_FIRE = false;

module.exports = {
  TICK_RATE,
  TICK_MS,
  GRID_WIDTH,
  GRID_HEIGHT,
  TILE_SIZE,
  PLAYER_SIZE,
  BOMB_TIMER,
  EXPLOSION_DURATION,
  DROP_CHANCE,
  BLOCK_DENSITY,
  POWERUP_TYPES,
  DEFAULT_STATS,
  MAX_SPEED,
  MAX_BOMBS,
  MAX_RANGE,
  MAX_LIVES,
  PUSH_SPEED,
  GHOST_SPEED,
  CORNER_ASSIST_PX,
  BOMB_PASS_DURATION_MS,
  BLOCK_PASS_DURATION_MS,
  INVULN_MS,
  GHOST_REVIVE_LIVES,
  REVIVE_ANY_IN_FFA,
  AI_THINK_MS,
  AI_BOMB_COOLDOWN_MS,
  AI_ESCAPE_BUFFER_MS,
  AI_DIFFICULTIES,
  DEFAULT_AI_DIFFICULTY,
  AI_DIFFICULTY_PROFILES,
  GAME_MODES,
  DEFAULT_MODE,
  MAX_PLAYERS,
  MIN_PLAYERS,
  MIN_COOP_PIGS,
  MAX_COOP_PIGS,
  WAIT_TIMER_DURATION,
  READY_TIMER_DURATION,
  ROOM_TICK_INTERVAL,
  SPAWNS,
  TEAM_FRIENDLY_FIRE,
};
