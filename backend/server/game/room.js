const {
  GRID_WIDTH,
  GRID_HEIGHT,
  TILE_SIZE,
  PLAYER_SIZE,
  GAME_MODES,
  DEFAULT_MODE,
  AI_DIFFICULTIES,
  DEFAULT_AI_DIFFICULTY,
  MAX_PLAYERS,
  MIN_PLAYERS,
  MIN_COOP_PIGS,
  MAX_COOP_PIGS,
  WAIT_TIMER_DURATION,
  READY_TIMER_DURATION,
  ROOM_TICK_INTERVAL,
  SPAWNS,
} = require('./config');
const { GameMap } = require('./map');
const {
  isValidMapSelection,
  getMapMeta,
  getMapTheme,
  pickRandomMapId,
} = require('./maps');
const { initGameState } = require('./gameState');
const { initPlayerStats } = require('./playerStats');
const { stopTicking } = require('./gameLoop');
const { createPig } = require('./ai');

// Room states: waiting -> waitCountdown -> startCountdown -> playing
class Room {
  constructor() {
    this.id = null;
    this.name = null;
    this.players = [];
    this.maxPlayers = MAX_PLAYERS;
    this.mode = DEFAULT_MODE; // 'ffa' | 'coop' | 'team'
    this.pigCount = 1;        // 1..3 used when mode === 'coop'
    this.aiDifficulty = DEFAULT_AI_DIFFICULTY; // 'easy' | 'medium' | 'hard'
    this.mapId = 'classic';    // map id | 'random'
    this.state = 'waiting';

    this.waitTimer = null;
    this.readyTimer = null;
    this.ticker = null;
    this.waitTimerStartedAt = null;
    this.readyTimerStartedAt = null;

    this.onStateChange = null;
    this.onGameStart = null;

    this.map = null;
    this.gameState = null;
  }

  get humanPlayers() {
    return this.players.filter((p) => !p.isAI);
  }

  get hostId() {
    const host = this.humanPlayers[0];
    return host ? host.id : null;
  }

  get hostNickname() {
    const host = this.humanPlayers[0];
    return host ? host.nickname : null;
  }

  setMode(mode) {
    if (!GAME_MODES.includes(mode)) return false;
    if (this.state === 'playing') return false;

    this.mode = mode;
    this.assignTeams();

    // Clamp pigCount so humans + pigs <= maxPlayers
    if (this.mode === 'coop') {
      this.pigCount = this.clampPigCount(this.pigCount);
    }

    this.resetTimersOnly();
    this.checkStartConditions();
    this.emitStateChange();
    return true;
  }

  setPigCount(count) {
    const parsed = Number(count);
    if (!Number.isInteger(parsed)) return false;
    if (this.state === 'playing') return false;

    this.pigCount = this.clampPigCount(parsed);
    this.emitStateChange();
    return true;
  }

  setAiDifficulty(difficulty) {
    if (!AI_DIFFICULTIES.includes(difficulty)) return false;
    if (this.state === 'playing') return false;

    this.aiDifficulty = difficulty;
    this.emitStateChange();
    return true;
  }

  setMap(mapId) {
    if (!isValidMapSelection(mapId)) return false;
    if (this.state === 'playing') return false;

    this.mapId = mapId;
    this.emitStateChange();
    return true;
  }

  getSelectedMapId() {
    return this.map ? this.map.mapId : this.mapId;
  }

  getSelectedMapTheme() {
    return this.map ? this.map.theme : getMapTheme(this.mapId);
  }

  getSelectedMapName() {
    return this.map ? this.map.name : getMapMeta(this.mapId).name;
  }

  clampPigCount(count) {
    const roomMaxPigs = Math.max(MIN_COOP_PIGS, Math.min(MAX_COOP_PIGS, this.maxPlayers - Math.max(1, this.humanPlayers.length)));
    return Math.max(MIN_COOP_PIGS, Math.min(roomMaxPigs, count));
  }

  assignTeams() {
    const humans = this.humanPlayers;
    if (this.mode === 'coop') {
      humans.forEach((p) => {
        p.team = 'birds';
      });
      this.players.filter((p) => p.isAI).forEach((p) => {
        p.team = 'pigs';
      });
    } else if (this.mode === 'team') {
      humans.forEach((p, idx) => {
        p.team = idx % 2 === 0 ? 'red' : 'blue';
      });
    } else {
      humans.forEach((p) => {
        p.team = null;
      });
    }
  }

  canJoin() {
    if (this.isFull()) return false;
    return this.state === 'waiting' || this.state === 'waitCountdown';
  }

  canStartNow() {
    if (this.state === 'playing') return false;
    const count = this.humanPlayers.length;
    if (this.mode === 'coop') {
      return count >= 1 && count <= this.maxPlayers - 1;
    }
    return count >= MIN_PLAYERS;
  }

  addPlayer(player) {
    if (!this.canJoin() || this.hasPlayer(player.id)) {
      return false;
    }

    this.players.push(player);
    if (this.mode === 'coop') {
      this.pigCount = this.clampPigCount(this.pigCount);
    }
    this.assignTeams();
    this.checkStartConditions();
    return true;
  }

  removePlayer(playerId) {
    const player = this.players.find((p) => p.id === playerId);
    if (!player) return null;

    this.players = this.players.filter((p) => p.id !== playerId);

    if (this.humanPlayers.length === 0) {
      this.players = [];
      this.reset();
    } else {
      if (this.state !== 'playing') {
        this.assignTeams();
        this.checkStartConditions();
      }
    }

    return player;
  }

  hasPlayer(playerId) {
    return this.players.some((p) => p.id === playerId);
  }

  getPlayerCount() {
    return this.humanPlayers.length;
  }

  isFull() {
    const limit = this.mode === 'coop' ? this.maxPlayers - 1 : this.maxPlayers;
    return this.humanPlayers.length >= limit;
  }

  isEmpty() {
    return this.humanPlayers.length === 0;
  }

  clearTimers() {
    clearTimeout(this.waitTimer);
    clearTimeout(this.readyTimer);
    clearInterval(this.ticker);
    this.waitTimer = null;
    this.readyTimer = null;
    this.ticker = null;
  }

  resetTimersOnly() {
    this.clearTimers();
    this.waitTimerStartedAt = null;
    this.readyTimerStartedAt = null;
    if (this.state !== 'playing') {
      this.state = 'waiting';
    }
  }

  reset() {
    this.clearTimers();
    stopTicking(this);
    this.players = this.humanPlayers;
    this.waitTimerStartedAt = null;
    this.readyTimerStartedAt = null;
    this.state = 'waiting';
    this.gameState = null;
    this.map = null;
    this.assignTeams();
    this.emitStateChange();
  }

  checkStartConditions() {
    const count = this.getPlayerCount();
    if (this.state === 'playing') return;

    // Co-op mode lets the host click Start Game whenever ready (even solo)
    if (this.mode === 'coop') {
      if (count >= this.maxPlayers - 1 && this.state === 'waiting') {
        this.startWaitTimer();
      }
      return;
    }

    if (count < MIN_PLAYERS) {
      if (this.state !== 'waiting') this.reset();
      return;
    }

    if (this.state === 'startCountdown') return;

    if (count === this.maxPlayers) {
      this.startReadyTimer();
      return;
    }

    if (this.state === 'waiting') {
      this.startWaitTimer();
    }
  }

  startWaitTimer() {
    this.clearTimers();
    this.state = 'waitCountdown';
    this.waitTimerStartedAt = Date.now();
    this.readyTimerStartedAt = null;
    this.startTicker();
    this.emitStateChange();

    this.waitTimer = setTimeout(() => {
      this.waitTimer = null;
      if (this.canStartNow()) {
        this.startReadyTimer();
      } else {
        this.reset();
      }
    }, WAIT_TIMER_DURATION);
  }

  startReadyTimer() {
    this.clearTimers();
    this.state = 'startCountdown';
    this.waitTimerStartedAt = null;
    this.readyTimerStartedAt = Date.now();
    this.startTicker();
    this.emitStateChange();

    this.readyTimer = setTimeout(() => {
      this.readyTimer = null;
      this.startGame();
    }, READY_TIMER_DURATION);
  }

  startNow() {
    if (!this.canStartNow()) return false;
    this.startGame();
    return true;
  }

  rematch() {
    stopTicking(this);
    this.clearTimers();
    this.players = this.humanPlayers;
    if (this.humanPlayers.length === 0) return false;
    if (this.mode === 'coop' && this.humanPlayers.length >= 1) {
      this.startGame();
      return true;
    }
    if (this.humanPlayers.length >= MIN_PLAYERS) {
      this.startGame();
      return true;
    }
    this.reset();
    return false;
  }

  startGame() {
    this.clearTimers();
    stopTicking(this);

    // Strip any leftover AI entities from prior rounds
    this.players = this.humanPlayers;
    this.assignTeams();

    this.state = 'playing';
    const resolvedMapId = this.mapId === 'random' ? pickRandomMapId() : this.mapId;
    this.map = new GameMap(GRID_WIDTH, GRID_HEIGHT, { mapId: resolvedMapId });
    initGameState(this);

    const spawnOffset = (TILE_SIZE - PLAYER_SIZE) / 2;

    // Spawn humans
    this.players.forEach((player, index) => {
      const spawn = SPAWNS[index % SPAWNS.length];
      player.x = spawn.x * TILE_SIZE + spawnOffset;
      player.y = spawn.y * TILE_SIZE + spawnOffset;
      initPlayerStats(player);
    });

    // Spawn AI Pigs in coop mode (total entities capped at MAX_PLAYERS)
    if (this.mode === 'coop') {
      const humanCount = this.players.length;
      const maxPigs = Math.max(0, MAX_PLAYERS - humanCount);
      const count = Math.min(this.pigCount, maxPigs);

      for (let i = 0; i < count; i++) {
        const spawn = SPAWNS[(humanCount + i) % SPAWNS.length];
        const pig = createPig(this, spawn, i, this.aiDifficulty);
        this.players.push(pig);
      }
    }

    this.emitStateChange();

    if (this.onGameStart) {
      this.onGameStart();
    }
  }

  startTicker() {
    this.ticker = setInterval(() => this.emitStateChange(), ROOM_TICK_INTERVAL);
  }

  emitStateChange() {
    if (this.onStateChange) {
      this.onStateChange(this.getState());
    }
  }

  getState() {
    const now = Date.now();
    let waitTimeLeft = 0;
    let readyTimeLeft = 0;

    if (this.state === 'waitCountdown' && this.waitTimerStartedAt) {
      waitTimeLeft = Math.max(
        0,
        Math.ceil((WAIT_TIMER_DURATION - (now - this.waitTimerStartedAt)) / 1000),
      );
    }

    if (this.state === 'startCountdown' && this.readyTimerStartedAt) {
      readyTimeLeft = Math.max(
        0,
        Math.ceil((READY_TIMER_DURATION - (now - this.readyTimerStartedAt)) / 1000),
      );
    }

    return {
      state: this.state,
      mode: this.mode,
      pigCount: this.pigCount,
      aiDifficulty: this.aiDifficulty,
      mapId: this.getSelectedMapId(),
      mapTheme: this.getSelectedMapTheme(),
      mapName: this.getSelectedMapName(),
      canStart: this.canStartNow(),
      players: this.getPlayerCount(),
      maxPlayers: this.mode === 'coop' ? this.maxPlayers - 1 : this.maxPlayers,
      hostId: this.hostId,
      hostNickname: this.hostNickname,
      waitTimeLeft,
      readyTimeLeft,
    };
  }

  getPublicInfo() {
    return {
      id: this.id,
      name: this.name,
      mode: this.mode,
      pigCount: this.pigCount,
      aiDifficulty: this.aiDifficulty,
      mapId: this.getSelectedMapId(),
      mapTheme: this.getSelectedMapTheme(),
      mapName: this.getSelectedMapName(),
      canStart: this.canStartNow(),
      hostId: this.hostId,
      hostNickname: this.hostNickname,
      players: this.getPlayerCount(),
      maxPlayers: this.mode === 'coop' ? this.maxPlayers - 1 : this.maxPlayers,
      state: this.state,
    };
  }
}

module.exports = Room;
