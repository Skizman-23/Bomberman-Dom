// Owns the room's interval; the tick body is passed in to avoid a require cycle

const { TICK_MS } = require('./config');

function startTicking(room, onTick) {
  const gs = room.gameState;
  if (!gs || gs.tickTimer) return;

  gs.tickTimer = setInterval(onTick, TICK_MS);
}

function stopTicking(room) {
  const gs = room.gameState;
  if (!gs) return;

  clearInterval(gs.tickTimer);
  gs.tickTimer = null;
}

module.exports = {
  startTicking,
  stopTicking,
};
