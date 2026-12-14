import { h, render, patch } from '../../framework/src/index.js';

// the box that shows when the match is over
export default class GameOverScreen {
  constructor(container, { onLeave } = {}) {
    this.container = container;
    this.onLeave = onLeave;
    this.old = null;
    this.node = null;
    this.winner = null;
    this.isWinner = false;
  }

  // remember the winner, draw the box and show it
  show(winner = null, isWinner = false) {
    this.winner = winner;
    this.isWinner = Boolean(isWinner && winner);
    this.render();
    this.container.classList.remove('hidden');

    requestAnimationFrame(() => {
      this.node?.querySelector('button')?.focus();
    });
  }

  // hide the box again
  hide() {
    this.container.classList.add('hidden');
  }

  // draw the box, naming the winner or just saying the match finished
  render() {
    const hasWinner = Boolean(this.winner);
    const badge = this.isWinner ? '🏆' : hasWinner ? '💥' : '💣';
    const kicker = this.isWinner ? 'Winner' : 'Match complete';
    const title = this.isWinner ? 'Victory!' : 'Game Over';
    // The winner line is built as a flat child list: the tiny VDOM renderer
    // does not understand nested arrays.
    const lineChildren = this.isWinner
      ? ['You are the last bomber standing.']
      : hasWinner
        ? [h('strong', {}, [this.winner]), ' takes the crown.']
        : ['No one survived the blast.'];

    const next = h('div', {
      class: `game-over-box${this.isWinner ? ' win' : ''}`,
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'game-over-title',
    }, [
      h('div', { class: 'game-over-badge', 'aria-hidden': 'true' }, [badge]),
      h('p', { class: 'game-over-kicker' }, [kicker]),
      h('h2', { class: 'game-over-title', id: 'game-over-title' }, [title]),
      h('p', { class: 'game-over-winner' }, lineChildren),
      h(
        'button',
        { class: 'btn btn-primary', type: 'button', onClick: () => this.onLeave?.() },
        ['Back to lobby']
      ),
    ]);
    // patch when we already drew once, otherwise render fresh
    this.node = this.old ? patch(this.old, next, this.node) : render(next, this.container);
    this.old = next;
  }
}
