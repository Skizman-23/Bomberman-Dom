import {
  CLIENT_EVENTS,
  SERVER_EVENTS,
  CONNECTION_EVENTS,
} from '../shared/events.js';

export default class Rooms {
  constructor({ client, screen, onGameState, onError } = {}) {
    this.client = client;
    this.screen = screen;
    this.onGameState = onGameState;
    this.onErrorHandler = onError;

    this.room = null;
    this.isHost = false;

    client.on(SERVER_EVENTS.ROOMS_LIST, (msg) => this.onRoomsList(msg));
    client.on(SERVER_EVENTS.ROOM_JOINED, (msg) => this.onRoomJoinedMessage(msg));
    client.on(SERVER_EVENTS.ROOM_STATE, (msg) => this.onRoomState(msg));
    client.on(SERVER_EVENTS.LEFT_ROOM, () => this.onLeftRoom());
    client.on(SERVER_EVENTS.ERROR, (msg) => this.onError(msg));
    client.on(CONNECTION_EVENTS.CLOSE, () => this.onClose());
  }

  host({ mode = 'ffa', pigCount = 1, aiDifficulty = 'medium' } = {}) {
    this.screen.clearError();
    this.send({ type: CLIENT_EVENTS.CREATE_ROOM, mode, pigCount, aiDifficulty });
  }

  setConfig({ mode, pigCount, aiDifficulty } = {}) {
    const payload = { type: CLIENT_EVENTS.SET_ROOM_CONFIG };
    if (mode !== undefined) payload.mode = mode;
    if (pigCount !== undefined) payload.pigCount = pigCount;
    if (aiDifficulty !== undefined) payload.aiDifficulty = aiDifficulty;
    this.send(payload);
  }

  setMap(mapId) {
    this.send({ type: CLIENT_EVENTS.SET_MAP, mapId });
  }

  startGame() {
    this.screen.clearError();
    this.send({ type: CLIENT_EVENTS.START_GAME });
  }

  rematch() {
    this.send({ type: CLIENT_EVENTS.REMATCH });
  }

  join(roomId) {
    this.screen.clearError();
    this.send({ type: CLIENT_EVENTS.JOIN_ROOM, roomId });
  }

  leave() {
    this.send({ type: CLIENT_EVENTS.LEAVE_ROOM });
  }

  send(message) {
    if (this.client.send(message)) return true;
    this.screen.setError('Not connected to the server');
    return false;
  }

  onRoomsList(msg) {
    this.screen.setRooms(msg.rooms);
  }

  onRoomJoinedMessage(msg) {
    this.room = msg.room;
    this.isHost = msg.isHost;

    this.screen.setRoom(msg.room, msg.playersList, msg.isHost, msg.gameState);
    this.emitGameState(msg.gameState || { state: msg.room?.state });
  }

  onRoomState(msg) {
    if (!this.room || (msg.room && msg.room.id !== this.room.id)) return;

    this.room = msg.room || this.room;
    this.screen.setRoom(this.room, msg.players, this.isHost, msg.gameState);
    this.emitGameState(msg.gameState);
  }

  onLeftRoom() {
    this.room = null;
    this.isHost = false;

    this.emitGameState(null);
    this.screen.clearError();
    this.screen.setView('menu');
  }

  onClose() {
    this.room = null;
    this.isHost = false;

    this.emitGameState(null);
    this.screen.hide();
  }

  emitGameState(gameState) {
    this.onGameState?.(gameState || null);
  }

  onError(msg) {
    const message = msg?.message;
    if (this.room) {
      if (this.room.state === 'playing') {
        this.onErrorHandler?.(message);
      } else {
        this.screen.setError(message);
      }
      return;
    }
    this.screen.setError(message);
  }
}
