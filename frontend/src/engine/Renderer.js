import { h, render, patch } from '../../framework/src/index.js';
import { TILE_SIZE, PLAYER_SIZE } from '../world/map/Map.js';
import { BIRD_SPRITES, PIG_SPRITE } from '../shared/constants.js';
import { renderBombIcon, renderPowerUpIcon, renderBirdFallbackSvg } from '../ui/components/Icons.js';

export class Renderer {
  constructor(container) {
    this.container = container;
    this.vnode = null;
    this.domNode = null;

    this._tileVNodes = null;
    this._tileCount = null;
    this._tileMapId = null;
    this._playerEls = new Map();
    this._bombEls = new Map();
    this._renderPos = new Map();
    this._bombRenderPos = new Map();
    this._lastFrameTime = 0;
    this._shakeTimer = null;
    this._failedSprites = new Set();
  }

  triggerShake() {
    if (!this.domNode) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    this.domNode.classList.remove('board-shake');
    // Force reflow so rapid chain blasts retrigger cleanly
    void this.domNode.offsetWidth;
    this.domNode.classList.add('board-shake');
    clearTimeout(this._shakeTimer);
    this._shakeTimer = setTimeout(() => {
      this.domNode?.classList.remove('board-shake');
    }, 220);
  }

  render(state) {
    if (!state?.map) return;
    const newVNode = this.buildBoard(state);

    if (this.domNode) patch(this.vnode, newVNode, this.domNode);
    else this.domNode = render(newVNode, this.container);

    const now = performance.now();
    const dt = this._lastFrameTime ? Math.min(0.05, Math.max(0.001, (now - this._lastFrameTime) / 1000)) : 1 / 60;
    this._lastFrameTime = now;
    const alpha = 1 - Math.exp(-32 * dt);

    this.vnode = newVNode;
    this.updatePlayerPositions(state.players, alpha);
    this.updateBombPositions(state.bombs, alpha);
  }

  buildBoard(state) {
    const mapId = state.map.mapId || 'classic';
    const mapTheme = state.map.mapTheme || 'theme-classic';

    if (
      !this._tileVNodes ||
      this._tileCount !== state.map.tiles.length ||
      this._tileMapId !== `${mapId}:${mapTheme}`
    ) {
      this._tileVNodes = state.map.tiles.map((t) =>
        this.tile(`tile-${t.x}-${t.y}`, `tile ${t.type}`, t.x, t.y),
      );
      this._tileCount = state.map.tiles.length;
      this._tileMapId = `${mapId}:${mapTheme}`;
    }

    return h(
      'div',
      {
        id: 'game-board',
        key: 'board',
        class: `game-board ${mapTheme}`,
        'data-testid': 'game-board',
        'data-map-id': mapId,
        'data-map-theme': mapTheme,
        style: `width:${state.map.width * TILE_SIZE}px;height:${state.map.height * TILE_SIZE}px;`,
      },
      [
        ...this._tileVNodes,
        ...state.powerUps.map((p) => this.buildPowerUp(p)),
        ...state.bombs.map((b) => this.buildBomb(b)),
        ...state.explosions.map((e) => this.tile(`exp-${e.id}`, 'explosion', e.x, e.y)),
        ...this.buildPlayers(state.players, state.localPlayerId),
      ],
    );
  }

  tile(key, className, gridX, gridY) {
    return h('div', {
      key,
      class: className,
      style: `width:${TILE_SIZE}px;height:${TILE_SIZE}px;left:${gridX * TILE_SIZE}px;top:${gridY * TILE_SIZE}px;`,
    });
  }

  buildPowerUp(p) {
    const type = p.type || 'bomb';
    return h(
      'div',
      {
        key: `powerup-${p.id}`,
        class: `powerup ${type}`,
        title: type,
        style: `width:${TILE_SIZE}px;height:${TILE_SIZE}px;left:${p.x * TILE_SIZE}px;top:${p.y * TILE_SIZE}px;`,
      },
      [h('div', { class: 'powerup-inner' }, [renderPowerUpIcon(type, 26)])],
    );
  }

  buildBomb(b) {
    return h(
      'div',
      {
        key: `bomb-${b.id}`,
        'data-bid': String(b.id),
        class: 'bomb',
        style: `width:${TILE_SIZE}px;height:${TILE_SIZE}px;`,
      },
      [
        h('div', { class: 'bomb-ring' }),
        h('div', { class: 'bomb-inner' }, [renderBombIcon(36)]),
      ],
    );
  }

  buildPlayers(players, localId) {
    return Array.from(players.values()).map((player, index) => {
      const spriteMeta = player.isAI
        ? PIG_SPRITE
        : BIRD_SPRITES[(player.spriteIndex ?? index) % BIRD_SPRITES.length];

      const classes = [
        'player',
        player.id === localId ? 'local' : '',
        player.isAI ? 'ai' : '',
        player.team ? `team-${player.team}` : '',
        player.ghost ? 'ghost' : '',
        player.eliminated ? 'eliminated' : '',
        !player.alive && !player.ghost ? 'dead' : '',
        player.invulnMs > 0 ? 'invuln' : '',
      ]
        .filter(Boolean)
        .join(' ');

      const useFallback = this._failedSprites.has(spriteMeta.key);
      const visual = useFallback
        ? renderBirdFallbackSvg(spriteMeta.key, 38)
        : h('img', {
            class: 'player-img',
            src: spriteMeta.src,
            alt: player.nickname || spriteMeta.label,
            draggable: 'false',
            referrerpolicy: 'no-referrer',
            onError: () => {
              this._failedSprites.add(spriteMeta.key);
            },
          });

      return h(
        'div',
        {
          key: `player-${player.id}`,
          'data-pid': String(player.id),
          'data-testid': `player-${player.id}`,
          class: classes,
          style: `width:${PLAYER_SIZE}px;height:${PLAYER_SIZE}px;`,
        },
        [
          h('div', { class: 'player-sprite' }, [visual]),
        ],
      );
    });
  }

  updatePlayerPositions(players, alpha = 0.42) {
    const activeIds = new Set();
    for (const [id, player] of players) {
      const key = String(id);
      activeIds.add(key);
      let el = this._playerEls.get(key);
      if (!el || !el.isConnected) {
        el = this.domNode?.querySelector(`[data-pid="${key}"]`);
        if (el) this._playerEls.set(key, el);
      }

      let pos = this._renderPos.get(key);
      if (!pos) {
        pos = { x: player.x, y: player.y };
        this._renderPos.set(key, pos);
      } else {
        const dx = player.x - pos.x;
        const dy = player.y - pos.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 48 || dist < 0.25) {
          pos.x = player.x;
          pos.y = player.y;
        } else {
          pos.x += dx * alpha;
          pos.y += dy * alpha;
        }
      }

      if (el) {
        el.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`;
      }
    }

    for (const key of this._renderPos.keys()) {
      if (!activeIds.has(key)) {
        this._renderPos.delete(key);
        this._playerEls.delete(key);
      }
    }
  }

  updateBombPositions(bombs, alpha = 0.42) {
    const activeIds = new Set();
    for (const bomb of bombs) {
      const key = String(bomb.id);
      activeIds.add(key);
      let el = this._bombEls.get(key);
      if (!el || !el.isConnected) {
        el = this.domNode?.querySelector(`[data-bid="${key}"]`);
        if (el) this._bombEls.set(key, el);
      }

      const targetX = typeof bomb.px === 'number' ? bomb.px : bomb.x * TILE_SIZE;
      const targetY = typeof bomb.py === 'number' ? bomb.py : bomb.y * TILE_SIZE;
      let pos = this._bombRenderPos.get(key);
      if (!pos) {
        pos = { x: targetX, y: targetY };
        this._bombRenderPos.set(key, pos);
      } else {
        const dx = targetX - pos.x;
        const dy = targetY - pos.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 60 || dist < 0.25) {
          pos.x = targetX;
          pos.y = targetY;
        } else {
          pos.x += dx * alpha;
          pos.y += dy * alpha;
        }
      }

      if (el) {
        el.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`;
      }
    }

    for (const key of this._bombRenderPos.keys()) {
      if (!activeIds.has(key)) {
        this._bombRenderPos.delete(key);
        this._bombEls.delete(key);
      }
    }
  }

  destroy() {
    clearTimeout(this._shakeTimer);
    if (this.domNode) {
      this.domNode.remove();
      this.domNode = null;
      this.vnode = null;
    }
    this._tileVNodes = null;
    this._tileCount = null;
    this._tileMapId = null;
    this._playerEls.clear();
    this._bombEls.clear();
    this._renderPos.clear();
    this._bombRenderPos.clear();
    this._lastFrameTime = 0;
  }
}
