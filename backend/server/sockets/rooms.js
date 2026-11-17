const { send, broadcast, broadcastToRoom } = require('./broadcast');
const { joinLobby } = require('./lobby');
const { getPlayerList } = require('./state');
const { startTicking } = require('../game/gameLoop');
const { finishGame } = require('../game/finish');
const { playerStats } = require('../game/playerStats');

function getRoomPlayers(room) {
  return room.humanPlayers.map((player) => ({
    id: player.id,
    nickname: player.nickname,
    team: player.team || null,
    isAI: false,
  }));
}

function getRoomJoined(room, isHost) {
  return {
    type: 'room_joined',
    isHost,
    room: room.getPublicInfo(),
    playersList: getRoomPlayers(room),
    gameState: room.getState(),
  };
}

function broadcastRooms(wss, roomManager) {
  broadcast(wss, {
    type: 'rooms_list',
    rooms: roomManager.getRoomList(),
  });
}

function broadcastRoomState(room) {
  broadcastToRoom(room, {
    type: 'room_state',
    room: room.getPublicInfo(),
    players: getRoomPlayers(room),
    gameState: room.getState(),
  });
}

function isAlreadyInRoom(socket, player) {
  if (!player.roomId) return false;
  send(socket, { type: 'error', message: 'You are already in a room' });
  return true;
}

function wireRoomCallbacks(room) {
  room.onStateChange = () => broadcastRoomState(room);

  room.onGameStart = () => {
    startTicking(room, broadcastToRoom);

    broadcastToRoom(room, {
      type: 'start',
      mode: room.mode,
      pigCount: room.pigCount,
      aiDifficulty: room.aiDifficulty,
      maxPlayers: room.maxPlayers,
      mapId: room.map.mapId,
      mapTheme: room.map.theme,
      mapName: room.map.name,
      players: room.players.map((p) => ({
        id: p.id,
        nickname: p.nickname,
        x: p.x,
        y: p.y,
        ...playerStats(p),
      })),
      map: room.map.tiles,
    });
  };
}

function createRoom(socket, wss, player, roomManager, options = {}) {
  if (isAlreadyInRoom(socket, player)) return;

  const room = roomManager.createRoom({
    mode: options.mode,
    pigCount: options.pigCount,
    aiDifficulty: options.aiDifficulty,
    mapId: options.mapId,
  });

  if (!room) {
    send(socket, { type: 'error', message: 'Server is full, try again later' });
    return;
  }

  wireRoomCallbacks(room);

  room.addPlayer(player);
  player.roomId = room.id;

  send(socket, getRoomJoined(room, true));
  broadcastRooms(wss, roomManager);
}

function setRoomConfig(socket, wss, player, roomManager, msg) {
  const room = player.roomId ? roomManager.getRoom(player.roomId) : null;
  if (!room) {
    send(socket, { type: 'error', message: 'Room not found' });
    return;
  }

  if (room.hostId !== player.id) {
    send(socket, { type: 'error', message: 'Only the host can change room settings' });
    return;
  }

  if (room.state === 'playing') {
    send(socket, { type: 'error', message: 'Cannot change settings while playing' });
    return;
  }

  if (msg.mode !== undefined) {
    room.setMode(msg.mode);
  }
  if (msg.pigCount !== undefined) {
    room.setPigCount(msg.pigCount);
  }
  if (msg.aiDifficulty !== undefined) {
    room.setAiDifficulty(msg.aiDifficulty);
  }

  broadcastRoomState(room);
  broadcastRooms(wss, roomManager);
}

function setRoomMap(socket, wss, player, roomManager, mapId) {
  const room = player.roomId ? roomManager.getRoom(player.roomId) : null;
  if (!room) {
    send(socket, { type: 'error', message: 'Room not found' });
    return;
  }

  if (room.hostId !== player.id) {
    send(socket, { type: 'error', message: 'Only the host can change the map' });
    return;
  }

  if (room.state === 'playing') {
    send(socket, { type: 'error', message: 'Cannot change the map while playing' });
    return;
  }

  if (!room.setMap(mapId)) {
    send(socket, { type: 'error', message: 'Unknown map' });
    return;
  }

  broadcastRoomState(room);
  broadcastRooms(wss, roomManager);
}

function startGameNow(socket, wss, player, roomManager) {
  const room = player.roomId ? roomManager.getRoom(player.roomId) : null;
  if (!room) {
    send(socket, { type: 'error', message: 'Room not found' });
    return;
  }

  if (room.hostId !== player.id) {
    send(socket, { type: 'error', message: 'Only the host can start the game' });
    return;
  }

  if (!room.startNow()) {
    send(socket, {
      type: 'error',
      message: room.mode === 'coop'
        ? 'Need at least 1 player to start Co-Op'
        : 'Need at least 2 players to start',
    });
    return;
  }

  broadcastRooms(wss, roomManager);
}

function rematchGame(socket, wss, player, roomManager) {
  const room = player.roomId ? roomManager.getRoom(player.roomId) : null;
  if (!room) {
    send(socket, { type: 'error', message: 'Room not found' });
    return;
  }

  if (room.state === 'playing' && (!room.gameState || !room.gameState.finished)) {
    send(socket, { type: 'error', message: 'Match is still running' });
    return;
  }

  if (!room.rematch()) {
    broadcastRoomState(room);
    broadcastRooms(wss, roomManager);
    send(socket, { type: 'error', message: 'Waiting for more players to rematch' });
    return;
  }

  broadcastRooms(wss, roomManager);
}

function joinRoom(socket, wss, player, roomManager, roomId) {
  if (isAlreadyInRoom(socket, player)) return;

  const nicknameCheck = joinLobby(getPlayerList(), player, player.nickname);
  const room = roomManager.getRoom(roomId);

  if (!room) {
    send(socket, { type: 'error', message: 'Room not found' });
    return;
  }

  if (!room.canJoin()) {
    send(socket, {
      type: 'error',
      message: room.isFull() ? `${room.name} is full` : 'Game already started',
    });
    return;
  }

  if (!nicknameCheck.success) {
    send(socket, { type: 'error', message: nicknameCheck.message });
    return;
  }

  if (!room.addPlayer(player)) {
    send(socket, { type: 'error', message: 'Could not join the room' });
    return;
  }

  player.roomId = room.id;

  console.log(`${player.nickname} joined ${room.name}`);

  send(socket, getRoomJoined(room, false));
  broadcastRoomState(room);
  broadcastRooms(wss, roomManager);
}

function removeFromRoom(wss, player, roomManager) {
  const room = player.roomId ? roomManager.getRoom(player.roomId) : null;
  player.roomId = null;

  if (!room) return null;

  const roomName = room.name;
  const wasPlaying = room.state === 'playing';
  room.removePlayer(player.id);

  if (wasPlaying && !room.isEmpty()) {
    broadcastToRoom(room, { type: 'player_left', playerId: player.id });
    finishGame(room, broadcastToRoom);
  }

  if (room.isEmpty()) {
    roomManager.removeRoom(room.id);
    console.log(`${roomName} removed - no players left`);
  } else {
    broadcastRoomState(room);
  }

  broadcastRooms(wss, roomManager);
  return roomName;
}

function leaveRoom(socket, wss, player, roomManager) {
  removeFromRoom(wss, player, roomManager);
  send(socket, { type: 'left_room' });
}

module.exports = {
  createRoom,
  setRoomConfig,
  setRoomMap,
  startGameNow,
  rematchGame,
  joinRoom,
  leaveRoom,
  removeFromRoom,
  broadcastRooms,
};
