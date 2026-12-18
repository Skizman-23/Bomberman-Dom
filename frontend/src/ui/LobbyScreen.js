import { render, patch, State } from '../../framework/src/index.js';
import { renderLobby } from './LobbyView.js';

export default class LobbyScreen {
  constructor({
    onHost,
    onJoin,
    onLeave,
    onGlobalChat,
    onHowToPlay,
    onSetRoomConfig,
    onSetRoomMap,
    onStartGame,
  } = {}) {
    this.onHost = onHost;
    this.onJoin = onJoin;
    this.onLeave = onLeave;
    this.onGlobalChat = onGlobalChat;
    this.onHowToPlay = onHowToPlay;
    this.onSetRoomConfig = onSetRoomConfig;
    this.onSetRoomMap = onSetRoomMap;
    this.onStartGame = onStartGame;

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
      gameState: null,
      selectedMode: 'coop',
      pigCount: 2,
      aiDifficulty: 'medium',
    });

    this.handlers = {
      onHost: () => {
        const s = this.state.get();
        this.onHost?.({
          mode: s.selectedMode,
          pigCount: s.pigCount,
          aiDifficulty: s.aiDifficulty,
        });
      },
      onJoin: (roomId) => this.onJoin?.(roomId),
      onLeave: () => this.onLeave?.(),
      onShowJoin: () => this.setView('join'),
      onShowMenu: () => this.setView('menu'),
      onGlobalChat: () => this.onGlobalChat?.(),
      onHowToPlay: () => this.onHowToPlay?.(),
      onSelectMode: (mode) => this.set({ selectedMode: mode }),
      onSelectPigCount: (count) => this.set({ pigCount: count }),
      onSelectDifficulty: (aiDifficulty) => this.set({ aiDifficulty }),
      onSetRoomMode: (mode) => this.onSetRoomConfig?.({ mode }),
      onSetRoomPigs: (pigCount) => this.onSetRoomConfig?.({ pigCount }),
      onSetRoomDifficulty: (aiDifficulty) => this.onSetRoomConfig?.({ aiDifficulty }),
      onSetRoomMap: (mapId) => this.onSetRoomMap?.(mapId),
      onStartGame: () => this.onStartGame?.(),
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
    });
  }

  hide() {
    this.set({ visible: false });
  }

  set(patchState) {
    this.state.set({ ...this.state.get(), ...patchState });
  }
}
