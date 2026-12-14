import { CONNECTION_EVENTS } from '../shared/events.js';

function getServerUrl() {
  const custom = new URLSearchParams(location.search).get('ws');
  if (custom) return custom;

  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  // Connect to same origin (works on AI Studio HTTPS proxy & server.ts port 3000)
  return `${protocol}//${location.host}`;
}

export default class WebSocketClient {
  constructor(url = getServerUrl()) {
    this.url = url;
    this.socket = null;
    this.handlers = new Map();
  }

  connect() {
    this.socket = new WebSocket(this.url);

    this.socket.onopen = () => {
      this.emit(CONNECTION_EVENTS.OPEN);
    };

    this.socket.onmessage = (event) => {
      const message = this.parse(event.data);
      if (message && typeof message.type === 'string') {
        this.emit(message.type, message);
      }
    };

    this.socket.onclose = () => {
      this.emit(CONNECTION_EVENTS.CLOSE);
    };
  }

  send(message) {
    if (this.socket?.readyState !== WebSocket.OPEN) return false;
    this.socket.send(JSON.stringify(message));
    return true;
  }

  on(type, handler) {
    const list = this.handlers.get(type) || [];
    this.handlers.set(type, [...list, handler]);
    return () => this.off(type, handler);
  }

  off(type, handler) {
    const list = this.handlers.get(type) || [];
    this.handlers.set(
      type,
      list.filter((fn) => fn !== handler),
    );
  }

  emit(type, data) {
    (this.handlers.get(type) || []).forEach((handler) => handler(data));
  }

  parse(text) {
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  }
}
