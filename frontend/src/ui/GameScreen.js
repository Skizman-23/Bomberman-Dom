import { h, render } from '../../framework/src/index.js';

export default class GameScreen {
  constructor(root = document.getElementById('app'), { onLeave } = {}) {
    this.onLeave = onLeave || null;
    this.node = render(
      h('section', { id: 'game-screen', class: 'game-screen hidden' }, [
        // top message, e.g. "You Lose" once our own hearts run out
        h('div', {
          id: 'player-status',
          class: 'player-status hidden',
          role: 'status',
          'aria-live': 'polite',
        }),
        h('div', { class: 'game-top' }, [
          h('div', { id: 'hud', class: 'hud' }),
          h('div', { class: 'game-top-actions' }, [
            h('button', {
              id: 'chat-toggle-btn',
              class: 'btn btn-secondary btn-small',
              type: 'button',
              onClick: () => this.onToggleChat?.(),
            }, [
              h('span', { 'aria-hidden': 'true' }, ['💬']),
              h('span', {}, ['Chat']),
            ]),
            h('button', {
              id: 'leave-game-btn',
              class: 'btn btn-ghost btn-small',
              type: 'button',
              onClick: () => this.onLeave?.(),
            }, [
              h('span', { 'aria-hidden': 'true' }, ['🚪']),
              h('span', {}, ['Leave']),
            ]),
          ]),
        ]),
        h('div', { id: 'board', class: 'board' }),
        h('div', { class: 'game-hints', 'aria-hidden': 'true' }, [
          h('span', { class: 'hint' }, [
            h('kbd', {}, ['↑ ↓ ← →']),
            h('span', {}, ['Move']),
          ]),
          h('span', { class: 'hint' }, [
            h('kbd', {}, ['Space']),
            h('span', {}, ['Bomb']),
          ]),
          h('span', { class: 'hint' }, [
            h('span', {}, ['💬']),
            h('span', {}, ['Chat pauses input']),
          ]),
        ]),
        h('div', {
          class: 'touch-controls',
          role: 'group',
          'aria-label': 'Touch controls',
        }, [
          h('div', { class: 'dpad' }, [
            h('button', {
              class: 'touch-btn dpad-up',
              type: 'button',
              'data-key': 'ArrowUp',
              'aria-label': 'Move up',
            }, ['▲']),
            h('button', {
              class: 'touch-btn dpad-left',
              type: 'button',
              'data-key': 'ArrowLeft',
              'aria-label': 'Move left',
            }, ['◀']),
            h('span', { class: 'dpad-center', 'aria-hidden': 'true' }),
            h('button', {
              class: 'touch-btn dpad-right',
              type: 'button',
              'data-key': 'ArrowRight',
              'aria-label': 'Move right',
            }, ['▶']),
            h('button', {
              class: 'touch-btn dpad-down',
              type: 'button',
              'data-key': 'ArrowDown',
              'aria-label': 'Move down',
            }, ['▼']),
          ]),
          h('button', {
            class: 'touch-btn bomb-btn',
            type: 'button',
            'data-key': ' ',
            'aria-label': 'Drop bomb',
          }, [
            h('span', { class: 'bomb-btn-icon', 'aria-hidden': 'true' }, ['💣']),
            h('span', { class: 'bomb-btn-label' }, ['Bomb']),
          ]),
        ]),
        h('div', { id: 'chat', class: 'chat' }),
        h('div', { id: 'game-over', class: 'game-over hidden' }),
      ]),
      root
    );

    this.board = this.node.querySelector('#board');
    this.hud = this.node.querySelector('#hud');
    this.chat = this.node.querySelector('#chat');
    this.gameOver = this.node.querySelector('#game-over');
    this.status = this.node.querySelector('#player-status');
    this.touchControls = this.node.querySelector('.touch-controls');

    // On-screen D-pad: press/release is translated into the same key events
    // the keyboard input already understands, so no engine changes are needed.
    this._touchPointers = new Map();
    this._onTouchDown = (event) => {
      const btn = event.target.closest?.('.touch-btn[data-key]');
      if (!btn || !this.touchControls.contains(btn)) return;

      event.preventDefault();
      btn.setPointerCapture?.(event.pointerId);
      this._touchPointers.set(event.pointerId, {
        btn,
        key: btn.dataset.key,
      });
      btn.classList.add('is-pressed');
      this.sendKey(btn.dataset.key, 'keydown');
    };
    this._onTouchUp = (event) => this.releaseTouchPointer(event.pointerId);
    this.touchControls.addEventListener('pointerdown', this._onTouchDown);
    this.touchControls.addEventListener('pointerup', this._onTouchUp);
    this.touchControls.addEventListener('pointercancel', this._onTouchUp);
    this.touchControls.addEventListener('contextmenu', (event) =>
      event.preventDefault(),
    );

    this._fitFrame = 0;
    this._onResize = () => this.scheduleFit();
    window.addEventListener('resize', this._onResize);

    // The board is created when a match starts; refit whenever it appears or
    // the HUD/hints change height, and after the display fonts have loaded.
    this._boardObserver = new MutationObserver(() => this.scheduleFit());
    this._boardObserver.observe(this.board, { childList: true });

    this._resizeObserver = new ResizeObserver(() => this.scheduleFit());
    this._resizeObserver.observe(this.node.querySelector('.game-top'));
    this._resizeObserver.observe(this.node.querySelector('.game-hints'));

    document.fonts?.ready.then(() => this.scheduleFit()).catch(() => {});
  }

  show() {
    this.node.classList.remove('hidden');
    document.body.classList.add('in-game');
    this.scheduleFit();
  }

  hide() {
    this.node.classList.add('hidden');
    document.body.classList.remove('in-game');
    this.releaseTouchKeys();
  }

  sendKey(key, type) {
    document.dispatchEvent(
      new KeyboardEvent(type, { key, bubbles: true, cancelable: true }),
    );
  }

  releaseTouchPointer(pointerId) {
    const entry = this._touchPointers.get(pointerId);
    if (!entry) return;

    this._touchPointers.delete(pointerId);
    entry.btn.classList.remove('is-pressed');
    this.sendKey(entry.key, 'keyup');
  }

  // Used when chat opens or the match ends: never leave a key stuck down.
  releaseTouchKeys() {
    for (const pointerId of [...this._touchPointers.keys()]) {
      this.releaseTouchPointer(pointerId);
    }
  }

  // show a short message at the very top of the game screen
  showMessage(text) {
    this.status.textContent = text;
    this.status.classList.remove('hidden');
    this.scheduleFit();
  }

  // hide the top message again
  hideMessage() {
    this.status.textContent = '';
    this.status.classList.add('hidden');
    this.scheduleFit();
  }

  scheduleFit() {
    if (this._fitFrame) return;

    this._fitFrame = requestAnimationFrame(() => {
      this._fitFrame = 0;
      this.fitBoard();
    });
  }

  // Scale the fixed 750x650 board so it always fits the window, without
  // touching any of the in-game pixel coordinates.
  fitBoard() {
    const board = this.node.querySelector('#game-board');
    if (!board || this.node.classList.contains('hidden')) return;

    const top = this.node.querySelector('.game-top');
    const hints = this.node.querySelector('.game-hints');
    const touch = this.node.querySelector('.touch-controls');
    const footer = document.querySelector('.app-footer');
    const app = document.getElementById('app');
    const appPad = app
      ? parseFloat(getComputedStyle(app).paddingTop) + parseFloat(getComputedStyle(app).paddingBottom)
      : 0;
    const rowGap = parseFloat(getComputedStyle(this.node).rowGap) || 12;
    const statusVisible = Boolean(
      this.status && !this.status.classList.contains('hidden'),
    );
    const hintsVisible = Boolean(hints && hints.offsetHeight > 0);
    // Absolutely positioned controls (short landscape) take no vertical room.
    const touchInFlow = Boolean(
      touch && getComputedStyle(touch).position !== 'absolute',
    );
    const touchHeight = touchInFlow ? touch.offsetHeight : 0;

    const availableWidth = this.node.clientWidth - 12;
    const visibleRows =
      2 + // game-top + board
      (statusVisible ? 1 : 0) +
      (hintsVisible ? 1 : 0) +
      (touchInFlow ? 1 : 0);
    const chrome =
      (statusVisible ? this.status.offsetHeight : 0) +
      (top?.offsetHeight || 0) +
      (hints?.offsetHeight || 0) +
      touchHeight +
      (footer?.offsetHeight || 0) +
      appPad +
      rowGap * (visibleRows - 1) +
      36; // board margins
    const availableHeight = window.innerHeight - chrome;

    const scale = Math.min(
      1,
      availableWidth / 750,
      availableHeight / 650,
    );

    board.style.setProperty('--board-scale', Math.max(0.2, scale).toFixed(3));
  }
}
