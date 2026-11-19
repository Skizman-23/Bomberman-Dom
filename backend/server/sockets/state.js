const RoomManager = require('../game/roomManager');

const roomManager = new RoomManager();
const players = new Map();
let nextPlayerId = 1;

function createPlayer(socket) {
  const player = {
    id: nextPlayerId++,
    nickname: null,
    roomId: null,
    team: null,
    isAI: false,
    socket,
  };

  socket.player = player;
  players.set(player.id, player);
  return player;
}

function removePlayer(player) {
  players.delete(player.id);
}

function getPlayerList() {
  return Array.from(players.values());
}

module.exports = {
  roomManager,
  createPlayer,
  removePlayer,
  getPlayerList,
};
