// Flames are visuals only; damage is resolved in detonation.js

const { TICK_MS } = require('./config');

function advanceExplosions(gs) {
  gs.explosions.forEach((explosion) => {
    explosion.remaining -= TICK_MS;
  });

  gs.explosions = gs.explosions.filter((explosion) => explosion.remaining > 0);
}

module.exports = {
  advanceExplosions,
};
