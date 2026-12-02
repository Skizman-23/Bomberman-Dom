export class Player {
  #lives = 3;
  #alive = true;
  #ghost = false;
  #eliminated = false;
  #speed = 3;
  #bombs = 1;
  #flameRange = 1;
  #bombPush = false;
  #bombPass = false;
  #blockPass = false;
  #bombPassMs = 0;
  #blockPassMs = 0;
  #detonator = false;
  #invulnMs = 0;
  #collectedPowerUps = [];

  constructor(id, nickname, x, y, meta = {}) {
    this.id = id;
    this.nickname = nickname;
    this.x = x;
    this.y = y;
    this.team = meta.team || null;
    this.isAI = Boolean(meta.isAI);
    this.spriteIndex = meta.spriteIndex ?? 0;
  }

  get lives() { return this.#lives; }
  get alive() { return this.#alive; }
  get ghost() { return this.#ghost; }
  get eliminated() { return this.#eliminated; }
  get speed() { return this.#speed; }
  get bombs() { return this.#bombs; }
  get flameRange() { return this.#flameRange; }
  get bombPush() { return this.#bombPush; }
  get bombPass() { return this.#bombPass; }
  get blockPass() { return this.#blockPass; }
  get bombPassMs() { return this.#bombPassMs; }
  get blockPassMs() { return this.#blockPassMs; }
  get detonator() { return this.#detonator; }
  get invulnMs() { return this.#invulnMs; }
  get collectedPowerUps() { return [...this.#collectedPowerUps]; }

  setServerState(lives, alive, ghost = false, eliminated = false, invulnMs = 0) {
    this.#lives = lives;
    this.#alive = Boolean(alive);
    this.#ghost = Boolean(ghost);
    this.#eliminated = Boolean(eliminated);
    if (invulnMs !== undefined) this.#invulnMs = Math.max(0, invulnMs);
  }

  setInvuln(ms) {
    this.#invulnMs = Math.max(0, ms);
  }

  tickInvuln(deltaMs) {
    if (this.#invulnMs > 0) {
      this.#invulnMs = Math.max(0, this.#invulnMs - deltaMs);
    }
    if (this.#bombPassMs > 0) {
      this.#bombPassMs = Math.max(0, this.#bombPassMs - deltaMs);
    }
    if (this.#blockPassMs > 0) {
      this.#blockPassMs = Math.max(0, this.#blockPassMs - deltaMs);
    }
  }

  setStats(stats = {}) {
    if (stats.lives !== undefined) this.#lives = stats.lives;
    if (stats.alive !== undefined) this.#alive = Boolean(stats.alive);
    if (stats.ghost !== undefined) this.#ghost = Boolean(stats.ghost);
    if (stats.eliminated !== undefined) this.#eliminated = Boolean(stats.eliminated);
    if (stats.speed !== undefined) this.#speed = stats.speed;
    if (stats.bombs !== undefined) this.#bombs = stats.bombs;
    if (stats.flameRange !== undefined) this.#flameRange = stats.flameRange;
    if (stats.bombPush !== undefined) this.#bombPush = Boolean(stats.bombPush);
    if (stats.bombPass !== undefined) this.#bombPass = Boolean(stats.bombPass);
    if (stats.blockPass !== undefined) this.#blockPass = Boolean(stats.blockPass);
    if (stats.bombPassMs !== undefined) this.#bombPassMs = Math.max(0, stats.bombPassMs);
    if (stats.blockPassMs !== undefined) this.#blockPassMs = Math.max(0, stats.blockPassMs);
    if (stats.detonator !== undefined) this.#detonator = Boolean(stats.detonator);
    if (stats.invulnMs !== undefined) this.#invulnMs = Math.max(0, stats.invulnMs);
    if (Array.isArray(stats.collectedPowerUps)) {
      this.#collectedPowerUps = [...stats.collectedPowerUps];
    }
    if (stats.team !== undefined) this.team = stats.team;
    if (stats.isAI !== undefined) this.isAI = Boolean(stats.isAI);
  }
}
