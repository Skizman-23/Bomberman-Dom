// Bomb placement & manual detonation: client asks, server decides

const { send, broadcastToRoom } = require('./broadcast');
const { tileOf } = require('../game/grid');
const { BOMB_TIMER, TILE_SIZE } = require('../game/config');
const { newId } = require('../game/gameState');
const { detonate } = require('../game/detonation');
const { checkWinner } = require('../game/finish');

function roomFor(socket, player, roomManager) {
  if (!player.nickname) {
    send(socket, { type: 'error', message: 'Set a nickname first' });
    return null;
  }

  if (!player.roomId) {
    send(socket, { type: 'error', message: 'Join a room first' });
    return null;
  }

  const room = roomManager.getRoom(player.roomId);
  if (!room) {
    send(socket, { type: 'error', message: 'Room not found' });
    return null;
  }

  return room;
}

// Reusable helper shared by both human placeBomb() and AI pigs
function createBomb(room, player, broadcast = broadcastToRoom) {
  if (!room || room.state !== 'playing' || !room.map || !room.gameState) return null;
  if (!player.alive || player.ghost || player.eliminated) return null;

  const gs = room.gameState;
  const tile = tileOf(player);

  if (
    !room.map.isInsideMap(tile.x, tile.y) ||
    room.map.isWall(tile.x, tile.y) ||
    room.map.isBlock(tile.x, tile.y)
  ) {
    return null;
  }

  if (gs.bombs.some((b) => b.x === tile.x && b.y === tile.y)) {
    return null;
  }

  const liveCount = gs.bombs.filter((b) => b.ownerId === player.id).length;
  if (liveCount >= player.bombs) {
    return null;
  }

  const bomb = {
    id: newId(gs, 'bomb'),
    ownerId: player.id,
    ownerTeam: player.team || null,
    x: tile.x,
    y: tile.y,
    px: tile.x * TILE_SIZE,
    py: tile.y * TILE_SIZE,
    vx: 0,
    vy: 0,
    range: player.flameRange,
    timer: BOMB_TIMER,
  };

  gs.bombs.push(bomb);

  broadcast(room, {
    type: 'place_bomb',
    bombId: bomb.id,
    playerId: player.id,
    x: tile.x,
    y: tile.y,
    px: bomb.px,
    py: bomb.py,
    range: bomb.range,
    timer: BOMB_TIMER,
  });

  return bomb;
}

function placeBomb(socket, player, roomManager) {
  const room = roomFor(socket, player, roomManager);
  if (!room) return;
  createBomb(room, player, broadcastToRoom);
}

// Manually detonate the player's oldest live bomb when they own the detonator power-up
function detonateBomb(socket, player, roomManager) {
  const room = roomFor(socket, player, roomManager);
  if (!room) return;
  if (room.state !== 'playing' || !room.map || !room.gameState) return;
  if (!player.alive || player.ghost || player.eliminated) return;
  if (!player.detonator) return;

  const gs = room.gameState;
  const bombIndex = gs.bombs.findIndex((b) => b.ownerId === player.id);
  if (bombIndex === -1) return;

  const [bomb] = gs.bombs.splice(bombIndex, 1);
  detonate(room, bomb, broadcastToRoom);
  checkWinner(room, broadcastToRoom);
}

module.exports = {
  createBomb,
  placeBomb,
  detonateBomb,
};
