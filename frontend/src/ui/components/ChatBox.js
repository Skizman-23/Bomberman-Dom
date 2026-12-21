import { h, render, patch, State } from '../../../framework/src/index.js';

export default class ChatBox {
  constructor(container, { onSend, onToggle, title = 'Game Chat' } = {}) {
    this.container = container;
    this.onSend = onSend;
    this.onToggle = onToggle;
    this.title = title;
    this.old = null;
    this.node = null;

    this.state = new State({ messages: [], isOpen: false, error: null });
    this.state.onChange(() => this.render());
    this.render();
  }

  toggle() {
    const isOpen = !this.state.get().isOpen;
    this.state.set({ ...this.state.get(), isOpen });
    this.onToggle?.(isOpen);
  }

  close() {
    if (this.state.get().isOpen) this.toggle();
  }

  add(entry) {
    const messages = [...this.state.get().messages, entry].slice(-30);
    this.state.set({ ...this.state.get(), messages, error: null });
  }

  setError(text) {
    this.state.set({ ...this.state.get(), error: text });
  }

  submit(event) {
    event.preventDefault();
    const input = event.currentTarget.querySelector('.chat-input');
    const text = input.value.trim();
    if (text) {
      this.onSend?.(text);
      input.value = '';
    }
  }

  view() {
    const { messages, isOpen, error } = this.state.get();

    return h('div', { class: `chat-modal-wrapper ${isOpen ? 'active' : 'hidden'}` }, [
      h('div', { class: 'chat-window', role: 'dialog', 'aria-label': this.title }, [
        h('div', { class: 'chat-header' }, [
          h('span', {}, [this.title]),
          h(
            'button',
            {
              class: 'close-btn',
              type: 'button',
              'aria-label': 'Close chat',
              onClick: () => this.toggle(),
            },
            ['X'],
          ),
        ]),
        h(
          'ul',
          { class: 'chat-messages' },
          messages.map((m, i) =>
            h('li', { key: `msg-${i}`, class: `chat-msg ${m.own ? 'own' : ''}` }, [
              h('span', { class: 'chat-author' }, [`${m.nickname}: `]),
              m.message,
            ]),
          ),
        ),
        h('p', { class: 'chat-error' }, [error || '']),
        h('form', { class: 'chat-form', onSubmit: (e) => this.submit(e) }, [
          h('input', {
            class: 'chat-input',
            type: 'text',
            placeholder: 'Type a message...',
            'aria-label': 'Chat message',
            onKeydown: (e) => e.stopPropagation(),
          }),
          h('button', { type: 'submit', class: 'btn btn-primary btn-small' }, ['Send']),
        ]),
      ]),
    ]);
  }

  render() {
    const next = this.view();
    this.node = this.old ? patch(this.old, next, this.node) : render(next, this.container);
    this.old = next;
  }
}
