const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');

const { handleConnection } = require('./sockets/connection');
const { startHeartbeat } = require('./sockets/heartbeat');

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const FRONTEND_DIR = path.resolve(__dirname, '../../frontend');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  let reqPath;
  try {
    const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    reqPath = decodeURIComponent(parsedUrl.pathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  if (reqPath === '/') {
    reqPath = '/index.html';
  }

  const relativePath = reqPath.replace(/^\/+/, '');
  const resolvedPath = path.resolve(FRONTEND_DIR, relativePath);

  if (resolvedPath !== FRONTEND_DIR && !resolvedPath.startsWith(FRONTEND_DIR + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(resolvedPath, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      const baseName = path.basename(reqPath.replace(/\/+$/, ''));
      if (baseName && !baseName.includes('.')) {
        res.writeHead(204, { 'Cache-Control': 'no-store' });
        res.end();
        return;
      }
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(resolvedPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-store',
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    const stream = fs.createReadStream(resolvedPath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      }
      res.end('Internal Server Error');
    });
    stream.pipe(res);
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Server port ${PORT} is already in use. Stop the other process or run with PORT=<free-port>.`);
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

server.listen(PORT, HOST, () => {
  console.log(`Bomberman DOM server running on http://${HOST}:${PORT}`);
});
