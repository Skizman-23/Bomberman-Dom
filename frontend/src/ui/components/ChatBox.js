import { h, render, patch, State } from '../../../framework/src/index.js';

export default class ChatBox {
  constructor(container, { onSend, onToggle, title = 'Game Chat' } = {}) {
    this.container = container;
    this.onSend = onSend;
    this.onToggle = onToggle;
    this.title = title;
    this.old = null;
    this.node = null;
    this.wasOpen = false;

    this.state = new State({ messages: [], isOpen: false, error: null });
    this.state.onChange(() => this.render());
    this.render();

    // Escape closes the panel from anywhere inside it, not only the input.
    this._onKeyDown = (event) => {
      if (event.key === 'Escape' && this.state.get().isOpen) {
        event.preventDefault();
        this.close();
      }
    };
    document.addEventListener('keydown', this._onKeyDown);
  }

  // 
  toggle(returnFocusTo = null) {
    const isOpen = !this.state.get().isOpen; // reverse value

    // Remember where focus should go when the panel closes again. Capture it
    // on open: on close the active element is the chat input inside the panel.
    // The clicked button never reliably holds focus on every platform, so
    // callers pass it explicitly.
    if (isOpen) {
      this._returnFocus =
        returnFocusTo || (document.activeElement !== document.body ? document.activeElement : null);
    }

    this.state.set({ ...this.state.get(), isOpen }); // update state
    this.onToggle?.(isOpen); // stop mouvement?
  }
  // if chat is oprn , close it
  close() {
    if (this.state.get().isOpen) this.toggle();
  }

  add(entry) {
    const messages = [...this.state.get().messages, entry].slice(-30);// add new message & show last 30 message
    this.state.set({ ...this.state.get(), messages, error: null });
  }

  setError(text) {
    this.state.set({ ...this.state.get(), error: text });
  }

  submit(event) {
    event.preventDefault();
    const input = event.currentTarget.querySelector('.chat-input');
    const text = input.value.trim(); // if text is plein
    if (text) {
      this.onSend?.(text); // send message to server
      input.value = '';
    }
  }

  view() {
    const { messages, isOpen, error } = this.state.get();

    return h('div', {
      class: `chat-modal-wrapper ${isOpen ? 'active' : 'hidden'}`,
      onClick: (event) => {
        // clicking the dimmed area closes the panel
        if (event.target === event.currentTarget) this.close();
      },
    }, [
      h('div', {
        class: 'chat-window',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': this.title,
      }, [
        h('div', { class: 'chat-header' }, [
          h('span', {}, [this.title]),
          h('button', {
            class: 'close-btn',
            type: 'button',
            'aria-label': 'Close chat',
            onClick: () => this.close(),
          }, ['✕'])
        ]),
        messages.length
          ? h('ul', {
            class: 'chat-messages',
            role: 'log',
            'aria-live': 'polite',
            'aria-label': 'Chat messages',
          }, messages.map(m =>
            h('li', { class: `chat-msg ${m.own ? 'own' : ''}` }, [
              h('span', { class: 'chat-author' }, [
                m.own ? 'You' : (m.nickname || 'Bomber'),
              ]),
              h('span', { class: 'chat-text' }, [m.message]),
            ])
          ))
          : h('div', { class: 'chat-empty' }, [
            'No messages yet.',
            h('br'),
            'Say hi to your fellow bombers.',
          ]),
        h('p', { class: 'chat-error' }, [error || '']),
        h('form', { class: 'chat-form', onSubmit: (e) => this.submit(e) }, [
          // Keep game keys (space, arrows) away from the game input handler.
          h('input', {
            class: 'chat-input',
            type: 'text',
            maxlength: 200,
            placeholder: 'Type a message...',
            'aria-label': 'Chat message',
            autocomplete: 'off',
            onKeydown: (e) => {
              e.stopPropagation();
              if (e.key === 'Escape') {
                e.preventDefault();
                this.close();
              }
            },
          }),
          h('button', { type: 'submit' }, ['Send'])
        ])
      ])
    ]);
  }

  render() {
    const { isOpen } = this.state.get();
    const next = this.view();
    this.node = this.old ? patch(this.old, next, this.node) : render(next, this.container);
    this.old = next;

    // Keep the newest message in view, and focus the input on desktop only
    // (auto-focus on phones would pop the keyboard open every time).
    const list = this.node?.querySelector('.chat-messages');
    if (list) list.scrollTop = list.scrollHeight;

    if (isOpen && !this.wasOpen && window.matchMedia?.('(pointer: fine)').matches) {
      this.node?.querySelector('.chat-input')?.focus();
    } else if (!isOpen && this.wasOpen) {
      this._returnFocus?.focus?.();
      this._returnFocus = null;
    }

    this.wasOpen = isOpen;
  }
}
