// Per-room game state and id generator

function newId(gs, prefix) {
  return `${prefix}-${gs.nextId++}`;
}

function initGameState(room) {
  const gs = {
    bombs: [],        // { id, ownerId, ownerTeam, x, y, px, py, vx, vy, range, timer }
    explosions: [],   // { id, x, y, remaining }
    powerUps: [],     // { id, x, y, type }
    nextId: 1,
    finished: false,
    winnerId: null,
    winningTeam: null,
    tickTimer: null,
  };
  room.gameState = gs;
  return gs;
}

module.exports = {
  newId,
  initGameState,
};
