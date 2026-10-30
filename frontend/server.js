'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 3000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  let pathname;

  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch (err) {
    return send(res, 400, 'Bad Request', { 'Content-Type': 'text/plain; charset=utf-8' });
  }

  const filePath = path.join(ROOT, pathname);

  // Never serve anything outside the frontend directory.
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) {
    return send(res, 403, 'Forbidden', { 'Content-Type': 'text/plain; charset=utf-8' });
  }

  fs.stat(filePath, (statErr, stat) => {
    const target = !statErr && stat.isDirectory() ? path.join(filePath, 'index.html') : filePath;

    fs.readFile(target, (readErr, data) => {
      if (!readErr) {
        const ext = path.extname(target).toLowerCase();
        return send(res, 200, data, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        });
      }

      // Unknown page path (no file extension): answer 204 so the browser keeps
      // the current page instead of navigating to a 404.
      const name = path.basename(pathname.replace(/\/+$/, ''));
      if (!name.includes('.')) {
        return send(res, 204);
      }

      return send(res, 404, 'Not Found', { 'Content-Type': 'text/plain; charset=utf-8' });
    });
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Bomberman frontend running on http://0.0.0.0:${PORT}`);
});
