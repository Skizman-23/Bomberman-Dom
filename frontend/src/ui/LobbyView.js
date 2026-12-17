import { h } from '../../framework/src/index.js';
import { OFFLINE_STATUS } from '../shared/config.js';
import { renderMascots, renderTitle } from './components/Branding.js';

//pure UI: state + handlers in, vnode out. no State, no side effects, no DOM access.
export function renderLobby(state, handlers = {}) {
  return h(
    'section',
    { id: 'lobby-screen', class: state.visible ? 'lobby' : 'lobby hidden' },
    [
      h('div', { class: 'lobby-box' }, [
        renderMascots(),
        renderTitle(),
        renderSubtitle(state),
        renderConnectionBadge(state),
        renderError(state),
        ...renderBody(state, handlers),
        renderGlobalChatButton(handlers),
      ]),
    ],
  );
}

function renderSubtitle(state) {
  const { view, nickname, rooms } = state;

  let text = 'Choose how you want to play';

  if (view === 'join') {
    text = rooms.length ? 'Choose a room and jump in' : 'No rooms are open yet';
  } else if (view === 'room') {
    text = 'Your room is ready';
  } else if (nickname) {
    text = `Playing as ${nickname}`;
  }

  return h('div', { class: 'lobby-status', 'aria-live': 'polite' }, [
    h('span', { class: 'status-dot', 'aria-hidden': 'true' }),
    h('span', {}, [text]),
  ]);
}

//always rendered (hidden when online) to keep the vnode tree stable for patch()
function renderConnectionBadge(state) {
  const offline = state.online === false;
  return h(
    'div',
    {
      class: offline ? 'lobby-badge' : 'lobby-badge hidden',
      role: 'status',
      'aria-live': 'polite',
    },
    [OFFLINE_STATUS],
  );
}

function renderError(state) {
  return h(
    'div',
    { id: 'lobby-screen-error', class: 'lobby-error', role: 'alert' },
    [state.error],
  );
}

function renderBody(state, handlers) {
  switch (state.view) {
    case 'join':
      return [renderJoin(state, handlers)];
    case 'room':
      return [renderRoom(state, handlers)];
    default:
      return [renderMenu(state, handlers)];
  }
}

function renderGlobalChatButton(handlers) {
  return h(
    'button',
    {
      id: 'global-chat-btn',
      class: 'btn btn-ghost btn-block',
      type: 'button',
      onClick: () => handlers.onGlobalChat?.(),
    },
    [
      h('span', { class: 'btn-icon', 'aria-hidden': 'true' }, ['💬']),
      h('span', {}, ['Global chat']),
    ],
  );
}

function renderMenu(state, handlers) {
  const online = state.online !== false;

  return h('div', { class: 'lobby-menu' }, [
    h(
      'button',
      {
        id: 'host-btn',
        class: 'btn btn-primary btn-block mode-card',
        type: 'button',
        disabled: !online,
        onClick: () => handlers.onHost?.(),
      },
      [
        h('span', { class: 'mode-icon', 'aria-hidden': 'true' }, ['🎮']),
        h('span', { class: 'mode-copy' }, [
          h('span', { class: 'mode-title' }, ['Host Game']),
          h('span', { class: 'mode-sub' }, ['Create a room for up to 4 bombers']),
        ]),
        h('span', { class: 'mode-arrow', 'aria-hidden': 'true' }, ['›']),
      ],
    ),
    h(
      'button',
      {
        id: 'join-game-btn',
        class: 'btn btn-secondary btn-block mode-card',
        type: 'button',
        disabled: !online,
        onClick: () => handlers.onShowJoin?.(),
      },
      [
        h('span', { class: 'mode-icon', 'aria-hidden': 'true' }, ['🚪']),
        h('span', { class: 'mode-copy' }, [
          h('span', { class: 'mode-title' }, ['Join Game']),
          h('span', { class: 'mode-sub' }, ['Browse open rooms']),
        ]),
        h('span', { class: 'mode-arrow', 'aria-hidden': 'true' }, ['›']),
      ],
    ),
    h(
      'button',
      {
        id: 'play-bots-btn',
        class: 'btn btn-secondary btn-block mode-card mode-bots',
        type: 'button',
        onClick: () => handlers.onPlayBots?.(),
      },
      [
        h('span', { class: 'mode-icon', 'aria-hidden': 'true' }, ['🤖']),
        h('span', { class: 'mode-copy' }, [
          h('span', { class: 'mode-title' }, ['Play vs Bots']),
          h('span', { class: 'mode-sub' }, ['Instant solo match against 3 AI opponents']),
        ]),
        h('span', { class: 'mode-arrow', 'aria-hidden': 'true' }, ['›']),
      ],
    ),
  ]);
}

function renderJoin(state, handlers) {
  const hasRooms = state.rooms.length > 0;

  const items = hasRooms
    ? state.rooms.map((room) => renderRoomRow(room, handlers))
    : [renderEmptyRooms(handlers)];

  return h('div', { class: 'lobby-join' }, [
    h('div', { class: 'section-head' }, [
      h('h2', { class: 'section-title' }, ['Open rooms']),
      h('span', { class: 'section-badge' }, [
        `${state.rooms.length} ${state.rooms.length === 1 ? 'room' : 'rooms'}`,
      ]),
    ]),
    h('ul', { id: 'rooms-list', class: 'rooms-list' }, items),
    h(
      'button',
      {
        id: 'back-btn',
        class: 'btn btn-block',
        type: 'button',
        onClick: () => handlers.onShowMenu?.(),
      },
      [h('span', { 'aria-hidden': 'true' }, ['←']), h('span', {}, ['Back to menu'])],
    ),
  ]);
}

function renderEmptyRooms(handlers) {
  return h('li', { class: 'rooms-empty', key: 'empty' }, [
    h('span', { class: 'rooms-empty-icon', 'aria-hidden': 'true' }, ['💣']),
    h('span', { class: 'rooms-empty-title' }, ['No rooms yet']),
    h('span', { class: 'rooms-empty-text' }, [
      'Be the first one in - open a room and your friends can join from here.',
    ]),
    h(
      'button',
      {
        class: 'btn btn-primary btn-small',
        type: 'button',
        onClick: () => handlers.onHost?.(),
      },
      ['Host a game'],
    ),
  ]);
}

function renderRoomRow(room, handlers) {
  const joinable = isJoinable(room);

  return h('li', { class: 'room-card', key: String(room.id) }, [
    h('span', { class: 'room-avatar', 'aria-hidden': 'true' }, ['💣']),
    h('div', { class: 'room-info' }, [
      h('span', { class: 'room-name' }, [room.name]),
      h('span', { class: 'room-host' }, [`Host: ${room.hostNickname || '-'}`]),
    ]),
    h('span', {
      class: 'room-count',
      'aria-label': `${room.players} of ${room.maxPlayers} players`,
    }, [`${room.players}/${room.maxPlayers}`]),
    h(
      'button',
      {
        class: 'btn btn-primary btn-small',
        type: 'button',
        disabled: !joinable,
        onClick: () => handlers.onJoin?.(room.id),
      },
      [joinLabel(room)],
    ),
  ]);
}

function renderRoom(state, handlers) {
  const { room, players, isHost, gameState, selfId } = state;

  const playerItems = players.map((player) => renderSeat(player, room, selfId));
  const emptySeats = Math.max(0, room.maxPlayers - players.length);
  for (let i = 0; i < emptySeats; i++) {
    playerItems.push(
      h('li', { class: 'room-player empty', key: `empty-${i}` }, [
        h('span', { class: 'player-avatar', 'aria-hidden': 'true' }, ['+']),
        h('span', { class: 'player-name' }, ['Open slot']),
      ]),
    );
  }

  return h('div', { class: 'lobby-room' }, [
    h('div', { class: 'room-heading' }, [
      h('span', { class: 'room-kicker' }, ['Room']),
      h('h2', { class: 'room-title' }, [room.name]),
      h('div', { class: 'room-hint' }, [
        isHost ? 'You are the host' : `Host: ${room.hostNickname || '-'}`,
      ]),
      h(
        'div',
        { class: 'room-state', 'aria-live': 'polite' },
        [roomStateText(room, gameState)],
      ),
    ]),
    h('div', { class: 'room-capacity' }, [
      h('span', {}, ['Bombers seated']),
      h('span', { class: 'room-count' }, [`${players.length}/${room.maxPlayers}`]),
    ]),
    h('ul', { class: 'room-players' }, playerItems),
    h('p', { class: 'room-tip' }, [
      'The battle starts automatically once enough players are in. Share the room name with a friend.',
    ]),
    h(
      'button',
      {
        id: 'leave-room-btn',
        class: 'btn btn-block',
        type: 'button',
        onClick: () => handlers.onLeave?.(),
      },
      ['Leave room'],
    ),
  ]);
}

function renderSeat(player, room, selfId) {
  const nickname = player.nickname || 'Player';
  const isRoomHost = player.id === room.hostId;
  const isSelf = player.id === selfId;

  const tag = isRoomHost
    ? h('span', { class: 'player-tag' }, ['Host'])
    : isSelf
      ? h('span', { class: 'player-tag' }, ['You'])
      : null;

  return h('li', { class: 'room-player', key: String(player.id) }, [
    h('span', { class: 'player-avatar', 'aria-hidden': 'true' }, [
      nickname.charAt(0).toUpperCase(),
    ]),
    h('span', { class: 'player-name' }, [nickname]),
    ...(tag ? [tag] : []),
  ]);
}

//derived, read-only helpers: they depend only on the room data passed in
function roomStateText(room, gameState) {
  const stateName = gameState?.state || room.state;

  if (stateName === 'waitCountdown') {
    return withSeconds('Waiting for players', gameState?.waitTimeLeft);
  }

  if (stateName === 'startCountdown') {
    return withSeconds('Game starts in', gameState?.readyTimeLeft);
  }

  if (stateName === 'playing') {
    return 'Game in progress';
  }

  return 'Waiting for players...';
}

//only show the seconds when the server actually sent a number: an empty
//gameState must not leave a trailing "s"
function withSeconds(label, seconds) {
  return seconds === undefined || seconds === null
    ? label
    : `${label} ${seconds}s`;
}

function isJoinable(room) {
  const open = room.state === 'waiting' || room.state === 'waitCountdown';
  return open && room.players < room.maxPlayers;
}

function joinLabel(room) {
  if (room.players >= room.maxPlayers) return 'Full';
  if (!isJoinable(room)) return 'Started';
  return 'Join';
}
