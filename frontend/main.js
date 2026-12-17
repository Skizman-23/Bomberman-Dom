import WebSocketClient from './src/network/WebSocketClient.js';
import Lobby from './src/network/Lobby.js';
import Rooms from './src/network/Rooms.js';
import Chat from './src/network/Chat.js';
import { SERVER_EVENTS, CONNECTION_EVENTS } from './src/shared/events.js';
import NicknameScreen from './src/ui/NicknameScreen.js';
import LobbyScreen from './src/ui/LobbyScreen.js';
import GameScreen from './src/ui/GameScreen.js';
import HUD from './src/ui/HUD.js';
import ChatBox from './src/ui/components/ChatBox.js';
import GameOverScreen from './src/ui/GameOverScreen.js';
import { GameEngine } from './src/engine/Game.js';
import { createOfflineSetup } from './src/gameplay/OfflineMatch.js';
import { OFFLINE_STATUS } from './src/shared/config.js';
import { mountFooter } from './src/ui/components/Footer.js';

const root = document.getElementById('app');
mountFooter();

const client = new WebSocketClient();
const engine = new GameEngine();
engine.wsClient = client;

let me = { id: null, nickname: '' };
let offlineNickname = 'You';
let chat = null;
let globalChat = null;
let rooms = null;
let nicknameFlow = null;
let matchHandlers = [];

const nickname = new NicknameScreen({
  onSubmit: (value) => nicknameFlow.submit(value),
  onPlayBots: (name) => startOfflineMatch(name),
});

//No backend configured (e.g. plain static hosting): skip the socket entirely
//and go straight to a friendly offline hint. Bot matches never need a socket.
if (!client.configured) nickname.setStatus(OFFLINE_STATUS);

const gameScreen = new GameScreen(root);
const hud = new HUD(gameScreen.hud);
const chatBox = new ChatBox(gameScreen.chat, {
  onSend: (text) => chat?.send(text),
  onToggle: (isOpen) => {
    engine.chatOpen = isOpen;
    if (isOpen) {
      engine.input.reset();
      gameScreen.releaseTouchKeys();
    }
  },
});
gameScreen.onToggleChat = () =>
  chatBox.toggle(gameScreen.node.querySelector('#chat-toggle-btn'));
const gameOver = new GameOverScreen(gameScreen.gameOver, {
  onLeave: () => leaveGame(),
  onPlayAgain: () => startOfflineMatch(offlineNickname),
});

const globalChatBox = new ChatBox(document.getElementById('global-chat'), {
  title: 'Global Chat',
  onSend: (text) => globalChat?.send(text),
});

const lobby = new LobbyScreen({
  onHost: () => rooms?.host(),
  onJoin: (roomId) => rooms?.join(roomId),
  onLeave: () => rooms?.leave(),
  onPlayBots: () => startOfflineMatch(me.nickname || 'You'),
  onGlobalChat: () =>
    globalChatBox.toggle(document.getElementById('global-chat-btn')),
});

nicknameFlow = new Lobby({
  client,
  screen: nickname,
  onJoined: (player) => {
    me = player;
    globalChat?.setSelfId(player.id);
    nickname.hide();
    lobby.show(player);
  },
});

rooms = new Rooms({
  client,
  screen: lobby,
  onGameState: (gameState) => {
    chat.setLocked(gameState?.state !== 'playing');
    hud.update({ countdown: gameState?.readyTimeLeft || null });
  },
  onError: (message) => chat.onError?.(message),
});

gameScreen.onLeave = () => {
  if (engine.mode === 'offline') {
    returnToLobby();
  } else {
    rooms?.leave();
  }
};

chat = new Chat({
  client,
  onMessage: (entry) => chatBox.add(entry),
  onError: (text) => chatBox.setError(text),
});

globalChat = new Chat({
  client,
  channel: SERVER_EVENTS.GLOBAL_CHAT,
  locked: false,
  onMessage: (entry) => globalChatBox.add(entry),
  onError: (text) => globalChatBox.setError(text),
});

engine.onMove = (dx, dy) => client.send({ type: 'move', dx, dy });
engine.onPlayers = (players) => {
  hud.update({ players });

  const localId = engine.mode === 'offline' ? 'local' : me.id;
  const local = players.find((p) => p.id === localId);
  if (local && local.lives <= 0) gameScreen.showMessage('You Lose');
};
engine.onWinner = (winnerId) => {
  const winner = engine.state.players.get(winnerId);
  const localId = engine.mode === 'offline' ? 'local' : me.id;
  chatBox.close();
  gameScreen.releaseTouchKeys();
  gameOver.show(winner ? winner.nickname : null, winner?.id === localId, {
    allowReplay: engine.mode === 'offline',
  });
};
engine.onPerformance = (stats) => gameScreen.updatePerformance(stats);
engine.onExplosion = () => gameScreen.shake();

client.on(SERVER_EVENTS.ERROR, (msg) => {
  if (engine.mode !== 'online') return;
  if (typeof msg.x === 'number' && typeof msg.y === 'number') {
    engine.setPlayerPosition(me.id, msg.x, msg.y);
  }
});

client.on(SERVER_EVENTS.START, (msg) => startMatch(msg));
client.on(SERVER_EVENTS.LEFT_ROOM, () => {
  if (engine.mode === 'online') returnToLobby();
});
//connection trouble is non-fatal: bots stay playable, and an in-progress online
//match falls back to the lobby with a calm hint instead of a dead "Disconnected" screen.
function handleConnectionLost() {
  lobby.setOnline(false);
  if (engine.mode === 'online') returnToLobby();
  //never interrupt an offline bot match
}

client.on(CONNECTION_EVENTS.ERROR, () => handleConnectionLost());
client.on(CONNECTION_EVENTS.CLOSE, () => handleConnectionLost());
client.on(CONNECTION_EVENTS.OPEN, () => lobby.setOnline(true));

function startMatch(msg) {
  detachMatchHandlers();

  globalChatBox.close();
  lobby.hide();
  nickname.hide();
  gameOver.hide();
  gameScreen.hideMessage();
  gameScreen.setOffline?.(false);
  gameScreen.show();

  chat.setSelfId(me.id);
  chat.setLocked(false);

  engine.init(gameScreen.board, {
    mode: 'online',
    localPlayerId: me.id,
    players: msg.players,
    map: msg.map,
    wsClient: client,
  });
  engine.start();

  matchHandlers.push(
    client.on(SERVER_EVENTS.PLAYER_MOVED, (m) => {
      engine.setPlayerPosition(m.playerId, m.x, m.y);
    }),
  );

  hud.update({
    players: [...engine.state.players.values()],
    localPlayerId: me.id,
    countdown: null,
  });

  gameScreen.scheduleFit();
}

function startOfflineMatch(playerName = 'You') {
  detachMatchHandlers();
  offlineNickname = playerName || 'You';

  const setup = createOfflineSetup(offlineNickname);

  globalChatBox.close();
  lobby.hide();
  nickname.hide();
  gameOver.hide();
  gameScreen.hideMessage();
  gameScreen.setOffline?.(true);
  gameScreen.show();

  chat.setLocked(true);

  engine.init(gameScreen.board, setup);
  engine.start();

  hud.update({
    players: [...engine.state.players.values()],
    localPlayerId: setup.localPlayerId,
    countdown: null,
  });

  gameScreen.scheduleFit();
}

function detachMatchHandlers() {
  matchHandlers.forEach((off) => off());
  matchHandlers = [];
}

function teardownMatch() {
  engine.destroy();
  detachMatchHandlers();
  chat.setLocked(true);
  chat.clear();
  chatBox.close();
  gameOver.hide();
  gameScreen.hideMessage();
  gameScreen.hide();
}

function returnToLobby() {
  teardownMatch();

  if (me.id) lobby.show(me);
  else nickname.show();
}

function leaveGame() {
  if (engine.mode === 'offline') {
    returnToLobby();
    return;
  }
  rooms?.leave();
  returnToLobby();
}

//Only open a socket when a backend URL is actually configured. Static/Vercel
//builds stay clean and fully playable in offline mode.
client.connect();
