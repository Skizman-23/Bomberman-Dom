import { CONNECTION_EVENTS } from '../shared/events.js';
import { getWebSocketUrl } from '../shared/config.js';

export default class WebSocketClient {
  constructor(url = getWebSocketUrl()) {
    this.url = url; // empty string => offline-only build, no socket is opened
    this.socket = null;
    this.handlers = new Map(); //message type -> list of functions
  }

  //true when a backend URL is configured (a ?ws= override counts as configured)
  get configured() {
    return Boolean(this.url);
  }

  //connect client to the server; returns false when offline-only
  connect() {
    if (!this.configured) return false;
    if (this.socket?.readyState === WebSocket.OPEN) return true;

    this.socket = new WebSocket(this.url);

    //setup the socket event handlers
    this.socket.onopen = () => {
      this.emit(CONNECTION_EVENTS.OPEN);
    };
    //handle incoming messages
    this.socket.onmessage = (event) => {
      const message = this.parse(event.data);

      if (message && typeof message.type === 'string') {
        this.emit(message.type, message);
      }
    };
    //a failed handshake must not throw or leave the UI stuck "Connecting..."
    this.socket.onerror = () => {
      this.emit(CONNECTION_EVENTS.ERROR);
    };
    this.socket.onclose = () => {
      this.emit(CONNECTION_EVENTS.CLOSE);
    };
    return true;
  }

  //returns true if the message was sent, false if we are not connected
  send(message) {
    if (this.socket?.readyState !== WebSocket.OPEN) return false;

    this.socket.send(JSON.stringify(message));
    return true;
  }

  //listen to one message type, returns a function that stops listening
  on(type, handler) {
    //add the handler to the list for this type
    const list = this.handlers.get(type) || [];
    this.handlers.set(type, [...list, handler]);

    //return a function that removes the handler from the list
    return () => this.off(type, handler);
  }

  off(type, handler) {
    const list = this.handlers.get(type) || [];
    this.handlers.set(
      type,
      list.filter((fn) => fn !== handler),
    );
  }
  //run all handlers
  emit(type, data) {
    (this.handlers.get(type) || []).forEach((handler) => handler(data));
  }

  parse(text) {
    try {
      return JSON.parse(text);
    } catch (e) {
      return null; //ignore messages that are not valid JSON
    }
  }
}
