import { h, render, patch } from '../../framework/src/index.js';
import { TILE_SIZE, PLAYER_SIZE } from '../world/map/Map.js';
import {
  PLAYER_PALETTES,
  arenaDefsVNode,
  wallTileSvg,
  blockTileSvg,
  playerSpriteSvg,
  bombSpriteSvg,
  explosionSpriteSvg,
  powerUpSpriteSvg,
} from './Sprites.js';

const URGENT_BOMB_MS = 900;

export class Renderer {
  constructor(container) {
    this.container = container;
    this.boardNode = null;

    this._blocksNode = null;
    this._blocksVNode = null;
    this._blockVersion = -1;

    this._powerUpsNode = null;
    this._powerUpsVNode = null;
    this._powerUpVersion = -1;

    this._bombsNode = null;
    this._bombsVNode = null;
    this._bombSignature = '';

    this._explosionsNode = null;
    this._explosionsVNode = null;
    this._explosionVersion = -1;

    this._playersNode = null;
    this._playersVNode = null;
    this._playerSignature = '';

    this._playerEls = new Map();
  }

  initBoard(state) {
    const widthPx = state.map.width * TILE_SIZE;
    const heightPx = state.map.height * TILE_SIZE;

    const wallTiles = [];
    for (let i = 0; i < state.map.tiles.length; i++) {
      const t = state.map.tiles[i];
      if (t.type === 'wall') {
        wallTiles.push(this.tile(`wall-${t.x}-${t.y}`, 'tile wall', t.x, t.y, [wallTileSvg()]));
      }
    }

    this._blocksVNode = h('div', { class: 'layer layer-blocks' }, []);
    this._powerUpsVNode = h('div', { class: 'layer layer-powerups' }, []);
    this._bombsVNode = h('div', { class: 'layer layer-bombs' }, []);
    this._explosionsVNode = h('div', { class: 'layer layer-explosions' }, []);
    this._playersVNode = h('div', { class: 'layer layer-players' }, []);

    const boardVNode = h(
      'div',
      {
        id: 'game-board',
        style: `width:${widthPx}px;height:${heightPx}px;`,
      },
      [
        arenaDefsVNode(),
        h('div', { class: 'layer layer-static' }, wallTiles),
        this._blocksVNode,
        this._powerUpsVNode,
        this._bombsVNode,
        this._explosionsVNode,
        this._playersVNode,
      ],
    );

    this.boardNode = render(boardVNode, this.container);
    this._blocksNode = this.boardNode.querySelector('.layer-blocks');
    this._powerUpsNode = this.boardNode.querySelector('.layer-powerups');
    this._bombsNode = this.boardNode.querySelector('.layer-bombs');
    this._explosionsNode = this.boardNode.querySelector('.layer-explosions');
    this._playersNode = this.boardNode.querySelector('.layer-players');
  }

  render(state, alpha = 1) {
    if (!state.map) return;
    if (!this.boardNode) this.initBoard(state);

    const now = performance.now();

    if (state.map.blockVersion !== this._blockVersion) {
      this._blockVersion = state.map.blockVersion;
      const blocks = [];
      for (let i = 0; i < state.map.tiles.length; i++) {
        const t = state.map.tiles[i];
        if (t.type === 'block') {
          blocks.push(this.tile(`block-${t.x}-${t.y}`, 'tile block', t.x, t.y, [blockTileSvg()]));
        }
      }
      const next = h('div', { class: 'layer layer-blocks' }, blocks);
      patch(this._blocksVNode, next, this._blocksNode);
      this._blocksVNode = next;
    }

    if (state.powerUpVersion !== this._powerUpVersion) {
      this._powerUpVersion = state.powerUpVersion;
      const items = state.powerUps.map((p) =>
        this.tile(`powerup-${p.id}`, `powerup ${p.type || ''}`.trim(), p.x, p.y, [powerUpSpriteSvg(p.type)]),
      );
      const next = h('div', { class: 'layer layer-powerups' }, items);
      patch(this._powerUpsVNode, next, this._powerUpsNode);
      this._powerUpsVNode = next;
    }

    let bombSig = `${state.bombVersion}|`;
    for (let i = 0; i < state.bombs.length; i++) {
      if (state.bombs[i].timer <= URGENT_BOMB_MS) bombSig += `${state.bombs[i].id},`;
    }
    if (bombSig !== this._bombSignature) {
      this._bombSignature = bombSig;
      const items = state.bombs.map((b) =>
        this.tile(
          `bomb-${b.id}`,
          `bomb${b.timer <= URGENT_BOMB_MS ? ' is-urgent' : ''}`,
          b.x,
          b.y,
          [bombSpriteSvg()],
        ),
      );
      const next = h('div', { class: 'layer layer-bombs' }, items);
      patch(this._bombsVNode, next, this._bombsNode);
      this._bombsVNode = next;
    }

    if (state.explosionVersion !== this._explosionVersion) {
      this._explosionVersion = state.explosionVersion;
      const items = state.explosions.map((e) =>
        this.tile(
          `exp-${e.id}`,
          `explosion explosion-${e.kind || 'center'}`,
          e.x,
          e.y,
          [explosionSpriteSvg(e.kind)],
        ),
      );
      const next = h('div', { class: 'layer layer-explosions' }, items);
      patch(this._explosionsVNode, next, this._explosionsNode);
      this._explosionsVNode = next;
    }

    let playerSig = '';
    for (const p of state.players.values()) {
      const dead = !p.alive || p.lives <= 0;
      const moving = p.isMovingAt(now) ? 1 : 0;
      const hit = p.isHitAt(now) ? 1 : 0;
      playerSig += `${p.id}:${p.facing}:${moving}:${hit}:${dead ? 1 : 0}|`;
    }
    if (playerSig !== this._playerSignature) {
      this._playerSignature = playerSig;
      const playerNodes = this.buildPlayers(state.players, state.localPlayerId, now);
      const next = h('div', { class: 'layer layer-players' }, playerNodes);
      patch(this._playersVNode, next, this._playersNode);
      this._playersVNode = next;
      this._playerEls.clear();
    }

    this.updatePlayerPositions(state.players, alpha);
  }

  tile(key, className, gridX, gridY, children = []) {
    return h(
      'div',
      {
        key,
        class: className,
        style: `width:${TILE_SIZE}px;height:${TILE_SIZE}px;transform:translate3d(${gridX * TILE_SIZE}px,${gridY * TILE_SIZE}px,0);`,
      },
      children,
    );
  }

  buildPlayers(players, localId, now) {
    const nodes = [];
    let index = 0;
    for (const player of players.values()) {
      const palette = PLAYER_PALETTES[index % PLAYER_PALETTES.length];
      const isDead = !player.alive || player.lives <= 0;
      const classes = [
        'player',
        `facing-${player.facing || 'down'}`,
        player.isMovingAt(now) ? 'is-moving' : '',
        player.isHitAt(now) ? 'is-hit' : '',
        isDead ? 'dead' : '',
        player.id === localId ? 'local' : '',
      ]
        .filter(Boolean)
        .join(' ');

      nodes.push(
        h(
          'div',
          {
            key: `player-${player.id}`,
            'data-pid': String(player.id),
            'data-name': player.nickname || 'Player',
            title: player.nickname || 'Player',
            class: classes,
            style: `width:${PLAYER_SIZE}px;height:${PLAYER_SIZE}px;--player-accent:${palette.primary};--player-visor:${palette.visor};`,
          },
          [
            h('div', { class: 'player-sprite-wrap' }, [playerSpriteSvg(index)]),
          ],
        ),
      );
      index++;
    }
    return nodes;
  }

  updatePlayerPositions(players, alpha) {
    for (const [id, player] of players) {
      let el = this._playerEls.get(id);
      if (!el || !el.isConnected) {
        el = this._playersNode?.querySelector(`[data-pid="${id}"]`);
        if (el) this._playerEls.set(id, el);
      }

      if (el) {
        const rx = player.prevX + (player.x - player.prevX) * alpha;
        const ry = player.prevY + (player.y - player.prevY) * alpha;
        el.style.transform = `translate3d(${rx.toFixed(2)}px, ${ry.toFixed(2)}px, 0)`;
      }
    }
  }

  destroy() {
    if (this.boardNode) {
      this.boardNode.remove();
      this.boardNode = null;
    }
    this._blocksNode = null;
    this._blocksVNode = null;
    this._blockVersion = -1;
    this._powerUpsNode = null;
    this._powerUpsVNode = null;
    this._powerUpVersion = -1;
    this._bombsNode = null;
    this._bombsVNode = null;
    this._bombSignature = '';
    this._explosionsNode = null;
    this._explosionsVNode = null;
    this._explosionVersion = -1;
    this._playersNode = null;
    this._playersVNode = null;
    this._playerSignature = '';
    this._playerEls.clear();
  }
}
