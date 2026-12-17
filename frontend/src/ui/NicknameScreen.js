import {
  h,
  render,
  patch,
  State,
} from '../../framework/src/index.js';
import { renderMascots, renderTitle } from './components/Branding.js';

//nickname entry screen: the whole box is a vnode tree, redrawn from a State
//whenever status / error / enabled / value / visible change
export default class NicknameScreen {
  constructor({ onSubmit, onPlayBots } = {}) {
    this.onSubmit = onSubmit;
    this.onPlayBots = onPlayBots;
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
          renderMascots(),
          renderTitle(),
          h(
            'div',
            {
              id: 'lobby-status',
              class: `lobby-status ${statusTone(status)}`,
              'aria-live': 'polite',
            },
            [
              h('span', { class: 'status-dot', 'aria-hidden': 'true' }),
              h('span', {}, [status]),
            ],
          ),
          h('div', { id: 'lobby-error', class: 'lobby-error', role: 'alert' }, [
            error,
          ]),
          h(
            'form',
            {
              id: 'nickname-form',
              class: 'lobby-form',
              autocomplete: 'off',
              onSubmit: (event) => this.handleSubmit(event),
            },
            [
              h('div', { class: 'field' }, [
                h('label', { class: 'field-label', for: 'nickname-input' }, [
                  'Nickname',
                ]),
                h('div', { class: 'field-control' }, [
                  h('span', { class: 'field-icon', 'aria-hidden': 'true' }, ['👤']),
                  h('input', {
                    id: 'nickname-input',
                    type: 'text',
                    maxlength: 20,
                    minlength: 3,
                    spellcheck: 'false',
                    placeholder: 'Pick your bomber name',
                    'aria-label': 'Nickname',
                    autocomplete: 'off',
                    disabled: !enabled,
                    value,
                  }),
                ]),
              ]),
              h(
                'button',
                {
                  id: 'join-btn',
                  type: 'submit',
                  class: 'btn btn-primary',
                  disabled: !enabled,
                },
                [
                  h('span', {}, ['Enter the arena']),
                  h('span', { 'aria-hidden': 'true' }, ['→']),
                ],
              ),
              h(
                'button',
                {
                  id: 'offline-bots-btn',
                  type: 'button',
                  class: 'btn btn-secondary',
                  onClick: () => {
                    const input = document.getElementById('nickname-input');
                    const name = input?.value?.trim() || 'You';
                    this.onPlayBots?.(name);
                  },
                },
                [
                  h('span', { 'aria-hidden': 'true' }, ['🤖']),
                  h('span', {}, ['Play vs Bots (Offline)']),
                ],
              ),
              h('p', { class: 'form-hint' }, [
                '3-20 characters. Press ',
                h('kbd', {}, ['Enter']),
                ' to continue.',
              ]),
            ],
          ),
        ]),
      ],
    );
  }

  //the typed text never enters the state, so a re-render can never overwrite
  //what the player is writing: the input keeps its own value between patches
  handleSubmit(event) {
    event.preventDefault();

    if (!this.state.get().enabled) return;

    const input = event.currentTarget.querySelector('#nickname-input');

    this.onSubmit?.(input.value.trim());
  }

  update() {
    const next = this.view();
    //render for the first time, or patch the old vnode with the new one
    this.domNode =
      this.oldVNode === null
        ? render(next, this.root)
        : patch(this.oldVNode, next, this.domNode);

    this.oldVNode = next;
  }

  setStatus(text) {
    this.set({ status: text });
  }

  setError(text) {
    this.set({ error: text });
  }

  clearError() {
    this.setError('');
  }

  setEnabled(enabled) {
    this.set({ enabled });
  }

  show() {
    this.set({ visible: true });
  }

  hide() {
    this.set({ visible: false });
  }

  focus() {
    const input = document.getElementById('nickname-input');

    input?.focus();
    input?.select();
  }
  //changes the state with a patch, merging the new values with the old ones
  set(patchState) {
    this.state.set({ ...this.state.get(), ...patchState });
  }
}

//a small colour cue for the connection pill
function statusTone(status = '') {
  if (/disconnect|failed|error|could not/i.test(status)) return 'tone-error';
  if (/offline/i.test(status)) return 'tone-offline';
  if (/connecting|joining/i.test(status)) return 'tone-wait';
  return '';
}
