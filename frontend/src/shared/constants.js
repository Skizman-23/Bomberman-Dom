// Shared constants synced with backend/server/game/config.js

export const GRID_WIDTH = 15;
export const GRID_HEIGHT = 13;
export const TILE_SIZE = 50;
export const PLAYER_SIZE = 36;
export const BOMB_TIMER = 3000;
export const EXPLOSION_DURATION = 500;
export const MAX_RANGE = 10;
export const MAX_LIVES = 5;
export const BOMB_PASS_DURATION_MS = 10000;
export const BLOCK_PASS_DURATION_MS = 10000;

export const GAME_MODES = ['ffa', 'coop', 'team'];

export const MODE_LABELS = {
  ffa: 'Free-For-All',
  coop: 'Co-Op vs Pigs',
  team: '2v2 Teams',
};

export const MODE_SHORT_LABELS = {
  ffa: 'FFA',
  coop: 'Co-Op',
  team: '2v2',
};

export const AI_DIFFICULTIES = ['easy', 'medium', 'hard'];
export const DEFAULT_AI_DIFFICULTY = 'medium';

export const AI_DIFFICULTY_LABELS = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

export const AI_DIFFICULTY_DESCS = {
  easy: 'Relaxed Pigs — slower movement and fewer bombs.',
  medium: 'Smart Pigs — balanced hunting, dodging, and power-ups.',
  hard: 'Pro Pigs — fast, relentless, 2 bombs & range 2 start.',
};

export const TEAM_META = {
  birds: { label: 'Birds', color: '#e53935' },
  pigs: { label: 'Pigs', color: '#43a047' },
  red: { label: 'Red Birds', color: '#e53935' },
  blue: { label: 'Blue Birds', color: '#1e88e5' },
};

export const POWERUP_TYPES = [
  'bomb',
  'flame',
  'speed',
  'bombPush',
  'bombPass',
  'blockPass',
  'detonator',
  'oneUp',
];

export const ABILITY_POWERUPS = ['bombPush', 'bombPass', 'blockPass', 'detonator'];

export const POWERUP_META = {
  bomb: { label: 'Extra Bomb', short: 'Bomb', color: '#f9c80e' },
  flame: { label: 'Flame Range', short: 'Flame', color: '#ff7043' },
  speed: { label: 'Speed Boost', short: 'Speed', color: '#29b6f6' },
  bombPush: { label: 'Bomb Push', short: 'Push', color: '#ab47bc' },
  bombPass: { label: 'Bomb Pass', short: 'B-Pass', color: '#26a69a' },
  blockPass: { label: 'Block Pass', short: 'W-Pass', color: '#8d6e63' },
  detonator: { label: 'Detonator', short: 'Deton.', color: '#ef5350' },
  oneUp: { label: '1-Up Heart', short: '1-Up', color: '#ec407a' },
};

// Local sprite assets generated into frontend/assets/sprites/
export const BIRD_SPRITES = [
  { key: 'red', src: './assets/sprites/red.png', label: 'Red', color: '#e53935' },
  { key: 'chuck', src: './assets/sprites/chuck.png', label: 'Chuck', color: '#fdd835' },
  { key: 'bomb', src: './assets/sprites/bomb.png', label: 'Bomb', color: '#37474f' },
  { key: 'blue', src: './assets/sprites/blue.png', label: 'Blues', color: '#1e88e5' },
];

export const PIG_SPRITE = {
  key: 'pig',
  src: './assets/sprites/pig.png',
  label: 'Pig',
  color: '#43a047',
};
