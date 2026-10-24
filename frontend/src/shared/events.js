// Client message types sent to backend/server/sockets/handlers.js
export const CLIENT_EVENTS = {
  JOIN: 'join',
  CREATE_ROOM: 'create_room',
  SET_ROOM_CONFIG: 'set_room_config',
  SET_MAP: 'set_map',
  START_GAME: 'start_game',
  REMATCH: 'rematch',
  JOIN_ROOM: 'join_room',
  LEAVE_ROOM: 'leave_room',
  CHAT: 'chat',
  GLOBAL_CHAT: 'global_chat',
  MOVE: 'move',
  PLACE_BOMB: 'place_bomb',
  DETONATE_BOMB: 'detonate_bomb',
};

// Server message types received from backend broadcasts
export const SERVER_EVENTS = {
  JOINED: 'joined',
  ERROR: 'error',
  ROOMS_LIST: 'rooms_list',
  ROOM_STATE: 'room_state',
  ROOM_JOINED: 'room_joined',
  LEFT_ROOM: 'left_room',
  START: 'start',
  CHAT: 'chat',
  GLOBAL_CHAT: 'global_chat',
  PLAYER_MOVED: 'player_moved',
  PLAYER_LEFT: 'player_left',
  PLACE_BOMB: 'place_bomb',
  BOMB_MOVED: 'bomb_moved',
  EXPLOSION: 'explosion',
  BLOCK_DESTROYED: 'block_destroyed',
  POWERUP_SPAWN: 'powerup_spawn',
  POWERUP_COLLECTED: 'powerup_collected',
  PLAYER_HIT: 'player_hit',
  PLAYER_REVIVED: 'player_revived',
  PLAYER_ELIMINATED: 'player_eliminated',
  PLAYER_STATS: 'player_stats',
  GAME_OVER: 'game_over',
};

// Connection lifecycle handled inside WebSocketClient
export const CONNECTION_EVENTS = {
  OPEN: 'open',
  CLOSE: 'close',
};
