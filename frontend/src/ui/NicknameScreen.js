import { h, render, patch, State } from '../../framework/src/index.js';
import { renderMascots, renderTitle } from './components/Branding.js';

export default class NicknameScreen {
  constructor({ onSubmit, onHowToPlay } = {}) {
    this.onSubmit = onSubmit;
    this.onHowToPlay = onHowToPlay || null;
    this.root = document.getElementById('app');

    this.state = new State({
      visible: true,
      status: 'Connecting...',
      error: '',
      enabled: false,
      value: '',
    });

    this.oldVNode = null;
    this.domNode = null;

    this.state.onChange(() => this.update());
    this.update();
  }

  view() {
    const { visible, status, error, enabled, value } = this.state.get();

    return h(
      'section',
      { id: 'nickname-screen', class: visible ? 'lobby' : 'lobby hidden' },
      [
        h('div', { class: 'lobby-box' }, [
          h('div', { class: 'lobby-brand' }, [
            renderMascots(),
            renderTitle(),
            h('div', { id: 'lobby-status', class: 'lobby-status' }, [status]),
            h('div', { id: 'lobby-error', class: 'lobby-error', role: 'alert' }, [error]),
          ]),
          h('div', { class: 'lobby-content' }, [
            h(
              'form',
              {
                id: 'nickname-form',
                class: 'lobby-form',
                autocomplete: 'off',
                onSubmit: (event) => this.handleSubmit(event),
              },
              [
                h('input', {
                  id: 'nickname-input',
                  type: 'text',
                  maxlength: 20,
                  placeholder: 'Enter nickname',
                  'aria-label': 'Nickname',
                  autocomplete: 'off',
                  disabled: !enabled,
                  value,
                }),
                h(
                  'button',
                  {
                    id: 'join-btn',
                    type: 'submit',
                    class: 'btn btn-primary',
                    disabled: !enabled,
                  },
                  ['Continue'],
                ),
              ],
            ),
            h(
              'button',
              {
                id: 'nickname-help-btn',
                class: 'btn btn-secondary btn-block',
                type: 'button',
                onClick: () => this.onHowToPlay?.(),
              },
              ['How to Play'],
            ),
            h('p', { class: 'controls-hint' }, ['Arrows / WASD Move · Space Bomb · E Detonate']),
          ]),
        ]),
      ],
    );
  }

  handleSubmit(event) {
    event.preventDefault();
    if (!this.state.get().enabled) return;
    const input = event.currentTarget.querySelector('#nickname-input');
    this.onSubmit?.(input.value.trim());
  }

  update() {
    const next = this.view();
    this.domNode =
      this.oldVNode === null
        ? render(next, this.root)
        : patch(this.oldVNode, next, this.domNode);
    this.oldVNode = next;
  }

  setStatus(text) { this.set({ status: text }); }
  setError(text) { this.set({ error: text }); }
  clearError() { this.setError(''); }
  setEnabled(enabled) { this.set({ enabled }); }
  show() { this.set({ visible: true }); }
  hide() { this.set({ visible: false }); }

  focus() {
    const input = document.getElementById('nickname-input');
    input?.focus();
    input?.select();
  }

  set(patchState) {
    this.state.set({ ...this.state.get(), ...patchState });
  }
}
