import { h, render, patch } from '../../../framework/src/index.js';
import { POWERUP_TYPES, POWERUP_META } from '../../shared/constants.js';
import {
  renderPowerUpIcon,
  renderBombIcon,
  renderGhostIcon,
  renderMuteIcon,
  renderDpadArrow,
} from './Icons.js';

const POWERUP_DESCRIPTIONS = {
  bomb: '+1 bomb at a time (max 8).',
  flame: '+1 blast reach per side (max 10).',
  speed: 'Faster movement speed (max 5).',
  bombPush: 'Bump a bomb to slide it.',
  bombPass: 'Walk over bombs for 10s (active until clear).',
  blockPass: 'Walk through wood crates for 10s (active until out).',
  detonator: 'Remote-trigger bombs with E / Shift.',
  oneUp: '+1 heart (max 5 lives).',
};

export default class HowToPlayModal {
  constructor(container = document.getElementById('how-to-play'), { onToggle } = {}) {
    this.container = container;
    this.onToggle = onToggle || null;
    this.isOpen = false;
    this.oldVNode = null;
    this.domNode = null;

    this._onKeyDown = (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        this.close();
      }
    };
    window.addEventListener('keydown', this._onKeyDown);

    this.update();
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.onToggle?.(true);
    this.update();
    this.domNode?.querySelector('#how-to-play-close')?.focus();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.onToggle?.(false);
    this.update();
  }

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    if (this.domNode) {
      this.domNode.remove();
      this.domNode = null;
      this.oldVNode = null;
    }
  }

  view() {
    if (!this.isOpen) {
      return h('div', { class: 'guide-modal-wrapper hidden' });
    }

    return h(
      'div',
      {
        class: 'guide-modal-wrapper active',
        onClick: (e) => {
          if (e.target === e.currentTarget) this.close();
        },
      },
      [
        h(
          'div',
          {
            class: 'guide-window',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': 'How to Play',
          },
          [
            h('div', { class: 'guide-header' }, [
              h('h2', { class: 'guide-title' }, ['How to Play']),
              h(
                'button',
                {
                  id: 'how-to-play-close',
                  class: 'close-btn',
                  type: 'button',
                  'aria-label': 'Close How to Play',
                  onClick: () => this.close(),
                },
                ['X'],
              ),
            ]),

            h('div', { class: 'guide-scroll' }, [
              // Controls & Buttons
              h('section', { class: 'guide-section' }, [
                h('h3', { class: 'guide-section-title' }, ['Controls & Buttons']),
                h('ul', { class: 'guide-list' }, [
                  h('li', { class: 'guide-row' }, [
                    h('span', { class: 'guide-keys' }, [
                      h('kbd', { class: 'keycap' }, ['Arrows']),
                      h('span', { class: 'key-sep' }, ['/']),
                      h('kbd', { class: 'keycap' }, ['WASD']),
                    ]),
                    h('span', { class: 'guide-desc' }, [
                      'Move around the board (or hold the mobile D-pad ',
                      renderDpadArrow('up', 12),
                      renderDpadArrow('down', 12),
                      renderDpadArrow('left', 12),
                      renderDpadArrow('right', 12),
                      ').',
                    ]),
                  ]),
                  h('li', { class: 'guide-row' }, [
                    h('span', { class: 'guide-keys' }, [
                      h('kbd', { class: 'keycap' }, ['Space']),
                    ]),
                    h('span', { class: 'guide-desc' }, [
                      'Place a bomb (or tap the gold ',
                      h('strong', {}, ['Bomb']),
                      ' button on mobile). ',
                      renderBombIcon(16),
                    ]),
                  ]),
                  h('li', { class: 'guide-row' }, [
                    h('span', { class: 'guide-keys' }, [
                      h('kbd', { class: 'keycap' }, ['E']),
                      h('span', { class: 'key-sep' }, ['/']),
                      h('kbd', { class: 'keycap' }, ['Shift']),
                    ]),
                    h('span', { class: 'guide-desc' }, [
                      'Remote-detonate your bomb when holding Detonator (or tap ',
                      h('strong', {}, ['Detonate']),
                      ').',
                    ]),
                  ]),
                  h('li', { class: 'guide-row' }, [
                    h('span', { class: 'guide-keys' }, [
                      h('span', { class: 'guide-btn-chip' }, [renderMuteIcon(false, 13), ' Mute']),
                    ]),
                    h('span', { class: 'guide-desc' }, ['Toggle sound effects on or off.']),
                  ]),
                  h('li', { class: 'guide-row' }, [
                    h('span', { class: 'guide-keys' }, [
                      h('span', { class: 'guide-btn-chip' }, ['Chat']),
                    ]),
                    h('span', { class: 'guide-desc' }, [
                      'Send messages inside a match or use ',
                      h('strong', {}, ['Global Chat']),
                      ' in the lobby.',
                    ]),
                  ]),
                  h('li', { class: 'guide-row' }, [
                    h('span', { class: 'guide-keys' }, [
                      h('span', { class: 'guide-btn-chip danger' }, ['Leave']),
                    ]),
                    h('span', { class: 'guide-desc' }, ['Exit the current room or return to the lobby.']),
                  ]),
                ]),
              ]),

              // Lobby & Match Buttons
              h('section', { class: 'guide-section' }, [
                h('h3', { class: 'guide-section-title' }, ['Game Modes & Lobby']),
                h('ul', { class: 'guide-list' }, [
                  h('li', { class: 'guide-row' }, [
                    h('span', { class: 'guide-badge ffa' }, ['FFA']),
                    h('span', { class: 'guide-desc' }, ['Free-For-All (2–4 Birds). Last Bird alive wins.']),
                  ]),
                  h('li', { class: 'guide-row' }, [
                    h('span', { class: 'guide-badge coop' }, ['Co-Op']),
                    h('span', { class: 'guide-desc' }, [
                      '1–3 Birds vs ',
                      h('strong', {}, ['1–3 AI Pigs']),
                      '. Hosts can start solo anytime with ',
                      h('strong', {}, ['Start Game']),
                      '.',
                    ]),
                  ]),
                  h('li', { class: 'guide-row' }, [
                    h('span', { class: 'guide-badge team' }, ['2v2']),
                    h('span', { class: 'guide-desc' }, [
                      'Red Birds vs Blue Birds. Teammate bombs do not hurt you (your own still do!).',
                    ]),
                  ]),
                  h('li', { class: 'guide-row' }, [
                    h('span', { class: 'guide-btn-chip gold' }, ['Rematch']),
                    h('span', { class: 'guide-desc' }, [
                      'On Game Over, click ',
                      h('strong', {}, ['Play Again']),
                      ' to start a new round immediately.',
                    ]),
                  ]),
                ]),
              ]),

              // Power-Ups
              h('section', { class: 'guide-section' }, [
                h('h3', { class: 'guide-section-title' }, ['Power-Ups (All 8)']),
                h(
                  'div',
                  { class: 'guide-powerups' },
                  POWERUP_TYPES.map((type) =>
                    h('div', { class: `guide-pu pu-${type}`, key: `guide-pu-${type}` }, [
                      h('span', { class: 'guide-pu-icon' }, [renderPowerUpIcon(type, 20)]),
                      h('div', { class: 'guide-pu-text' }, [
                        h('strong', {}, [POWERUP_META[type]?.label || type]),
                        h('span', {}, [POWERUP_DESCRIPTIONS[type] || '']),
                      ]),
                    ]),
                  ),
                ),
              ]),

              // Ghost Rules
              h('section', { class: 'guide-section' }, [
                h('h3', { class: 'guide-section-title' }, ['Ghost Form & Revives']),
                h('div', { class: 'guide-ghost-note' }, [
                  h('span', { class: 'guide-ghost-icon' }, [renderGhostIcon(26)]),
                  h('p', {}, [
                    'When your last heart breaks, you drop one power-up and become a ',
                    h('strong', {}, ['Ghost']),
                    '. Ghosts pass through wooden crates and bombs (never stone walls), cannot bomb or collect items, and ',
                    h('strong', {}, ['revive with 1 heart']),
                    ' by touching a living ally (or any living Bird in FFA). Another blast eliminates you permanently.',
                  ]),
                ]),
              ]),
            ]),

            h('div', { class: 'guide-footer' }, [
              h(
                'button',
                {
                  class: 'btn btn-primary btn-block',
                  type: 'button',
                  onClick: () => this.close(),
                },
                ['Got It!'],
              ),
            ]),
          ],
        ),
      ],
    );
  }

  update() {
    if (!this.container) return;
    const next = this.view();
    this.domNode =
      this.oldVNode === null
        ? render(next, this.container)
        : patch(this.oldVNode, next, this.domNode);
    this.oldVNode = next;
  }
}
