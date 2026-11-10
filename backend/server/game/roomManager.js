const Room = require('./room');

const MAX_ROOMS = 100;

class RoomManager {
  constructor() {
    this.rooms = new Map();
  }

  createRoom({ mode, pigCount, aiDifficulty, mapId } = {}) {
    if (this.rooms.size >= MAX_ROOMS) {
      return null;
    }

    const id = this.nextId();
    const room = new Room();

    room.id = id;
    room.name = `Room ${id}`;
    if (mode) room.setMode(mode);
    if (pigCount !== undefined) room.setPigCount(pigCount);
    if (aiDifficulty !== undefined) room.setAiDifficulty(aiDifficulty);
    if (mapId !== undefined) room.setMap(mapId);

    this.rooms.set(id, room);
    return room;
  }

  nextId() {
    let id = 1;
    while (this.rooms.has(id)) {
      id += 1;
    }
    return id;
  }

  getRoom(roomId) {
    return this.rooms.get(Number(roomId)) || null;
  }

  removeRoom(roomId) {
    return this.rooms.delete(Number(roomId));
  }

  getRoomList() {
    return Array.from(this.rooms.values(), (room) => room.getPublicInfo());
  }
}

module.exports = RoomManager;
