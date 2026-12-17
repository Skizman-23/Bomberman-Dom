import { h, render, patch } from '../../../framework/src/index.js';
import { renderDpadArrow, renderBombIcon, renderPowerUpIcon } from './Icons.js';

// Touch-friendly D-pad + Bomb + Detonate controls wired directly into Input
export default class MobileControls {
  constructor(container, input) {
    this.container = container;
    this.input = input;
    this.old = null;
    this.node = null;
    this.hasDetonator = false;
    this.alive = true;
    this.forceVisible = false;
    this.render();
  }

  setState({ hasDetonator = false, alive = true, forceVisible } = {}) {
    let changed = false;
    if (this.hasDetonator !== hasDetonator) {
      this.hasDetonator = hasDetonator;
      changed = true;
    }
    if (this.alive !== alive) {
      this.alive = alive;
      changed = true;
    }
    if (forceVisible !== undefined && this.forceVisible !== forceVisible) {
      this.forceVisible = forceVisible;
      changed = true;
    }
    if (changed) this.render();
  }

  _dirBtn(dir, label) {
    const start = (e) => {
      e.preventDefault();
      e.currentTarget.classList.add('pressed');
      this.input?.setTouchDirection(dir, true);
    };
    const end = (e) => {
      e.preventDefault();
      e.currentTarget.classList.remove('pressed');
      this.input?.setTouchDirection(dir, false);
    };

    return h(
      'button',
      {
        type: 'button',
        class: `dpad-btn dpad-${dir}`,
        'aria-label': `Move ${label}`,
        onPointerdown: start,
        onPointerup: end,
        onPointercancel: end,
        onPointerleave: end,
        onContextmenu: (e) => e.preventDefault(),
      },
      [renderDpadArrow(dir, 20)],
    );
  }

  view() {
    const detEnabled = this.alive && this.hasDetonator;
    return h(
      'div',
      {
        class: `mobile-controls ${this.forceVisible ? 'force-show' : ''}`.trim(),
        'aria-label': 'Touch controls',
      },
      [
        h('div', { class: 'dpad' }, [
          h('div', { class: 'dpad-spacer' }),
          this._dirBtn('up', 'up'),
          h('div', { class: 'dpad-spacer' }),
          this._dirBtn('left', 'left'),
          h('div', { class: 'dpad-center' }),
          this._dirBtn('right', 'right'),
          h('div', { class: 'dpad-spacer' }),
          this._dirBtn('down', 'down'),
          h('div', { class: 'dpad-spacer' }),
        ]),
        h('div', { class: 'touch-actions' }, [
          h(
            'button',
            {
              type: 'button',
              class: `touch-action-btn touch-detonate ${detEnabled ? 'ready' : ''}`.trim(),
              disabled: !detEnabled,
              'aria-label': 'Detonate bomb',
              onPointerdown: (e) => {
                e.preventDefault();
                if (detEnabled) this.input?.triggerDetonate();
              },
              onContextmenu: (e) => e.preventDefault(),
            },
            [renderPowerUpIcon('detonator', 22), h('span', {}, ['Detonate'])],
          ),
          h(
            'button',
            {
              type: 'button',
              class: 'touch-action-btn touch-bomb',
              disabled: !this.alive,
              'aria-label': 'Place bomb',
              onPointerdown: (e) => {
                e.preventDefault();
                if (this.alive) this.input?.triggerBomb();
              },
              onContextmenu: (e) => e.preventDefault(),
            },
            [renderBombIcon(26), h('span', {}, ['Bomb'])],
          ),
        ]),
      ],
    );
  }

  render() {
    const next = this.view();
    this.node = this.old ? patch(this.old, next, this.node) : render(next, this.container);
    this.old = next;
  }
}
