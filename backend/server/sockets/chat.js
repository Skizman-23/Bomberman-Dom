const { send, broadcast, broadcastToRoom } = require('./broadcast');

const MAX_MESSAGE_LENGTH = 200;
const CHAT_DELAY_MS = 300;

function chatTooFast(player) {
  const now = Date.now();
  if (now - (player.lastChatAt || 0) < CHAT_DELAY_MS) return true;
  player.lastChatAt = now;
  return false;
}

function validateMessage(message) {
  if (typeof message !== 'string') {
    return { success: false, message: 'Invalid message' };
  }

  const cleanMessage = message.trim();
  if (cleanMessage === '') {
    return { success: false, message: 'Message cannot be empty' };
  }

  if (cleanMessage.length > MAX_MESSAGE_LENGTH) {
    return {
      success: false,
      message: `Message must be at most ${MAX_MESSAGE_LENGTH} characters`,
    };
  }

  return { success: true, message: cleanMessage };
}

function chat(socket, player, roomManager, message) {
  if (!player.nickname) {
    send(socket, { type: 'error', message: 'Set a nickname first' });
    return;
  }

  if (!player.roomId) {
    send(socket, { type: 'error', message: 'Join a room to chat' });
    return;
  }

  const room = roomManager.getRoom(player.roomId);
  if (!room) {
    send(socket, { type: 'error', message: 'Room not found' });
    return;
  }

  if (room.state !== 'playing') {
    send(socket, { type: 'error', message: 'Chat unlocks when the game starts' });
    return;
  }

  const result = validateMessage(message);
  if (!result.success) {
    send(socket, { type: 'error', message: result.message });
    return;
  }

  if (chatTooFast(player)) {
    send(socket, { type: 'error', message: 'You are sending messages too fast' });
    return;
  }

  broadcastToRoom(room, {
    type: 'chat',
    playerId: player.id,
    nickname: player.nickname,
    message: result.message,
  });
}

function globalChat(socket, player, wss, message) {
  if (!player.nickname) {
    send(socket, { type: 'error', message: 'Set a nickname first' });
    return;
  }

  const result = validateMessage(message);
  if (!result.success) {
    send(socket, { type: 'error', message: result.message });
    return;
  }

  if (chatTooFast(player)) {
    send(socket, { type: 'error', message: 'You are sending messages too fast' });
    return;
  }

  broadcast(wss, {
    type: 'global_chat',
    playerId: player.id,
    nickname: player.nickname,
    message: result.message,
  });
}

module.exports = {
  chat,
  globalChat,
};
