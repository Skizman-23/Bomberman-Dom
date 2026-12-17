import { h, render, patch } from '../../framework/src/index.js';
import { gameOverIconSvg } from '../engine/Sprites.js';

export default class GameOverScreen {
  constructor(container, { onLeave, onPlayAgain } = {}) {
    this.container = container;
    this.onLeave = onLeave;
    this.onPlayAgain = onPlayAgain || null;
    this.old = null;
    this.node = null;
    this.winner = null;
    this.isWinner = false;
    this.allowReplay = false;
  }

  show(winner = null, isWinner = false, { allowReplay = false } = {}) {
    this.winner = winner;
    this.isWinner = Boolean(isWinner && winner);
    this.allowReplay = allowReplay;
    this.render();
    this.container.classList.remove('hidden');

    requestAnimationFrame(() => {
      this.node?.querySelector('button')?.focus();
    });
  }

  hide() {
    this.container.classList.add('hidden');
  }

  render() {
    const hasWinner = Boolean(this.winner);
    const badgeSvg = gameOverIconSvg(this.isWinner ? 'win' : 'lose');
    const kicker = this.isWinner ? 'Winner' : 'Match complete';
    const title = this.isWinner ? 'Victory!' : 'Game Over';
    const lineChildren = this.isWinner
      ? ['You are the last bomber standing.']
      : hasWinner
        ? [h('strong', {}, [this.winner]), ' takes the crown.']
        : ['No one survived the blast.'];

    const actions = [];
    if (this.allowReplay && this.onPlayAgain) {
      actions.push(
        h(
          'button',
          { class: 'btn btn-primary', type: 'button', onClick: () => this.onPlayAgain?.() },
          ['Play Again'],
        ),
      );
    }
    actions.push(
      h(
        'button',
        {
          class: `btn ${this.allowReplay ? 'btn-secondary' : 'btn-primary'}`,
          type: 'button',
          onClick: () => this.onLeave?.(),
        },
        ['Back to lobby'],
      ),
    );

    const next = h('div', {
      class: `game-over-box${this.isWinner ? ' win' : ''}`,
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'game-over-title',
    }, [
      h('div', { class: 'game-over-badge', 'aria-hidden': 'true' }, [badgeSvg]),
      h('p', { class: 'game-over-kicker' }, [kicker]),
      h('h2', { class: 'game-over-title', id: 'game-over-title' }, [title]),
      h('p', { class: 'game-over-winner' }, lineChildren),
      h('div', { class: 'game-over-actions' }, actions),
    ]);
    this.node = this.old ? patch(this.old, next, this.node) : render(next, this.container);
    this.old = next;
  }
}
