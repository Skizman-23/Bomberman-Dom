const { checkNickname } = require('./nickname');
const { send } = require('./broadcast');
const { chat, globalChat } = require('./chat');
const {
  createRoom,
  setRoomConfig,
  setRoomMap,
  startGameNow,
  rematchGame,
  joinRoom,
  leaveRoom,
} = require('./rooms');
const { move } = require('./movement');
const { placeBomb, detonateBomb } = require('./bombs');
const { roomManager, getPlayerList } = require('./state');

function requireNickname(socket, player) {
  if (player.nickname) return true;
  send(socket, { type: 'error', message: 'Set a nickname first' });
  return false;
}

function handleJoin(socket, msg) {
  const player = socket.player;
  if (player.nickname) return;

  const result = checkNickname(getPlayerList(), player, msg.nickname);
  if (!result.success) {
    send(socket, { type: 'error', message: result.message });
    return;
  }

  player.nickname = result.nickname;
  console.log(`${player.nickname} joined the lobby`);

  send(socket, {
    type: 'joined',
    playerId: player.id,
    nickname: player.nickname,
  });
}

function handleMessage(socket, wss, msg) {
  const player = socket.player;

  switch (msg.type) {
    case 'join':
      handleJoin(socket, msg);
      return;

    case 'create_room':
      if (!requireNickname(socket, player)) return;
      createRoom(socket, wss, player, roomManager, {
        mode: msg.mode,
        pigCount: msg.pigCount,
        aiDifficulty: msg.aiDifficulty,
        mapId: msg.mapId,
      });
      return;

    case 'set_room_config':
      if (!requireNickname(socket, player)) return;
      setRoomConfig(socket, wss, player, roomManager, msg);
      return;

    case 'set_map':
      if (!requireNickname(socket, player)) return;
      setRoomMap(socket, wss, player, roomManager, msg.mapId);
      return;

    case 'start_game':
      if (!requireNickname(socket, player)) return;
      startGameNow(socket, wss, player, roomManager);
      return;

    case 'rematch':
      if (!requireNickname(socket, player)) return;
      rematchGame(socket, wss, player, roomManager);
      return;

    case 'join_room':
      if (!requireNickname(socket, player)) return;
      joinRoom(socket, wss, player, roomManager, msg.roomId);
      return;

    case 'leave_room':
      leaveRoom(socket, wss, player, roomManager);
      return;

    case 'chat':
      chat(socket, player, roomManager, msg.message);
      return;

    case 'global_chat':
      globalChat(socket, player, wss, msg.message);
      return;

    case 'move':
      move(player, roomManager, msg);
      return;

    case 'place_bomb':
      placeBomb(socket, player, roomManager);
      return;

    case 'detonate_bomb':
      detonateBomb(socket, player, roomManager);
      return;
  }
}

module.exports = {
  handleMessage,
};
