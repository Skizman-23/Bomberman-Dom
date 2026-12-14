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
    this.vnode = null;
    this.domNode = null;
    this._tileVNodes = null;
    this._tileCount = null;
    this._playerEls = new Map();
  }

  render(state) {
    const newVNode = this.buildBoard(state);

    if (this.domNode) patch(this.vnode, newVNode, this.domNode);
    else this.domNode = render(newVNode, this.container);

    this.vnode = newVNode;
    this.updatePlayerPositions(state.players);
  }

  buildBoard(state) {
    if (!this._tileVNodes || this._tileCount !== state.map.tiles.length) {
      this._tileVNodes = state.map.tiles.map((t) =>
        this.tile(
          `tile-${t.x}-${t.y}`,
          `tile ${t.type}`,
          t.x,
          t.y,
          t.type === 'wall' ? [wallTileSvg()] : t.type === 'block' ? [blockTileSvg()] : [],
        ),
      );
      this._tileCount = state.map.tiles.length;
    }

    return h(
      'div',
      {
        id: 'game-board',
        key: 'board',
        style: `width:${state.map.width * TILE_SIZE}px;height:${state.map.height * TILE_SIZE}px;`,
      },
      [
        arenaDefsVNode(),
        ...this._tileVNodes,
        ...state.powerUps.map((p) =>
          this.tile(
            `powerup-${p.id}`,
            `powerup ${p.type || ''}`.trim(),
            p.x,
            p.y,
            [powerUpSpriteSvg(p.type)],
          ),
        ),
        ...state.bombs.map((b) =>
          this.tile(
            `bomb-${b.id}`,
            `bomb${b.timer <= URGENT_BOMB_MS ? ' is-urgent' : ''}`,
            b.x,
            b.y,
            [bombSpriteSvg()],
          ),
        ),
        ...state.explosions.map((e) =>
          this.tile(
            `exp-${e.id}`,
            `explosion explosion-${e.kind || 'center'}`,
            e.x,
            e.y,
            [explosionSpriteSvg(e.kind)],
          ),
        ),
        ...this.buildPlayers(state.players, state.localPlayerId),
      ],
    );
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

  buildPlayers(players, localId) {
    return Array.from(players.values()).map((player, index) => {
      const palette = PLAYER_PALETTES[index % PLAYER_PALETTES.length];
      const isDead = !player.alive || player.lives <= 0;
      const classes = [
        'player',
        `facing-${player.facing || 'down'}`,
        player.isMoving ? 'is-moving' : '',
        player.isHit ? 'is-hit' : '',
        isDead ? 'dead' : '',
        player.id === localId ? 'local' : '',
      ]
        .filter(Boolean)
        .join(' ');

      return h(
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
      );
    });
  }

  updatePlayerPositions(players) {
    for (const [id, player] of players) {
      const key = String(id);
      let el = this._playerEls.get(key);

      if (!el || !el.isConnected) {
        el = this.domNode?.querySelector(`[data-pid="${key}"]`);
        if (el) this._playerEls.set(key, el);
      }

      if (el) {
        el.style.transform = `translate3d(${player.renderX.toFixed(2)}px, ${player.renderY.toFixed(2)}px, 0)`;
      }
    }
  }

  destroy() {
    if (this.domNode) {
      this.domNode.remove();
      this.domNode = null;
      this.vnode = null;
    }
    this._tileVNodes = null;
    this._tileCount = null;
    this._playerEls.clear();
  }
}
