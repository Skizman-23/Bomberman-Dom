import { h, render, patch } from '../../framework/src/index.js';
import { renderTrophyIcon, renderTeamShieldIcon } from './components/Icons.js';
import { TEAM_META } from '../shared/constants.js';

export default class GameOverScreen {
  constructor(container, { onLeave, onRematch } = {}) {
    this.container = container;
    this.onLeave = onLeave;
    this.onRematch = onRematch;
    this.old = null;
    this.node = null;
    this.result = { label: 'Match finished', team: null, isWin: false };
  }

  show(result = {}) {
    if (typeof result === 'string' || result === null) {
      this.result = {
        label: result ? `${result} wins!` : 'Draw!',
        team: null,
        isWin: Boolean(result),
      };
    } else {
      this.result = {
        label: result.label || 'Match finished',
        team: result.team || null,
        isWin: Boolean(result.isWin),
      };
    }
    this.render();
    this.container.classList.remove('hidden');
  }

  hide() {
    this.container.classList.add('hidden');
  }

  render() {
    const teamMeta = this.result.team ? TEAM_META[this.result.team] : null;

    const next = h('div', { class: 'game-over-box', role: 'dialog', 'aria-label': 'Game Over' }, [
      h('div', { class: 'game-over-trophy' }, [renderTrophyIcon(54)]),
      h('h2', { class: 'game-over-title' }, ['Game Over']),
      teamMeta
        ? h('div', { class: 'game-over-team' }, [
            renderTeamShieldIcon(this.result.team, 18),
            h('span', {}, [teamMeta.label]),
          ])
        : null,
      h('p', { class: 'game-over-winner' }, [this.result.label]),
      h('div', { class: 'game-over-actions' }, [
        h(
          'button',
          {
            id: 'rematch-btn',
            class: 'btn btn-primary',
            type: 'button',
            onClick: () => this.onRematch?.(),
          },
          ['Play Again'],
        ),
        h(
          'button',
          {
            id: 'back-lobby-btn',
            class: 'btn btn-secondary',
            type: 'button',
            onClick: () => this.onLeave?.(),
          },
          ['Back to Lobby'],
        ),
      ]),
    ]);

    this.node = this.old ? patch(this.old, next, this.node) : render(next, this.container);
    this.old = next;
  }
}
