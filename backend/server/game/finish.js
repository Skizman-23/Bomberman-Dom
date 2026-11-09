// Win/lose resolution for FFA, Co-Op (birds vs pigs), and 2v2 Team modes

const { stopTicking } = require('./ticking');

function livingPlayers(room) {
  return room.players.filter((p) => p.alive && !p.ghost && !p.eliminated);
}

function endMatch(room, winnerId, winningTeam, broadcast) {
  const gs = room.gameState;
  if (!gs || gs.finished) return;

  gs.finished = true;
  gs.winnerId = winnerId;
  gs.winningTeam = winningTeam;

  broadcast(room, {
    type: 'game_over',
    winnerId,
    winningTeam,
    mode: room.mode || 'ffa',
  });
  stopTicking(room);
}

function evaluateCoop(room) {
  const alivePigs = room.players.filter(
    (p) => p.team === 'pigs' && p.alive && !p.ghost && !p.eliminated,
  );
  const aliveHumans = room.players.filter(
    (p) => p.team === 'birds' && p.alive && !p.ghost && !p.eliminated,
  );

  // All pigs defeated -> Birds win together
  if (alivePigs.length === 0) {
    return { done: true, winnerId: null, winningTeam: 'birds' };
  }

  // No living humans left to survive or revive ghosts -> Pigs win
  if (aliveHumans.length === 0) {
    return { done: true, winnerId: null, winningTeam: 'pigs' };
  }

  return { done: false };
}

function evaluateTeam(room) {
  const alive = livingPlayers(room);
  const teams = new Set(alive.map((p) => p.team).filter(Boolean));

  if (teams.size > 1) return { done: false };
  if (teams.size === 1) {
    return { done: true, winnerId: null, winningTeam: [...teams][0] };
  }
  return { done: true, winnerId: null, winningTeam: null };
}

function evaluateFfa(room) {
  const alive = livingPlayers(room);
  if (alive.length > 1) return { done: false };
  return {
    done: true,
    winnerId: alive.length === 1 ? alive[0].id : null,
    winningTeam: null,
  };
}

function evaluateMatch(room) {
  if (room.mode === 'coop') return evaluateCoop(room);
  if (room.mode === 'team') return evaluateTeam(room);
  return evaluateFfa(room);
}

// Early ending called when a human leaves a running match
function finishGame(room, broadcast) {
  const gs = room.gameState;
  if (!gs || gs.finished) return;

  const result = evaluateMatch(room);
  if (result.done) {
    endMatch(room, result.winnerId, result.winningTeam, broadcast);
    return;
  }

  // In FFA/team if fewer than 2 total human players remain, wrap up
  const humans = room.players.filter((p) => !p.isAI);
  if (humans.length === 0) {
    endMatch(room, null, room.mode === 'coop' ? 'pigs' : null, broadcast);
  }
}

// Normal victory check after blasts, detonations, or leaves
function checkWinner(room, broadcast) {
  const gs = room.gameState;
  if (!gs || gs.finished) return;

  const result = evaluateMatch(room);
  if (!result.done) return;

  endMatch(room, result.winnerId, result.winningTeam, broadcast);
}

module.exports = {
  finishGame,
  checkWinner,
  evaluateMatch,
  livingPlayers,
};
