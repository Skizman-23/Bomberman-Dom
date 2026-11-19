const WebSocket = require('ws');

function send(socket, message) {
  if (!socket || socket.readyState !== WebSocket.OPEN) return;
  socket.send(JSON.stringify(message));
}

function broadcast(wss, message) {
  wss.clients.forEach((client) => {
    send(client, message);
  });
}

function broadcastToRoom(room, message) {
  room.players.forEach((player) => {
    if (player.socket) send(player.socket, message);
  });
}

module.exports = {
  send,
  broadcast,
  broadcastToRoom,
};
