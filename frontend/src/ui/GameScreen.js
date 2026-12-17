import { h, render } from '../../framework/src/index.js';
import { chatIconSvg, leaveIconSvg, bombBtnSvg } from '../engine/Sprites.js';

export default class GameScreen {
  constructor(root = document.getElementById('app'), { onLeave } = {}) {
    this.onLeave = onLeave || null;
    this._shakeTimer = null;

    this.node = render(
      h('section', { id: 'game-screen', class: 'game-screen hidden' }, [
        h('div', {
          id: 'perf-corner',
          class: 'perf-corner',
          'aria-hidden': 'true',
        }, [
          h('span', { class: 'perf-fps' }, ['60 FPS']),
          h('span', { class: 'perf-sep' }, ['·']),
          h('span', { class: 'perf-ms' }, ['16.67 ms']),
        ]),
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
              chatIconSvg(),
              h('span', {}, ['Chat']),
            ]),
            h('button', {
              id: 'leave-game-btn',
              class: 'btn btn-ghost btn-small',
              type: 'button',
              onClick: () => this.onLeave?.(),
            }, [
              leaveIconSvg(),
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
            bombBtnSvg(),
            h('span', { class: 'bomb-btn-label' }, ['Bomb']),
          ]),
        ]),
        h('div', { id: 'chat', class: 'chat' }),
        h('div', { id: 'game-over', class: 'game-over hidden' }),
      ]),
      root,
    );

    this.board = this.node.querySelector('#board');
    this.hud = this.node.querySelector('#hud');
    this.chat = this.node.querySelector('#chat');
    this.gameOver = this.node.querySelector('#game-over');
    this.status = this.node.querySelector('#player-status');
    this.touchControls = this.node.querySelector('.touch-controls');
    this.perfFps = this.node.querySelector('.perf-fps');
    this.perfMs = this.node.querySelector('.perf-ms');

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

    this._boardObserver = new MutationObserver(() => this.scheduleFit());
    this._boardObserver.observe(this.board, { childList: true });

    this._resizeObserver = new ResizeObserver(() => this.scheduleFit());
    this._resizeObserver.observe(this.node.querySelector('.game-top'));
    this._resizeObserver.observe(this.node.querySelector('.game-hints'));

    document.fonts?.ready.then(() => this.scheduleFit()).catch(() => {});
  }

  updatePerformance({ fps = 0, frameTime = 0 } = {}) {
    if (this.perfFps) this.perfFps.textContent = `${fps || 60} FPS`;
    if (this.perfMs) this.perfMs.textContent = `${(frameTime || 16.67).toFixed(2)} ms`;
  }

  shake() {
    if (!this.board) return;
    this.board.classList.remove('is-shaking');
    void this.board.offsetWidth;
    this.board.classList.add('is-shaking');
    clearTimeout(this._shakeTimer);
    this._shakeTimer = setTimeout(() => {
      this.board?.classList.remove('is-shaking');
    }, 220);
  }

  setOffline(isOffline) {
    const chatBtn = this.node.querySelector('#chat-toggle-btn');
    if (chatBtn) chatBtn.classList.toggle('hidden', Boolean(isOffline));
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

  releaseTouchKeys() {
    for (const pointerId of [...this._touchPointers.keys()]) {
      this.releaseTouchPointer(pointerId);
    }
  }

  showMessage(text) {
    this.status.textContent = text;
    this.status.classList.remove('hidden');
    this.scheduleFit();
  }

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
    const touchInFlow = Boolean(
      touch && getComputedStyle(touch).position !== 'absolute',
    );
    const touchHeight = touchInFlow ? touch.offsetHeight : 0;

    const availableWidth = this.node.clientWidth - 12;
    const visibleRows =
      2 +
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
      36;
    const availableHeight = window.innerHeight - chrome;

    const scale = Math.min(
      1,
      availableWidth / 750,
      availableHeight / 650,
    );

    board.style.setProperty('--board-scale', Math.max(0.2, scale).toFixed(3));
  }
}
