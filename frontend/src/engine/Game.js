import { GameLoop } from './GameLoop.js';
import { GameState } from './GameState.js';
import { Performance } from './Performance.js';
import { Renderer } from './Renderer.js';
import { BombManager } from '../gameplay/BombManager.js';
import { PlayerManager } from '../world/player/PlayerManager.js';
import { Input } from '../world/player/playerinput.js';
import { SERVER_EVENTS } from '../shared/events.js';

export class GameEngine {
  constructor() {
    this.state = new GameState();
    this.performance = new Performance();
    this.renderer = null;
    this.gameplay = null;
    this.players = new PlayerManager();
    this.input = new Input();
    this.wsClient = null;
    this.chatOpen = false;

    this.onMove = null;
    this.onPlayers = null;
    this.onWinner = null;

    this._playersKey = '';
    this._finished = false;
    this._offServer = [];

    this.loop = new GameLoop(
      (step) => this.update(step),
      () => this.render(),
      this.performance,
    );
  }

  init(
    container,
    {
      localPlayerId = 'local',
      players = [],
      map = [],
      mapId = 'classic',
      mapTheme = 'theme-classic',
      mode = 'ffa',
      wsClient = null,
    } = {},
  ) {
    this.destroy();
    this.state.reset();
    this.state.localPlayerId = localPlayerId;
    this.state.mode = mode || 'ffa';
    if (wsClient) this.wsClient = wsClient;

    this.state.setMap(map, { mapId, mapTheme });

    this._playersKey = '';
    this._finished = false;

    const list = players.length
      ? players
      : [{ id: localPlayerId, nickname: 'Player' }];

    for (const p of list) {
      const player = this.players.addPlayer(p.id, p.nickname, {
        x: p.x,
        y: p.y,
        team: p.team,
        isAI: p.isAI,
      });
      if (player) {
        player.setStats(p);
        this.state.players.set(p.id, player);
      }
    }

    this.gameplay = new BombManager({
      onShake: () => this.renderer?.triggerShake(),
    });
    this.gameplay.onEvent((fact) => this.wsClient?.send(fact));
    this.listenToServer();

    this.renderer = new Renderer(container);
  }

  setPlayerPosition(id, x, y) {
    const player = this.state.players.get(id);
    if (player) {
      player.x = x;
      player.y = y;
    }
  }

  listenToServer() {
    const gameEvents = [
      SERVER_EVENTS.PLACE_BOMB,
      SERVER_EVENTS.BOMB_MOVED,
      SERVER_EVENTS.EXPLOSION,
      SERVER_EVENTS.BLOCK_DESTROYED,
      SERVER_EVENTS.POWERUP_SPAWN,
      SERVER_EVENTS.POWERUP_COLLECTED,
      SERVER_EVENTS.PLAYER_HIT,
      SERVER_EVENTS.PLAYER_REVIVED,
      SERVER_EVENTS.PLAYER_ELIMINATED,
      SERVER_EVENTS.PLAYER_STATS,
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
    this.gameplay?.update(step, this.state, this.state.map);

    if (this.chatOpen || this._finished) return;

    const player = this.state.players.get(this.state.localPlayerId);
    if (!player || player.eliminated || (!player.alive && !player.ghost) || !this.state.map) {
      return;
    }

    // Living players can place bombs and trigger detonators; ghosts only move
    if (player.alive && !player.ghost) {
      if (this.input.consumeBomb()) {
        this.gameplay?.placeBomb(player, this.state);
      }
      if (this.input.consumeDetonate()) {
        this.gameplay?.detonateBomb(player);
      }
    } else {
      this.input.consumeBomb();
      this.input.consumeDetonate();
    }

    const { dx, dy } = this.input.getDirection();
    if (!dx && !dy) return;

    this.onMove?.(dx, dy);
  }

  render() {
    this.notifyPlayers();
    this.notifyWinner();
    this.renderer?.render(this.state);
  }

  notifyPlayers() {
    const players = [...this.state.players.values()];
    const key = players
      .map(
        (p) =>
          `${p.id}:${p.lives}:${p.alive}:${p.ghost}:${p.eliminated}:${p.bombs}:${p.flameRange}:${p.speed}:${p.bombPush}:${p.bombPass}:${Math.ceil((p.bombPassMs || 0) / 1000)}:${p.blockPass}:${Math.ceil((p.blockPassMs || 0) / 1000)}:${p.detonator}:${p.team}`,
      )
      .join('|');

    if (key !== this._playersKey) {
      this._playersKey = key;
      this.onPlayers?.(players);
    }
  }

  notifyWinner() {
    if (this._finished || !this.gameplay?.announced) return;
    this._finished = true;
    this.onWinner?.({
      winnerId: this.state.winner,
      winningTeam: this.state.winningTeam,
      mode: this.state.mode,
    });
  }

  destroy() {
    this.loop.stop();
    this._offServer.forEach((off) => off());
    this._offServer = [];
    this.gameplay = null;
    this.renderer?.destroy();
    this.renderer = null;
    this.players = new PlayerManager();
    this.input.reset();
  }
}
