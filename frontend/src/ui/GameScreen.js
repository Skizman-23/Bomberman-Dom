import { h, render, patch } from '../../framework/src/index.js';
import { sfx } from '../shared/audio.js';
import { renderMuteIcon, renderHelpIcon, renderFullscreenIcon } from './components/Icons.js';
import { isFullscreen, onFullscreenChange, toggleGameFullscreen } from '../shared/fullscreen.js';

export default class GameScreen {
  constructor(root = document.getElementById('app'), { onLeave } = {}) {
    this.onLeave = onLeave || null;
    this.onToggleChat = null;
    this.onToggleHelp = null;

    this.node = render(
      h('section', { id: 'game-screen', class: 'game-screen hidden' }, [
        h('div', { id: 'player-status', class: 'player-status hidden', role: 'status' }),
        h('div', { class: 'game-top' }, [
          h('div', { id: 'hud', class: 'hud' }),
          h('div', { class: 'game-top-actions' }, [
            h(
              'button',
              {
                id: 'fullscreen-btn',
                class: 'btn btn-secondary btn-small btn-icon',
                type: 'button',
                'aria-label': isFullscreen() ? 'Exit fullscreen' : 'Enter fullscreen',
                title: 'Toggle fullscreen',
                onClick: () => toggleGameFullscreen(),
              },
              [renderFullscreenIcon(isFullscreen(), 18)],
            ),
            h(
              'button',
              {
                id: 'mute-btn',
                class: 'btn btn-secondary btn-small btn-icon',
                type: 'button',
                'aria-label': sfx.isMuted() ? 'Unmute sound' : 'Mute sound',
                title: 'Toggle sound',
                onClick: (e) => {
                  const muted = sfx.toggleMute();
                  e.currentTarget.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
                  e.currentTarget.classList.toggle('is-muted', muted);
                  this._refreshMuteIcon(muted);
                },
              },
              [renderMuteIcon(sfx.isMuted(), 18)],
            ),
            h(
              'button',
              {
                id: 'game-help-btn',
                class: 'btn btn-secondary btn-small btn-icon',
                type: 'button',
                'aria-label': 'How to Play',
                title: 'How to Play',
                onClick: () => this.onToggleHelp?.(),
              },
              [renderHelpIcon(18)],
            ),
            h(
              'button',
              {
                id: 'chat-toggle-btn',
                class: 'btn btn-secondary btn-small',
                type: 'button',
                onClick: () => this.onToggleChat?.(),
              },
              ['Chat'],
            ),
            h(
              'button',
              {
                id: 'leave-game-btn',
                class: 'btn btn-danger btn-small',
                type: 'button',
                onClick: () => this.onLeave?.(),
              },
              ['Leave'],
            ),
          ]),
        ]),
        h('div', { id: 'board', class: 'board' }),
        h('div', { id: 'mobile-controls', class: 'mobile-controls-mount' }),
        h('div', { id: 'chat', class: 'chat' }),
        h('div', { id: 'game-over', class: 'game-over hidden' }),
      ]),
      root,
    );

    this.board = this.node.querySelector('#board');
    this.hud = this.node.querySelector('#hud');
    this.mobileControls = this.node.querySelector('#mobile-controls');
    this.chat = this.node.querySelector('#chat');
    this.gameOver = this.node.querySelector('#game-over');
    this.status = this.node.querySelector('#player-status');
    this.muteBtn = this.node.querySelector('#mute-btn');
    this.fullscreenBtn = this.node.querySelector('#fullscreen-btn');
    if (sfx.isMuted()) this.muteBtn?.classList.add('is-muted');

    this.unsubFullscreen = onFullscreenChange(() => this._refreshFullscreenIcon());
  }

  _refreshMuteIcon(muted) {
    if (!this.muteBtn) return;
    this.muteBtn.innerHTML = '';
    render(renderMuteIcon(muted, 18), this.muteBtn);
  }

  _refreshFullscreenIcon() {
    if (!this.fullscreenBtn) return;
    const active = isFullscreen();
    this.fullscreenBtn.setAttribute('aria-label', active ? 'Exit fullscreen' : 'Enter fullscreen');
    this.fullscreenBtn.classList.toggle('is-fullscreen', active);
    this.fullscreenBtn.innerHTML = '';
    render(renderFullscreenIcon(active, 18), this.fullscreenBtn);
  }

  setMapTheme(theme) {
    if (!this.node) return;
    const remove = [];
    for (const cls of this.node.classList) {
      if (cls.startsWith('theme-')) remove.push(cls);
    }
    remove.forEach((cls) => this.node.classList.remove(cls));
    if (theme) this.node.classList.add(String(theme).startsWith('theme-') ? theme : `theme-${theme}`);
  }

  show() {
    this.node.classList.remove('hidden');
  }

  hide() {
    this.node.classList.add('hidden');
  }

  showMessage(text, tone = 'warn') {
    this.status.textContent = text;
    this.status.className = `player-status tone-${tone}`;
  }

  hideMessage() {
    this.status.textContent = '';
    this.status.className = 'player-status hidden';
  }
}
