import WebSocketClient from './src/network/WebSocketClient.js';
import Lobby from './src/network/Lobby.js';
import Rooms from './src/network/Rooms.js';
import Chat from './src/network/Chat.js';
import { SERVER_EVENTS, CONNECTION_EVENTS } from './src/shared/events.js';
import { TEAM_META } from './src/shared/constants.js';
import { sfx } from './src/shared/audio.js';
import NicknameScreen from './src/ui/NicknameScreen.js';
import LobbyScreen from './src/ui/LobbyScreen.js';
import GameScreen from './src/ui/GameScreen.js';
import HUD from './src/ui/HUD.js';
import ChatBox from './src/ui/components/ChatBox.js';
import HowToPlayModal from './src/ui/components/HowToPlayModal.js';
import MobileControls from './src/ui/components/MobileControls.js';
import GameOverScreen from './src/ui/GameOverScreen.js';
import { GameEngine } from './src/engine/Game.js';
import { mountFooter } from './src/ui/components/Footer.js';
import { initMobileLayout } from './src/ui/MobileLayout.js';
import { h, render as renderDom } from './framework/src/index.js';
import { renderFullscreenIcon } from './src/ui/components/Icons.js';
import {
  exitGameFullscreen,
  isFullscreen,
  isFullscreenSupported,
  isTouchDevice,
  onFullscreenChange,
  requestGameFullscreen,
  toggleGameFullscreen,
} from './src/shared/fullscreen.js';

const root = document.getElementById('app');
mountFooter();

if (isTouchDevice()) document.documentElement.classList.add('touch-device');
if (!isFullscreenSupported()) document.documentElement.classList.add('no-fullscreen');

const client = new WebSocketClient();
const engine = new GameEngine();
engine.wsClient = client;

let me = { id: null, nickname: '' };
let chat = null;
let globalChat = null;
let rooms = null;
let nicknameFlow = null;
let matchHandlers = [];

const portraitPhoneQuery = window.matchMedia
  ? window.matchMedia('(orientation: portrait) and (max-width: 900px) and (pointer: coarse), (orientation: portrait) and (max-width: 600px)')
  : null;

let isChatOpen = false;
let isHelpOpen = false;
let isMatchActive = false;
function syncInputPause() {
  const rotateBlocked = isMatchActive && Boolean(portraitPhoneQuery?.matches);
  engine.chatOpen = isChatOpen || isHelpOpen || rotateBlocked;
  if (engine.chatOpen) engine.input.reset();
}

const howToPlay = new HowToPlayModal(document.getElementById('how-to-play'), {
  onToggle: (isOpen) => {
    isHelpOpen = isOpen;
    syncInputPause();
  },
});

const nickname = new NicknameScreen({
  onSubmit: (value) => nicknameFlow.submit(value),
  onHowToPlay: () => howToPlay.open(),
});

const gameScreen = new GameScreen(root);
const mobileLayout = initMobileLayout(gameScreen.node);
const hud = new HUD(gameScreen.hud);
const mobileControls = new MobileControls(gameScreen.mobileControls, engine.input);

let manualFullscreenExit = false;
let leavingMatch = false;

const globalFullscreenBtn = renderDom(
  h(
    'button',
    {
      id: 'global-fullscreen-btn',
      class: 'fullscreen-fab',
      type: 'button',
      'aria-label': 'Enter fullscreen',
      title: 'Toggle fullscreen',
      onClick: () => toggleGameFullscreen(),
    },
    [
      h('span', { class: 'fullscreen-fab-icon' }, [renderFullscreenIcon(false, 16)]),
      h('span', { class: 'fullscreen-fab-label' }, ['Fullscreen']),
    ],
  ),
  document.body,
);

function updateGlobalFullscreenButton() {
  const active = isFullscreen();
  globalFullscreenBtn.classList.toggle('is-fullscreen', active);
  globalFullscreenBtn.setAttribute('aria-label', active ? 'Exit fullscreen' : 'Enter fullscreen');
  const label = globalFullscreenBtn.querySelector('.fullscreen-fab-label');
  if (label) label.textContent = active ? 'Exit' : 'Fullscreen';
  const icon = globalFullscreenBtn.querySelector('.fullscreen-fab-icon');
  if (icon) {
    icon.innerHTML = '';
    renderDom(renderFullscreenIcon(active, 16), icon);
  }
}

onFullscreenChange(() => {
  if (isFullscreen()) {
    manualFullscreenExit = false;
  } else if (!leavingMatch) {
    manualFullscreenExit = true;
  }
  updateGlobalFullscreenButton();
});
updateGlobalFullscreenButton();

function isPortraitPhone() {
  return Boolean(portraitPhoneQuery?.matches);
}

function requestFullscreenIfEligible() {
  if (!isTouchDevice() || manualFullscreenExit || isFullscreen() || isPortraitPhone() || !isFullscreenSupported()) {
    return;
  }
  requestGameFullscreen().catch(() => {});
}

function armAutoFullscreenGesture() {
  if (!isTouchDevice()) return;

  const handler = (event) => {
    const target = event.target;
    if (
      target &&
      typeof target.closest === 'function' &&
      target.closest('#global-fullscreen-btn, #fullscreen-btn, #leave-game-btn, #rotate-leave-btn')
    ) {
      return;
    }
    requestFullscreenIfEligible();
  };

  window.addEventListener('pointerdown', handler, true);
  window.addEventListener('keydown', handler, true);
}
armAutoFullscreenGesture();

if (portraitPhoneQuery) {
  const onOrientChange = () => {
    syncInputPause();
    if (!portraitPhoneQuery.matches) {
      requestFullscreenIfEligible();
      mobileLayout.refresh();
    }
  };
  if (portraitPhoneQuery.addEventListener) {
    portraitPhoneQuery.addEventListener('change', onOrientChange);
  } else if (portraitPhoneQuery.addListener) {
    portraitPhoneQuery.addListener(onOrientChange);
  }
}

document.getElementById('rotate-leave-btn')?.addEventListener('click', () => {
  if (isMatchActive) leaveGame();
});

const chatBox = new ChatBox(gameScreen.chat, {
  onSend: (text) => chat?.send(text),
  onToggle: (isOpen) => {
    isChatOpen = isOpen;
    syncInputPause();
  },
});
gameScreen.onToggleChat = () => chatBox.toggle();
gameScreen.onToggleHelp = () => howToPlay.toggle();

const gameOver = new GameOverScreen(gameScreen.gameOver, {
  onLeave: () => leaveGame(),
  onRematch: () => {
    gameOver.hide();
    rooms?.rematch();
  },
});

const globalChatBox = new ChatBox(document.getElementById('global-chat'), {
  title: 'Global Chat',
  onSend: (text) => globalChat?.send(text),
});

const lobby = new LobbyScreen({
  onHost: (opts) => rooms?.host(opts),
  onJoin: (roomId) => rooms?.join(roomId),
  onLeave: () => rooms?.leave(),
  onGlobalChat: () => globalChatBox.toggle(),
  onHowToPlay: () => howToPlay.open(),
  onSetRoomConfig: (cfg) => rooms?.setConfig(cfg),
  onSetRoomMap: (mapId) => rooms?.setMap(mapId),
  onStartGame: () => rooms?.startGame(),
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

gameScreen.onLeave = () => leaveGame();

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

  const local = players.find((p) => p.id === me.id);
  mobileControls.setState({
    hasDetonator: Boolean(local?.detonator),
    alive: Boolean(local?.alive && !local?.ghost && !local?.eliminated),
  });

  if (local?.eliminated) {
    gameScreen.showMessage('Eliminated — spectating match', 'danger');
  } else if (local?.ghost) {
    gameScreen.showMessage('Ghost form — touch an ally to revive!', 'ghost');
  } else {
    gameScreen.hideMessage();
  }
};

engine.onWinner = ({ winnerId, winningTeam }) => {
  const local = engine.state.players.get(me.id);
  let label = 'Draw!';
  let isWin = false;

  if (winningTeam) {
    const teamLabel = TEAM_META[winningTeam]?.label || winningTeam;
    label = `${teamLabel} win!`;
    isWin = Boolean(local?.team && local.team === winningTeam);
  } else if (winnerId !== null) {
    const winner = engine.state.players.get(winnerId);
    label = winner ? `${winner.nickname} wins!` : 'Match finished';
    isWin = winnerId === me.id;
  }

  if (isWin) sfx.playWin();
  else sfx.playLose();

  gameOver.show({ label, team: winningTeam, isWin });
};

client.on(SERVER_EVENTS.ERROR, (msg) => {
  if (typeof msg.x === 'number' && typeof msg.y === 'number') {
    engine.setPlayerPosition(me.id, msg.x, msg.y);
  }
});

client.on(SERVER_EVENTS.START, (msg) => startMatch(msg));
client.on(SERVER_EVENTS.LEFT_ROOM, () => returnToLobby());
client.on(CONNECTION_EVENTS.CLOSE, () => teardownMatch());

function startMatch(msg) {
  detachMatchHandlers();

  globalChatBox.close();
  gameOver.hide();
  lobby.hide();
  nickname.hide();
  gameScreen.hideMessage();
  gameScreen.show();
  document.body.classList.add('in-game');
  isMatchActive = true;
  syncInputPause();
  requestFullscreenIfEligible();
  mobileLayout.refresh();

  chat.setSelfId(me.id);
  chat.setLocked(false);

  gameScreen.setMapTheme(msg.mapTheme || msg.mapId);

  engine.init(gameScreen.board, {
    localPlayerId: me.id,
    players: msg.players,
    map: msg.map,
    mapId: msg.mapId || 'classic',
    mapTheme: msg.mapTheme || 'theme-classic',
    mode: msg.mode || 'ffa',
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
    maxPlayers: msg.players?.length || msg.maxPlayers || 4,
    mode: msg.mode || 'ffa',
    aiDifficulty: msg.aiDifficulty || 'medium',
  });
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
  gameScreen.setMapTheme('');
  document.body.classList.remove('in-game');
  if (isFullscreen()) {
    leavingMatch = true;
    exitGameFullscreen().finally(() => {
      leavingMatch = false;
    });
  }
  isMatchActive = false;
  syncInputPause();
  mobileLayout.refresh();
}

function returnToLobby() {
  teardownMatch();
  if (me.id) lobby.show(me);
  else nickname.show();
}

function leaveGame() {
  rooms?.leave();
  returnToLobby();
}

client.connect();
