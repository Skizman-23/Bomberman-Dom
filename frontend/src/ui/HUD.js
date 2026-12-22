import { h, render, patch } from '../../framework/src/index.js';
import { renderLives } from './components/Lives.js';
import { renderPlayerCounter } from './components/PlayerCounter.js';
import { renderCountdown } from './components/Countdown.js';
import { renderPowerUpIcon, renderTeamShieldIcon } from './components/Icons.js';
import {
  BIRD_SPRITES,
  PIG_SPRITE,
  ABILITY_POWERUPS,
  POWERUP_META,
  TEAM_META,
  AI_DIFFICULTY_LABELS,
} from '../shared/constants.js';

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
      mode: 'ffa',
      aiDifficulty: 'medium',
    };
  }

  update(data = {}) {
    this.data = { ...this.data, ...data };
    this.render();
  }

  renderPowerUpStrip(localPlayer) {
    if (!localPlayer) return null;

    const counters = [
      { type: 'bomb', value: localPlayer.bombs },
      { type: 'flame', value: localPlayer.flameRange },
      { type: 'speed', value: localPlayer.speed },
    ];

    const activeAbilities = ABILITY_POWERUPS.filter((key) => Boolean(localPlayer[key]));

    return h('div', { class: 'hud-powerups', 'aria-label': 'Active stats and abilities' }, [
      ...counters.map((c) =>
        h('span', { key: `stat-${c.type}`, class: 'hud-stat', title: POWERUP_META[c.type]?.label || c.type }, [
          renderPowerUpIcon(c.type, 15),
          h('span', { class: 'hud-stat-val tabular-nums' }, [String(c.value)]),
        ]),
      ),
      ...activeAbilities.map((ab) => {
        const isTimed = ab === 'bombPass' || ab === 'blockPass';
        const ms = isTimed ? Number(localPlayer[`${ab}Ms`] || 0) : null;
        const secs = isTimed ? Math.ceil(ms / 1000) : null;
        const expiring = isTimed && ms <= 0;
        const low = isTimed && ms > 0 && secs <= 3;
        const suffix = isTimed ? (expiring ? ' EXIT' : ` ${secs}s`) : '';

        return h(
          'span',
          {
            key: `ab-${ab}`,
            class: `hud-ability ab-${ab} ${expiring || low ? 'is-expiring' : ''}`.trim(),
            title: isTimed
              ? expiring
                ? `${POWERUP_META[ab]?.label || ab} (leave tile to end)`
                : `${POWERUP_META[ab]?.label || ab} (${secs}s left)`
              : POWERUP_META[ab]?.label || ab,
          },
          [
            renderPowerUpIcon(ab, 15),
            h('span', { class: 'hud-ability-label tabular-nums' }, [
              `${POWERUP_META[ab]?.short || ab}${suffix}`,
            ]),
          ],
        );
      }),
    ]);
  }

  render() {
    const { players, localPlayerId, maxPlayers, countdown, mode, aiDifficulty } = this.data;
    const localPlayer = players.find((p) => p.id === localPlayerId);
    const livingCount = players.filter((p) => p.alive && !p.ghost && !p.eliminated).length;

    const meta = [];
    if (mode === 'coop') {
      const diffKey = aiDifficulty || 'medium';
      meta.push(
        h(
          'span',
          {
            class: `hud-difficulty diff-${diffKey}`,
            title: `AI Difficulty: ${AI_DIFFICULTY_LABELS[diffKey] || 'Medium'}`,
          },
          [AI_DIFFICULTY_LABELS[diffKey] || 'Medium'],
        ),
      );
    }
    meta.push(renderPlayerCounter(livingCount, maxPlayers || players.length));
    if (countdown != null) meta.push(renderCountdown(countdown));

    const next = h('div', { class: 'hud-inner' }, [
      h('div', { class: 'hud-row' }, [
        h(
          'div',
          { class: 'hud-players' },
          players.map((player, index) => {
            const sprite = player.isAI
              ? PIG_SPRITE
              : BIRD_SPRITES[(player.spriteIndex ?? index) % BIRD_SPRITES.length];
            const team = player.team ? TEAM_META[player.team] : null;
            return h(
              'div',
              {
                class: [
                  'hud-player',
                  player.id === localPlayerId ? 'local' : '',
                  player.ghost ? 'is-ghost' : '',
                  player.eliminated ? 'is-out' : '',
                  player.team ? `team-${player.team}` : '',
                ]
                  .filter(Boolean)
                  .join(' '),
                key: String(player.id),
              },
              [
                h('img', {
                  class: 'hud-avatar',
                  src: sprite.src,
                  alt: '',
                  draggable: 'false',
                  referrerpolicy: 'no-referrer',
                }),
                team ? renderTeamShieldIcon(player.team, 12) : null,
                h('span', { class: 'hud-name' }, [player.nickname || 'Player']),
                renderLives(player.lives, {
                  ghost: player.ghost,
                  eliminated: player.eliminated,
                }),
              ],
            );
          }),
        ),
        h('div', { class: 'hud-meta' }, meta),
      ]),
      this.renderPowerUpStrip(localPlayer),
    ]);

    this.node = this.old ? patch(this.old, next, this.node) : render(next, this.container);
    this.old = next;
  }
}
