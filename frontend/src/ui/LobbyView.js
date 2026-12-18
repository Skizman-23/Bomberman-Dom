import { h } from '../../framework/src/index.js';
import { renderMascots, renderTitle } from './components/Branding.js';
import { renderCrownIcon, renderTeamShieldIcon } from './components/Icons.js';
import {
  GAME_MODES,
  MODE_LABELS,
  MODE_SHORT_LABELS,
  AI_DIFFICULTIES,
  AI_DIFFICULTY_LABELS,
  AI_DIFFICULTY_DESCS,
  TEAM_META,
} from '../shared/constants.js';
import { MAP_OPTIONS, getMapMeta } from '../shared/maps.js';

export function renderLobby(state, handlers = {}) {
  return h(
    'section',
    { id: 'lobby-screen', class: state.visible ? 'lobby' : 'lobby hidden' },
    [
      h('div', { class: 'lobby-box' }, [
        h('div', { class: 'lobby-brand' }, [
          renderMascots(),
          renderTitle(),
          renderSubtitle(state),
          renderError(state),
        ]),
        h('div', { class: 'lobby-content' }, [
          ...renderBody(state, handlers),
          renderGlobalChatButton(handlers),
        ]),
      ]),
    ],
  );
}

function renderSubtitle(state) {
  const { view, nickname, rooms } = state;

  if (view === 'join') {
    const count = rooms.length;
    return h('div', { class: 'lobby-status' }, [
      count === 1 ? '1 room available' : `${count} rooms available`,
    ]);
  }

  if (view === 'room') {
    return h('div', { class: 'lobby-status' }, [
      MODE_LABELS[state.room?.mode] || 'Free-For-All',
    ]);
  }

  return h('div', { class: 'lobby-status' }, [
    nickname ? `Playing as ${nickname}` : 'Choose a mode to play',
  ]);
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
  return h('div', { class: 'lobby-utility-row' }, [
    h(
      'button',
      {
        id: 'global-chat-btn',
        class: 'btn btn-secondary',
        type: 'button',
        onClick: () => handlers.onGlobalChat?.(),
      },
      ['Global Chat'],
    ),
    h(
      'button',
      {
        id: 'lobby-help-btn',
        class: 'btn btn-secondary',
        type: 'button',
        onClick: () => handlers.onHowToPlay?.(),
      },
      ['How to Play'],
    ),
  ]);
}

function renderMenu(state, handlers) {
  const selectedMode = state.selectedMode || 'ffa';
  const pigCount = state.pigCount || 1;
  const aiDifficulty = state.aiDifficulty || 'medium';

  return h('div', { class: 'lobby-menu' }, [
    h('div', { class: 'mode-picker', role: 'group', 'aria-label': 'Game mode' }, [
      ...GAME_MODES.map((mode) =>
        h(
          'button',
          {
            key: `mode-${mode}`,
            type: 'button',
            class: `mode-btn ${selectedMode === mode ? 'active' : ''}`.trim(),
            'aria-pressed': selectedMode === mode ? 'true' : 'false',
            onClick: () => handlers.onSelectMode?.(mode),
          },
          [MODE_SHORT_LABELS[mode]],
        ),
      ),
    ]),
    h('p', { class: 'mode-desc' }, [
      selectedMode === 'coop'
        ? AI_DIFFICULTY_DESCS[aiDifficulty] || '1-3 players team up against AI Pigs. Start solo anytime.'
        : selectedMode === 'team'
          ? 'Balanced 2v2 teams: Red Birds vs Blue Birds.'
          : 'Last bird standing wins the flock.',
    ]),
    selectedMode === 'coop'
      ? h('div', { class: 'pig-picker', role: 'group', 'aria-label': 'AI Pig count' }, [
          h('span', { class: 'pig-label' }, ['AI Pigs:']),
          ...[1, 2, 3].map((n) =>
            h(
              'button',
              {
                key: `pigs-${n}`,
                type: 'button',
                class: `pig-count-btn ${pigCount === n ? 'active' : ''}`.trim(),
                onClick: () => handlers.onSelectPigCount?.(n),
              },
              [String(n)],
            ),
          ),
        ])
      : null,
    selectedMode === 'coop'
      ? h('div', { class: 'difficulty-picker', role: 'group', 'aria-label': 'AI Difficulty' }, [
          ...AI_DIFFICULTIES.map((diff) =>
            h(
              'button',
              {
                key: `diff-${diff}`,
                type: 'button',
                'data-testid': `diff-${diff}`,
                class: `difficulty-btn diff-${diff} ${aiDifficulty === diff ? 'active' : ''}`.trim(),
                'aria-pressed': aiDifficulty === diff ? 'true' : 'false',
                onClick: () => handlers.onSelectDifficulty?.(diff),
              },
              [AI_DIFFICULTY_LABELS[diff]],
            ),
          ),
        ])
      : null,
    h(
      'button',
      {
        id: 'host-btn',
        class: 'btn btn-primary btn-block',
        type: 'button',
        onClick: () => handlers.onHost?.(),
      },
      [selectedMode === 'coop' ? 'Host Co-Op Game' : selectedMode === 'team' ? 'Host 2v2 Game' : 'Host Game'],
    ),
    h(
      'button',
      {
        id: 'join-game-btn',
        class: 'btn btn-secondary btn-block',
        type: 'button',
        onClick: () => handlers.onShowJoin?.(),
      },
      ['Join Game'],
    ),
  ]);
}

function renderJoin(state, handlers) {
  const hasRooms = state.rooms.length > 0;
  const items = hasRooms
    ? state.rooms.map((room) => renderRoomRow(room, handlers))
    : [h('li', { class: 'rooms-empty', key: 'empty' }, ['No rooms yet — host one!'])];

  return h('div', { class: 'lobby-join' }, [
    h('ul', { id: 'rooms-list', class: 'rooms-list' }, items),
    h(
      'button',
      {
        id: 'back-btn',
        class: 'btn btn-secondary btn-block',
        type: 'button',
        onClick: () => handlers.onShowMenu?.(),
      },
      ['Back'],
    ),
  ]);
}

function renderRoomRow(room, handlers) {
  const joinable = isJoinable(room);
  const modeLabel = MODE_SHORT_LABELS[room.mode] || 'FFA';
  const mapMeta = getMapMeta(room.mapId);
  const mapName = room.mapName || mapMeta.name;
  const mapTheme = room.mapTheme || mapMeta.theme;

  return h('li', { class: 'room-card', key: String(room.id) }, [
    renderMapThumb({ ...mapMeta, theme: mapTheme }, 'map-thumb room-card-thumb'),
    h('div', { class: 'room-info' }, [
      h('span', { class: 'room-name' }, [room.name]),
      h('span', { class: 'room-host' }, [
        room.mode === 'coop'
          ? `${modeLabel} · ${AI_DIFFICULTY_LABELS[room.aiDifficulty] || 'Medium'} · Host: ${room.hostNickname || '-'}`
          : `${modeLabel} · Host: ${room.hostNickname || '-'}`,
      ]),
      h('span', { class: 'room-map' }, [mapName]),
    ]),
    h('span', { class: 'room-count tabular-nums' }, [`${room.players}/${room.maxPlayers}`]),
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
  const { room, players, isHost, gameState } = state;
  const mode = room.mode || 'ffa';
  const pigCount = room.pigCount || 1;
  const aiDifficulty = room.aiDifficulty || 'medium';
  const maxPigs = Math.max(1, 4 - players.length);
  const canStart = Boolean(gameState?.canStart ?? room.canStart);
  const selectedMapId = room.mapId || 'classic';
  const selectedMap = getMapMeta(selectedMapId);

  const playerItems = players.map((player) => {
    const team = player.team ? TEAM_META[player.team] : null;
    return h('li', { class: `room-player ${player.team ? `team-${player.team}` : ''}`.trim(), key: String(player.id) }, [
      h('span', { class: 'room-player-name' }, [
        player.id === room.hostId ? renderCrownIcon(15) : null,
        player.nickname,
      ]),
      team
        ? h('span', { class: 'room-team-tag' }, [
            renderTeamShieldIcon(player.team, 13),
            team.label,
          ])
        : null,
    ]);
  });

  if (mode === 'coop') {
    const displayPigs = Math.min(pigCount, maxPigs);
    for (let i = 0; i < displayPigs; i++) {
      playerItems.push(
        h('li', { class: 'room-player team-pigs ai-slot', key: `pig-slot-${i}` }, [
          h('span', { class: 'room-player-name' }, [`Pig ${i + 1} (AI)`]),
          h('span', { class: 'room-team-tag' }, [
            renderTeamShieldIcon('pigs', 13),
            'Pigs',
          ]),
        ]),
      );
    }
  }

  return h('div', { class: 'lobby-room' }, [
    h('h2', { class: 'room-title' }, [room.name]),
    h('div', { class: 'room-hint' }, [
      isHost ? 'You are the host' : `Host: ${room.hostNickname || '-'}`,
    ]),
    isHost
      ? h('div', { class: 'mode-picker compact', role: 'group', 'aria-label': 'Room mode' }, [
          ...GAME_MODES.map((m) =>
            h(
              'button',
              {
                key: `rmode-${m}`,
                type: 'button',
                class: `mode-btn ${mode === m ? 'active' : ''}`.trim(),
                onClick: () => handlers.onSetRoomMode?.(m),
              },
              [MODE_SHORT_LABELS[m]],
            ),
          ),
        ])
      : null,
    isHost && mode === 'coop'
      ? h('div', { class: 'pig-picker', role: 'group', 'aria-label': 'AI Pig count' }, [
          h('span', { class: 'pig-label' }, ['AI Pigs:']),
          ...[1, 2, 3].map((n) =>
            h(
              'button',
              {
                key: `rpigs-${n}`,
                type: 'button',
                disabled: n > maxPigs,
                class: `pig-count-btn ${pigCount === n ? 'active' : ''}`.trim(),
                onClick: () => handlers.onSetRoomPigs?.(n),
              },
              [String(n)],
            ),
          ),
        ])
      : null,
    isHost && mode === 'coop'
      ? h('div', { class: 'difficulty-picker compact', role: 'group', 'aria-label': 'AI Difficulty' }, [
          ...AI_DIFFICULTIES.map((diff) =>
            h(
              'button',
              {
                key: `rdiff-${diff}`,
                type: 'button',
                'data-testid': `room-diff-${diff}`,
                class: `difficulty-btn diff-${diff} ${aiDifficulty === diff ? 'active' : ''}`.trim(),
                'aria-pressed': aiDifficulty === diff ? 'true' : 'false',
                onClick: () => handlers.onSetRoomDifficulty?.(diff),
              },
              [AI_DIFFICULTY_LABELS[diff]],
            ),
          ),
        ])
      : mode === 'coop'
        ? h('div', { class: 'room-difficulty-label' }, [
            `AI Difficulty: ${AI_DIFFICULTY_LABELS[aiDifficulty] || 'Medium'}`,
          ])
        : null,
    renderMapSelector(selectedMap, selectedMapId, isHost, handlers),
    h('div', { class: 'room-state' }, [roomStateText(room, gameState)]),
    h('div', { class: 'room-count tabular-nums' }, [
      `Humans ${players.length}/${room.maxPlayers}`,
    ]),
    h('ul', { class: 'room-players' }, playerItems),
    isHost
      ? h(
          'button',
          {
            id: 'start-game-btn',
            class: 'btn btn-primary btn-block',
            type: 'button',
            disabled: !canStart,
            onClick: () => handlers.onStartGame?.(),
          },
          ['Start Game'],
        )
      : null,
    h(
      'button',
      {
        id: 'leave-room-btn',
        class: 'btn btn-secondary btn-block',
        type: 'button',
        onClick: () => handlers.onLeave?.(),
      },
      ['Leave Room'],
    ),
  ]);
}


function renderMapThumb(meta, extraClass = '') {
  const classes = `map-thumb ${meta.theme || 'theme-classic'} ${extraClass}`.trim();

  if (meta.random || !Array.isArray(meta.preview)) {
    return h('div', { class: `${classes} map-thumb-random`, 'aria-hidden': 'true' }, [
      h('span', { class: 'map-thumb-random-mark' }, ['?']),
    ]);
  }

  const cells = [];
  meta.preview.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const type = ch === '#' ? 'wall' : ch === 'b' ? 'block' : 'floor';
      cells.push(h('span', { key: `${x}-${y}`, class: `map-pix ${type}` }));
    });
  });

  return h('div', { class: classes, 'aria-hidden': 'true' }, cells);
}

function renderMapDescription(meta) {
  return h('p', { class: 'map-desc' }, [meta.description]);
}

function renderMapSelector(selectedMap, selectedMapId, isHost, handlers) {
  if (!isHost) {
    return h('div', { class: 'map-selector map-selector-readonly' }, [
      h('div', { class: 'map-selector-head' }, [
        h('span', { class: 'map-label' }, ['Map']),
        h('span', { class: 'map-readonly-tag' }, ['Host picks']),
      ]),
      h('div', { class: 'map-readonly-card' }, [
        renderMapThumb(selectedMap, 'map-thumb-readonly'),
        h('div', { class: 'map-readonly-info' }, [
          h('strong', { class: 'map-readonly-name' }, [selectedMap.name]),
          renderMapDescription(selectedMap),
        ]),
      ]),
    ]);
  }

  return h('div', { class: 'map-selector' }, [
    h('div', { class: 'map-selector-head' }, [
      h('span', { class: 'map-label' }, ['Map']),
      h('span', { class: 'map-selected-name' }, [selectedMap.name]),
    ]),
    h('div', { class: 'map-grid', role: 'group', 'aria-label': 'Map selection' }, [
      ...MAP_OPTIONS.map((option) =>
        h(
          'button',
          {
            key: `map-${option.id}`,
            type: 'button',
            'data-map-id': option.id,
            title: option.description,
            'aria-pressed': selectedMapId === option.id ? 'true' : 'false',
            class: `map-card ${selectedMapId === option.id ? 'active' : ''}`.trim(),
            onClick: () => handlers.onSetRoomMap?.(option.id),
          },
          [
            renderMapThumb(option, 'map-thumb-card'),
            h('span', { class: 'map-card-name' }, [option.name]),
          ],
        ),
      ),
    ]),
    renderMapDescription(selectedMap),
  ]);
}

function roomStateText(room, gameState) {
  const stateName = gameState?.state || room.state;

  if (stateName === 'waitCountdown') {
    return withSeconds('Waiting for players...', gameState?.waitTimeLeft);
  }
  if (stateName === 'startCountdown') {
    return withSeconds('Game starts in', gameState?.readyTimeLeft);
  }
  if (stateName === 'playing') {
    return 'Game in progress';
  }
  if ((room.mode || gameState?.mode) === 'coop') {
    return 'Ready to start vs AI Pigs';
  }
  return 'Waiting for players...';
}

function withSeconds(label, seconds) {
  return seconds === undefined || seconds === null ? label : `${label} ${seconds}s`;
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
