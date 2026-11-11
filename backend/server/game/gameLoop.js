// One authoritative tick of the game loop

const ticking = require('./ticking');
const { advanceBombs, detonate } = require('./detonation');
const { advanceSlidingBombs } = require('./bombsPhysics');
const { advanceExplosions } = require('./explosions');
const { collectPowerUps, advanceTimedPowerUps } = require('./powerUps');
const { advanceInvulnerability, checkGhostRevives } = require('./ghosts');
const { updateAI } = require('./ai');
const { checkWinner } = require('./finish');

function tick(room, broadcast) {
  const gs = room.gameState;
  if (!gs || !room.map || gs.finished) return;

  advanceInvulnerability(room);
  advanceSlidingBombs(room, broadcast);

  const detonated = advanceBombs(gs);
  detonated.forEach((bomb) => detonate(room, bomb, broadcast));

  advanceExplosions(gs);
  collectPowerUps(room, broadcast);
  advanceTimedPowerUps(room, broadcast);
  checkGhostRevives(room, broadcast);
  updateAI(room, broadcast);

  if (detonated.length) {
    checkWinner(room, broadcast);
  }
}

function startTicking(room, broadcast) {
  ticking.startTicking(room, () => tick(room, broadcast));
}

module.exports = {
  tick,
  startTicking,
  stopTicking: ticking.stopTicking,
};
