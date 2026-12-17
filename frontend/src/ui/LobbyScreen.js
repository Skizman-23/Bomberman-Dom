import { render, patch, State } from '../../framework/src/index.js';
import { renderLobby } from './LobbyView.js';

export default class LobbyScreen {
  constructor({ onHost, onJoin, onLeave, onGlobalChat, onPlayBots } = {}) {
    this.onHost = onHost;
    this.onJoin = onJoin;
    this.onLeave = onLeave;
    this.onGlobalChat = onGlobalChat;
    this.onPlayBots = onPlayBots;

    this.root = document.getElementById('app');

    this.state = new State({
      visible: false,
      view: 'menu',
      nickname: '',
      error: '',
      rooms: [],
      room: null,
      players: [],
      isHost: false,
      selfId: null,
      gameState: null,
      online: true,
    });

    this.handlers = {
      onHost: () => this.onHost?.(),
      onJoin: (roomId) => this.onJoin?.(roomId),
      onLeave: () => this.onLeave?.(),
      onShowJoin: () => this.setView('join'),
      onShowMenu: () => this.setView('menu'),
      onGlobalChat: () => this.onGlobalChat?.(),
      onPlayBots: () => this.onPlayBots?.(),
    };

    this.oldVNode = null;
    this.domNode = null;

    this.state.onChange(() => this.update());
    this.update();
  }

  update() {
    const next = renderLobby(this.state.get(), this.handlers);

    this.domNode =
      this.oldVNode === null
        ? render(next, this.root)
        : patch(this.oldVNode, next, this.domNode);

    this.oldVNode = next;
  }

  setRoom(room, players, isHost, gameState = null) {
    this.set({ view: 'room', room, players, isHost, gameState, error: '' });
  }

  setRooms(rooms) {
    this.set({ rooms: rooms || [] });
  }

  setView(view) {
    this.set({ view, error: '' });
  }

  setError(text) {
    this.set({ error: text });
  }

  clearError() {
    this.setError('');
  }

  setOnline(online) {
    this.set({ online: Boolean(online) });
  }

  show(player) {
    this.set({
      visible: true,
      view: 'menu',
      error: '',
      room: null,
      players: [],
      isHost: false,
      gameState: null,
      nickname: player?.nickname || this.state.get().nickname,
      selfId: player?.id || this.state.get().selfId,
    });
  }

  hide() {
    this.set({ visible: false });
  }

  set(patchState) {
    this.state.set({ ...this.state.get(), ...patchState });
  }
}
