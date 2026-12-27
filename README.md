# Bomberman Birds

> **Live demo:** coming soon

## Authors

- [Elmehdi Rezoug (@zoro-craft)](https://github.com/zoro-craft)
- [Mohammed Sarar (@meedsr07)](https://github.com/meedsr07)
- [Aymane Bouzerda (@bouzerda0)](https://github.com/bouzerda0)
- [Houssam Alhyane (@Houssam-Alhyane)](https://github.com/Houssam-Alhyane)

A real-time **multiplayer Bomberman** game with an Angry Birds flavour that runs
in the browser and renders every entity as a DOM element — no game engine, no
canvas, and no build step.

The frontend is plain ES modules powered by a small hand-written virtual-DOM
toolkit. The backend is a Node.js server that both serves the static frontend
and runs the authoritative WebSocket game server: it owns the map, validates
every move, places bombs, resolves explosions and power-ups, runs the AI Pigs,
and decides who wins. Clients only send input intents and draw what the server
tells them.

## Features

- **Three game modes**
  - **Free-For-All (FFA)** — 2–4 birds, last one standing wins.
  - **Co-Op vs AI Pigs** — 1–3 birds team up against 1–3 server-controlled AI
    Pigs. The host can start solo at any time, choose the pig count, and pick an
    Easy / Medium / Hard AI difficulty.
  - **2v2 Teams** — Red Birds vs Blue Birds. Teammate bombs cannot hurt you
    (your own bombs still can).
- **Five themed maps + Random** — Green Meadows (classic checkerboard), Piggy
  Fortress (castle ring with a crate vault), Crossroads Canyon, Ice Arena, and
  Bamboo Maze. Each map defines its own walls, crate density, spawn-safe zones,
  and visual theme. Choosing *Random* picks a concrete map when the match
  starts. Maps are guaranteed connected with clear spawn pads.
- **All 8 power-ups** — extra bomb, flame range, speed, Bomb Push (kick a bomb
  so it slides), Bomb Pass, Block Pass, Detonator (remote-trigger bombs), and
  1-Up heart. Stackable stats respect server-side ceilings.
- **Timed pass abilities** — Bomb Pass and Block Pass last **10 seconds**, and
  stay active if you are still overlapping a bomb or crate when the timer ends
  until you move clear.
- **Bomb pushing & chain reactions** — bombs pushed with Bomb Push slide across
  tiles with smooth client interpolation and stop at walls, crates, players,
  other bombs, or the board edge. Detonating a bomb chain-detonates any live bomb
  caught in its blast in the same tick.
- **Ghost form & revives** — losing your last heart turns you into a Ghost and
  drops one of your collected power-ups (or a random one) on the nearest free
  tile. Ghosts can move through crates and bombs (never stone walls), cannot
  place bombs, detonate, or collect power-ups, and revive with 1 heart when they
  touch a living ally (or any living Bird in FFA). A Ghost caught in a blast is
  permanently eliminated. Hits grant brief invulnerability frames.
- **Smart AI Pigs** — server-side AI with chain-reaction-aware danger maps,
  time-aware escape BFS, crate and Bird targeting, power-up hunting, safe
  Detonator usage, ghost allies seeking revival, and three distinct difficulty
  profiles.
- **Server-authoritative gameplay** — movement, collisions, bombs, explosions,
  damage, pickups, revives, and winners are all decided on the server, so
  clients cannot cheat by teleporting, spamming bombs, or faking power-ups.
- **Custom virtual-DOM mini-framework** (`frontend/framework`) with `h()`,
  `render()`, `patch()` (keyed children and SVG support), and a reactive `State`.
- **UI & feedback** — responsive Angry Birds-style lobby and board, themed map
  thumbnails and board skins, live HUD with per-player lives/teams and local
  power-up/ability timers, countdowns, Game Over screen with rematch, and
  Web Audio synthesized sound effects with a persisted mute toggle.
- **Mobile & fullscreen support** — touch D-pad plus Bomb and Detonate buttons,
  a board auto-scaled to fit landscape phones, fullscreen and orientation-lock
  controls, and a portrait "Rotate Your Phone" overlay in matches. A "How to
  Play" modal documents controls, modes, power-ups, and ghost rules.
- **Chat** — room chat (unlocks when the match starts) and a global chat available
  from the lobby and nickname screens, with server-side length and rate limits.
- **Resilient connections** — ping/pong heartbeat drops dead sockets; a player
  leaving a running match updates the room (and finishes the match when needed);
  hosts can rematch; the server caps rooms at 100.

## Tech Stack

| Layer     | Technology                                                          |
| --------- | ------------------------------------------------------------------- |
| Frontend  | Vanilla JavaScript (ES modules), custom mini VDOM, plain CSS        |
| Audio     | Web Audio API (synthesized SFX, no audio files)                     |
| Backend   | Node.js, [`ws`](https://github.com/websockets/ws) WebSockets         |
| Transport | JSON messages over a WebSocket on the same origin as the page       |
| Tests     | Node.js built-in test runner (`node --test`)                        |

No bundler, transpiler, or framework dependencies are used on the frontend.

## Project Structure

```
bomberman-birds/
├── Dockerfile                   # production image (Node.js server + static frontend)
├── docker-compose.yml           # one-command local container
├── .dockerignore
├── package.json                 # start / test scripts
└── backend/
│   ├── server/
│   │   ├── server.js            # HTTP static server + WebSocket server
│   │   ├── game/                # authoritative game logic
│   │   │   ├── config.js        # tunable rules (modes, caps, timers, AI profiles)
│   │   │   ├── maps.js          # five map definitions + random selection
│   │   │   ├── map.js           # map generation + collision checks
│   │   │   ├── grid.js          # tile/occupancy/blast coverage helpers
│   │   │   ├── gameState.js     # per-room state + id generator
│   │   │   ├── gameLoop.js      # one tick: invuln → sliding bombs → blasts → pickups → ghosts → AI → winner
│   │   │   ├── ticking.js       # drives each room's fixed-rate interval
│   │   │   ├── detonation.js    # fuse, chain reactions, damage, death drops, friendly fire
│   │   │   ├── bombsPhysics.js  # bomb pushing and sliding movement
│   │   │   ├── explosions.js    # flame lifetime
│   │   │   ├── powerUps.js      # pickups + timed pass ability expiry
│   │   │   ├── playerStats.js   # stats, power-up effects/caps, drop recompute, snapshot
│   │   │   ├── ghosts.js        # invulnerability frames + ghost revive checks
│   │   │   ├── ai.js            # AI Pig danger map, pathing, targeting, difficulty
│   │   │   ├── finish.js        # FFA / Co-Op / Team win resolution
│   │   │   ├── room.js          # room lifecycle, modes, teams, timers, map setup
│   │   │   └── roomManager.js   # room registry (capped at 100)
│   │   └── sockets/             # message handling
│   │       ├── connection.js    # per-socket setup + teardown
│   │       ├── message.js       # safe JSON parsing of incoming frames
│   │       ├── handlers.js      # routes each client message type
│   │       ├── state.js         # connected players
│   │       ├── rooms.js         # create/join/leave/configure/start/rematch
│   │       ├── nickname.js      # nickname format rules
│   │       ├── lobby.js         # nickname uniqueness when joining a room
│   │       ├── movement.js      # move validation, corner assist, bomb push
│   │       ├── bombs.js         # bomb placement validation + manual detonation
│   │       ├── chat.js          # room + global chat validation/rate limiting
│   │       ├── broadcast.js     # send / broadcast / broadcastToRoom
│   │       └── heartbeat.js     # ping/pong keep-alive, terminates dead sockets
│   └── tests/
│       ├── gameRules.test.js    # rules, power-ups, ghosts, AI, movement
│       └── maps.test.js         # map registry, spawn safety, AI navigation
└── frontend/
    ├── index.html
    ├── manifest.json            # PWA manifest (landscape fullscreen)
    ├── favicon.svg
    ├── assets/sprites/          # bird + pig + bomb PNG sprites
    ├── main.js                  # wires screens, network, engine, audio, mobile/fullscreen
    ├── framework/src/           # mini VDOM: h / render / patch / State
    ├── src/
    │   ├── engine/              # GameEngine, GameLoop, GameState, Renderer, Performance
    │   ├── gameplay/            # Bomb, BombManager, Explosion, PowerUp
    │   ├── world/
    │   │   ├── map/             # tile constants re-export
    │   │   └── player/          # Player, PlayerManager, keyboard+touch input
    │   ├── network/             # WebSocketClient, Lobby, Rooms, Chat
    │   ├── ui/                  # screens, HUD, Game Over, mobile layout + components/
    │   └── shared/              # constants, events, maps, audio, fullscreen
    └── styles/                  # reset.css, lobby.css, game.css, footer.css, mobile.css
```

## Getting Started

Requirements: **Node.js** (for the server and tests), or **Docker** to run the
prebuilt container. The server serves the frontend itself — one process on one
port.

### 1. Install backend dependencies

```bash
cd backend
npm install        # installs ws
```

### 2. Start the server

From the repository root:

```bash
npm start          # → http://localhost:3000 and ws://localhost:3000
```

or from the backend directory:

```bash
cd backend
npm start
```

Open **http://localhost:3000** in two or more browser tabs/windows (use one
private window to be a second player), enter a nickname, and host or join a
room. Set `PORT` to run on a different port (e.g. `PORT=8080 npm start`).

The client connects to the WebSocket on the same origin as the page
(`ws://` or `wss://` matching the page protocol). To point it at a different
backend, append `?ws=ws://host:port` to the page URL, e.g.
`http://localhost:3000/?ws=ws://192.168.1.20:8080`.

### Run the tests

After installing backend dependencies:

```bash
npm test           # node --test backend/tests/*.test.js
```

The suite covers collision and pass rules, all power-ups and ceilings, bomb
pushing, chain reactions, ghosts/revives/friendly fire, mode victory checks,
AI safety and difficulty, movement corner-assist, and map validity/connectivity
plus AI navigation on all five maps.

### Run with Docker

Build the production image from the repository root:

```bash
docker build -t bomberman-birds .
docker run --rm -p 3000:3000 bomberman-birds
```

Or use Docker Compose (set `HOST_PORT` to change the published port):

```bash
docker compose up --build       # → http://localhost:3000
HOST_PORT=8080 docker compose up --build
```

The image installs only production backend dependencies, runs as the non-root
`node` user, serves the frontend and WebSocket server from the same port, and
includes a healthcheck against `/`. The client automatically uses the same
origin for WebSocket connections, so it works behind the published port
without `?ws=`.

## How to Play

| Action              | Keyboard                 | Touch                     |
| ------------------- | ------------------------ | ------------------------- |
| Move                | Arrow keys or `WASD`     | On-screen D-pad           |
| Place a bomb        | `Space`                  | Bomb button               |
| Remote detonate     | `E` or `Shift`           | Detonate button (with power-up) |
| Toggle sound        | Mute button in HUD       | Mute button in HUD        |
| Chat / Leave / Help | HUD buttons              | HUD buttons               |

- **FFA** needs 2–4 players; a room waits 20s for more players, then a 10s
  countdown starts the match (a full room skips the 20s wait).
- **Co-Op** can be started solo by the host; pick 1–3 AI Pigs and a difficulty
  (Easy / Medium / Hard).
- **2v2 Teams** splits humans into Red and Blue teams; teammate blasts are
  harmless to you, but your own bombs still hurt.
- Stand in a blast and you lose a heart. At 0 hearts you become a Ghost, drop a
  power-up, and must touch a living ally (or any living player in FFA) to revive
  with 1 heart. A Ghost hit by another blast is permanently out.
- Survive and complete your mode's goal: last bird standing in FFA, all Pigs
  defeated in Co-Op, or the last team with living players in 2v2.
- Use **Play Again** on Game Over to rematch with the same room.

## Rules & Tuning

All rules live in `backend/server/game/config.js`:

| Rule                        | Value                              |
| --------------------------- | ---------------------------------- |
| Board                       | 15 × 13 tiles                      |
| Tile size / Player size     | 50 px / 36 px                      |
| Starting lives              | 3                                  |
| Starting stats              | 1 bomb, range 1, speed 3           |
| Bomb fuse                   | 3000 ms                            |
| Flame lifetime              | 500 ms                             |
| Block drop chance           | 35 %                               |
| Power-ups                   | `bomb`, `flame`, `speed`, `bombPush`, `bombPass`, `blockPass`, `detonator`, `oneUp` |
| Caps (bombs / range / speed / lives) | 8 / 10 / 6 / 5              |
| Invulnerability after a hit | 1500 ms                            |
| Revived ghost lives         | 1 heart                            |
| Timed pass abilities        | 10 000 ms (lingers until clear)    |
| Push / Ghost speeds         | 5 px / 3 px per tick               |
| Room wait / ready timers    | 20 s / 10 s                        |
| Max players                 | 4                                  |
| Co-Op AI Pigs               | 1–3 (capped so total entities ≤ 4) |
| Room cap                    | 100 rooms                          |
| Chat                        | 200 chars, 300 ms rate limit       |

Each map defines a solid wall border, its own indestructible wall layout,
destructible crate density/rules, and spawn-safe zones. Classic uses a 15 × 13
checkerboard pillar layout with 50 % crate scattering; the other maps provide
their own maze layouts and themes (`classic`, `fortress`, `canyon`, `ice`,
`bamboo`, plus `random` which resolves to a concrete map at match start).

## Architecture

The design is **server-authoritative**. The client is a display + input device:

```
Browser (A)                Node.js server                 Browser (B)
  input ──► move / place_bomb / detonate_bomb ──► validate against map
                                                   update authoritative state
  render ◄── player_moved / explosion / player_hit / player_revived … ──► render
                                                   decide winner ──► game_over
```

- **`GameEngine`** (`frontend/src/engine/Game.js`) runs a fixed 60 Hz loop,
  renders the board, and forwards input intents to the server. It never mutates
  game-affecting state on its own; authoritative updates arrive over WebSocket
  (including stats, ghosts, power-ups, sliding bombs, and winner/team result).
- **`GameLoop`** accumulates real time and runs fixed-step updates so movement is
  smooth and frame-rate independent. **`GameScreen`** switches board/screen
  theme classes per map, and **`Renderer`** builds the board from the mini VDOM
  with cached tile nodes, sprite PNGs (with inline SVG fallback), interpolated
  player and sliding-bomb positions via `translate3d`, and blast screen shake.
- **`BombManager`** applies remote server events (bombs, explosions, block
  drops, pickups, hits, revives, eliminations, stats, game over), plays sound
  effects, and triggers board shake.
- **`main.js`** wires the WebSocket client, nickname/lobby/room flows, engine,
  HUD, chat boxes, audio, How to Play modal, fullscreen controls, touch D-pad,
  and responsive mobile layout.
- On the server, `Room` owns the match mode, teams, map choice, timers, and
  lifecycle (`waiting → waitCountdown → startCountdown → playing`). The game
  tick (`gameLoop.js`) runs: invulnerability countdown → sliding bomb advance →
  bomb fuses/detonation (with chain reactions) → flame lifetime → power-up
  collection → timed pass ability expiry → ghost revive checks → AI Pig update →
  winner check.
- **AI Pigs** (`backend/server/game/ai.js`) build a danger map that accounts for
  active flames, bomb timers, chain reactions, and sliding bomb trajectories;
  explore with a time-aware BFS; refuse suicidal bombs unless a verified escape
  path exists; prioritize safe power-ups and flanking living Birds; target
  crate-breaking spots; use the Detonator safely when it hits a Bird/crate; and
  send Ghost Pigs toward living Pig teammates to revive. They follow the same
  collision and bomb rules as humans and vary by Easy/Medium/Hard profile.

### Anti-cheat measures

The client only sends input intents; the server validates and computes all
state:

- Movement messages only carry direction (`dx`, `dy` in -1/0/1); the server
  computes speed, checks collision against its own map, bombs, and copy of the
  player's abilities, and broadcasts the resulting position.
- Bombs are placed using the **server's** copy of the player's position, range,
  and live bomb count — never numbers sent by the client.
- Damage, friendly-fire filtering, power-up pickups, ghost revives/eliminations,
  AI actions, and winners are computed solely on the server.
- Chat and room settings are validated/authorized on the server (host-only
  configuration, message length and rate limits).

## WebSocket Protocol

Every message is JSON with a `type` field. Client message types are listed in
`frontend/src/shared/events.js` and handled by
`backend/server/sockets/handlers.js`; the `connected` handshake is handled
separately by `WebSocketClient`/`connection.js`.

### Client → Server

| Type               | Payload                                | Purpose                                  |
| ------------------ | -------------------------------------- | ---------------------------------------- |
| `join`             | `nickname`                             | Set a nickname (3–20 chars)              |
| `create_room`      | `mode?`, `pigCount?`, `aiDifficulty?`, `mapId?` | Host a new room                |
| `set_room_config`  | `mode?`, `pigCount?`, `aiDifficulty?`  | Host changes room mode/AI settings       |
| `set_map`          | `mapId`                                | Host selects a map (or `random`)         |
| `start_game`       | —                                      | Host starts when allowed                 |
| `rematch`          | —                                      | Start a rematch from Game Over           |
| `join_room`        | `roomId`                               | Join an existing room                    |
| `leave_room`       | —                                      | Leave the current room                   |
| `chat`             | `message`                              | Room chat (unlocks in-game)              |
| `global_chat`      | `message`                              | Global chat                              |
| `move`             | `dx`, `dy`                             | Movement intent (server-validated)       |
| `place_bomb`       | —                                      | Request a bomb at the server's position  |
| `detonate_bomb`    | —                                      | Remote-detonate oldest live bomb (Detonator) |

### Server → Client

| Type                | Purpose                                                       |
| ------------------- | ------------------------------------------------------------- |
| `connected`         | Assigned player id                                            |
| `joined`            | Nickname accepted (`playerId`, `nickname`)                    |
| `error`             | Rejected action / message                                     |
| `rooms_list`        | Lobby room list                                               |
| `room_joined`       | Joined a room (host flag, public room info, players, state)   |
| `room_state`        | Public room info + players + game state (countdowns)          |
| `left_room`         | Confirms leaving (client returns to lobby)                    |
| `start`             | Match started: mode, pigs/difficulty, map id/theme/name, players with stats, tiles |
| `player_moved`      | A player's new position (`playerId`, `x`, `y`)                |
| `player_left`       | A player left the room/match                                 |
| `place_bomb`        | An accepted bomb appeared (`bombId`, `playerId`, position, range, timer) |
| `bomb_moved`        | A sliding bomb moved (`bombId`, tile + pixel position)        |
| `explosion`         | Blast tiles (`bombId`, `tiles`)                               |
| `block_destroyed`   | A crate was removed (`x`, `y`)                               |
| `powerup_spawn`     | A power-up dropped (`id`, `x`, `y`, `powerUpType`)            |
| `powerup_collected` | A power-up was taken (`id`, `playerId`, position, type, `stats`) |
| `player_hit`        | A player lost a life / turned ghost (`lives`, `alive`, `ghost`, `eliminated`, `invulnMs`, `stats`) |
| `player_revived`    | A ghost revived by an ally (`playerId`, `revivedBy`, `lives`, `invulnMs`, `stats`) |
| `player_eliminated` | A ghost was permanently eliminated (`playerId`, `stats`)     |
| `player_stats`      | Updated stats for a player (e.g. timed pass ability ended)   |
| `game_over`         | Match decided (`winnerId`, `winningTeam`, `mode`)             |
| `chat` / `global_chat` | Chat messages (`playerId`, `nickname`, `message`)          |
