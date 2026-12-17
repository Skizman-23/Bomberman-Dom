import { GameLoop } from './GameLoop.js';
import { GameState } from './GameState.js';
import { Performance } from './Performance.js';
import { Renderer } from './Renderer.js';
import { BombManager } from '../gameplay/BombManager.js';
import { OfflineMatch } from '../gameplay/OfflineMatch.js';
import { PlayerManager } from '../world/player/PlayerManager.js';
import { Input } from '../world/player/playerinput.js';
import { resolveCornerSlide } from '../world/map/Collision.js';
import { SERVER_EVENTS } from '../shared/events.js';

export class GameEngine {
  constructor() {
    this.state = new GameState();
    this.performance = new Performance();
    this.renderer = null;
    this.gameplay = null;
    this.offline = null;
    this.mode = 'online';
    this.players = new PlayerManager();
    this.input = new Input();
    this.wsClient = null;
    this.chatOpen = false;

    this.onMove = null;
    this.onPlayers = null;
    this.onWinner = null;
    this.onPerformance = null;
    this.onExplosion = null;

    this._lastPlayersCount = -1;
    this._lastPlayersHash = 0;
    this._finished = false;
    this._offServer = [];

    this.loop = new GameLoop(
      (step) => this.update(step),
      (alpha) => this.render(alpha),
      this.performance,
    );
  }

  init(
    container,
    { localPlayerId = 'local', players = [], map = [], wsClient = null, mode = 'online' } = {},
  ) {
    this.destroy();
    this.state.reset();
    this.state.localPlayerId = localPlayerId;
    this.mode = mode;
    if (wsClient) this.wsClient = wsClient;

    this.state.setMap(map);

    this._lastPlayersCount = -1;
    this._lastPlayersHash = 0;
    this._finished = false;

    const list = players.length
      ? players
      : [{ id: localPlayerId, nickname: 'Player' }];
    for (const p of list) {
      const player = this.players.addPlayer(p.id, p.nickname);
      if (player) {
        if (p) player.setStats(p);
        this.state.players.set(p.id, player);
      }
    }

    this.gameplay = new BombManager();
    this.gameplay.onExplosion(() => this.onExplosion?.());

    if (mode === 'offline') {
      this.offline = new OfflineMatch();
    } else {
      this.offline = null;
      this.gameplay.onEvent((fact) => this.wsClient?.send(fact));
      this.listenToServer();
    }

    this.renderer = new Renderer(container);
  }

  setPlayerPosition(id, x, y) {
    const player = this.state.players.get(id);
    if (player) {
      player.updatePosition(x, y);
    }
  }

  listenToServer() {
    const gameEvents = [
      SERVER_EVENTS.PLACE_BOMB,
      SERVER_EVENTS.EXPLOSION,
      SERVER_EVENTS.BLOCK_DESTROYED,
      SERVER_EVENTS.POWERUP_SPAWN,
      SERVER_EVENTS.POWERUP_COLLECTED,
      SERVER_EVENTS.PLAYER_HIT,
      SERVER_EVENTS.GAME_OVER,
    ];

    this._offServer = gameEvents
      .map((type) =>
        this.wsClient?.on(type, (msg) =>
          this.gameplay?.applyRemote(msg, this.state),
        ),
      )
      .filter(Boolean);

    const offLeft = this.wsClient?.on(SERVER_EVENTS.PLAYER_LEFT, (msg) => {
      if (msg.playerId !== this.state.localPlayerId) {
        this.state.players.delete(msg.playerId);
      }
    });
    if (offLeft) this._offServer.push(offLeft);
  }

  start() {
    this.loop.start();
  }

  update(step) {
    if (this.mode === 'offline' && this.offline) {
      this.offline.update(step, this.state, this.input, this.gameplay, this.onExplosion);
      return;
    }

    for (const player of this.state.players.values()) {
      player.capturePrev();
      player.syncTowardServer();
    }

    this.gameplay?.update(step, this.state, this.state.map);

    if (this.chatOpen || this._finished) return;

    const player = this.state.players.get(this.state.localPlayerId);
    if (!player?.alive || !this.state.map) return;

    if (this.input.consumeBomb()) {
      this.gameplay?.placeBomb(player, this.state);
    }

    const dir = this.input.getDirection();
    if (dir.dx === 0 && dir.dy === 0) return;

    const slid = resolveCornerSlide(
      player.x,
      player.y,
      dir.dx,
      dir.dy,
      player.speed,
      this.state.map,
    );

    const sendDx = slid.dx || dir.dx;
    const sendDy = slid.dy || dir.dy;
    player.setFacing(dir.dx, dir.dy);
    this.onMove?.(sendDx, sendDy);
  }

  render(alpha = 1) {
    this.notifyPlayers();
    this.notifyPerformance();
    this.notifyWinner();
    this.renderer?.render(this.state, alpha);
  }

  // Zero-allocation dirty check on steady frames
  notifyPlayers() {
    const count = this.state.players.size;
    let hash = count;
    let shift = 1;
    for (const p of this.state.players.values()) {
      hash = (hash * 31 + (p.lives | 0) * 2 + (p.alive ? 1 : 0) + shift) | 0;
      shift++;
    }

    if (count !== this._lastPlayersCount || hash !== this._lastPlayersHash) {
      this._lastPlayersCount = count;
      this._lastPlayersHash = hash;
      this.onPlayers?.([...this.state.players.values()]);
    }
  }

  notifyPerformance() {
    if (!this.performance.consumeDirty()) return;
    this.onPerformance?.({
      fps: this.performance.fps,
      frameTime: this.performance.frameTime,
    });
  }

  notifyWinner() {
    if (this._finished || !this.gameplay?.announced) return;
    this._finished = true;
    this.onWinner?.(this.state.winner);
  }

  destroy() {
    this.loop.stop();
    this._offServer.forEach((off) => off());
    this._offServer = [];
    this.gameplay = null;
    this.offline = null;
    this.renderer?.destroy();
    this.renderer = null;
    this.players = new PlayerManager();
    this.input.reset();
  }
}
