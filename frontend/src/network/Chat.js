import { SERVER_EVENTS, CONNECTION_EVENTS } from '../shared/events.js';

const MAX_MESSAGE_LENGTH = 200;
const HISTORY_LIMIT = 100;

export default class Chat {
  constructor({ client, onMessage, onError, channel = SERVER_EVENTS.CHAT, locked = true } = {}) {
    this.client = client;
    this.channel = channel;
    this.onMessage = onMessage;
    this.onError = onError;

    this.selfId = null;
    this.messages = [];
    this.locked = locked;
    this.defaultLocked = locked;

    client.on(channel, (msg) => this.receive(msg));
    client.on(CONNECTION_EVENTS.CLOSE, () => this.reset());
  }

  setSelfId(playerId) {
    this.selfId = playerId ?? null;
  }

  setLocked(locked) {
    this.locked = Boolean(locked);
  }

  send(text) {
    if (this.locked) {
      this.onError?.('Chat unlocks when the game starts');
      return false;
    }

    const message = this.clean(text);
    if (!message) {
      this.onError?.('Message cannot be empty');
      return false;
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      this.onError?.(`Message must be at most ${MAX_MESSAGE_LENGTH} characters`);
      return false;
    }

    if (!this.client.send({ type: this.channel, message })) {
      this.onError?.('Not connected to the server');
      return false;
    }

    return true;
  }

  receive(payload) {
    if (!payload || typeof payload !== 'object') return;
    const message = this.clean(payload.message);
    if (!message) return;

    const playerId = payload.playerId ?? null;
    const entry = {
      playerId,
      nickname: typeof payload.nickname === 'string' ? payload.nickname : '',
      message,
      own: playerId !== null && playerId === this.selfId,
    };

    this.messages.push(entry);
    if (this.messages.length > HISTORY_LIMIT) this.messages.shift();
    this.onMessage?.(entry);
  }

  clean(text) {
    return typeof text === 'string' ? text.trim() : '';
  }

  clear() {
    this.messages = [];
  }

  reset() {
    this.clear();
    this.selfId = null;
    this.locked = this.defaultLocked;
  }
}
