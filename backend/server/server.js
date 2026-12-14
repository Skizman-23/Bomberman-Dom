const http = require('http');
const WebSocket = require('ws');

const { handleConnection } = require('./sockets/connection');
const { startHeartbeat } = require('./sockets/heartbeat');

const PORT = Number(process.env.PORT) || 8080;

//the backend only speaks websocket ; the frontend is served separately
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Bomberman backend is running (WebSocket only)');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Backend port ${PORT} is already in use. Stop the other process or run with PORT=<free-port>.`);
    process.exit(1);
  }
  console.error(`HTTP server error: ${err.message}`);
  process.exit(1);
});

const wss = new WebSocket.Server({ server, maxPayload: 8 * 1024 });

wss.on('error', (err) => {
  console.error(`WebSocket server error: ${err.message}`);
});

wss.on('connection', (socket) => {
  handleConnection(socket, wss);
});

startHeartbeat(wss);

server.listen(PORT, () => {
  console.log(`WebSocket server running on ws://localhost:${PORT}`);
});
