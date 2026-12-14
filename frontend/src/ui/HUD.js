import { h, render, patch } from '../../framework/src/index.js';
import { renderLives } from './components/Lives.js';
import { renderPlayerCounter } from './components/PlayerCounter.js';
import { renderCountdown } from './components/Countdown.js';
import { PLAYER_PALETTES } from '../engine/Sprites.js';

export default class HUD {
  constructor(container) {
    this.container = container;
    this.old = null;
    this.node = null;
    this.data = {
      players: [],
      localPlayerId: null,
      maxPlayers: 4,
      countdown: null,
    };
  }

  update(data = {}) {
    this.data = { ...this.data, ...data };
    this.render();
  }

  render() {
    const { players, localPlayerId, maxPlayers, countdown } = this.data;

    const meta = [
      h('span', { class: 'hud-label' }, ['Players']),
      renderPlayerCounter(players.length, maxPlayers),
    ];
    if (countdown != null) meta.push(renderCountdown(countdown));

    const next = h('div', { class: 'hud-inner' }, [
      h(
        'div',
        { class: 'hud-players' },
        players.map((player, index) => {
          const isLocal = player.id === localPlayerId;
          const lives = Math.max(0, player.lives ?? 0);
          const isDead = !player.alive || lives <= 0;
          const palette = PLAYER_PALETTES[index % PLAYER_PALETTES.length];

          return h(
            'div',
            {
              class: `hud-player${isLocal ? ' local' : ''}${isDead ? ' is-out' : ''}`,
              key: String(player.id),
              style: `--chip:${palette.primary};--chip-visor:${palette.visor};`,
              'aria-label': `${player.nickname || 'Player'}, ${lives} ${
                lives === 1 ? 'life' : 'lives'
              }${isLocal ? ', you' : ''}`,
            },
            [
              h('span', { class: 'hud-badge-dot', 'aria-hidden': 'true' }),
              h('span', { class: 'hud-name' }, [player.nickname || 'Player']),
              renderLives(lives),
            ],
          );
        }),
      ),
      h('div', { class: 'hud-meta' }, meta),
    ]);

    this.node = this.old ? patch(this.old, next, this.node) : render(next, this.container);
    this.old = next;
  }
}
