// Minimal dependency-free static server for the game.
// Binds 0.0.0.0 so the sandbox live-preview can reach it.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, normalize, join, sep } from 'node:path';

const PORT = Number(process.env.PORT || 5173);
const HOST = '0.0.0.0';
const ROOT = process.cwd();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/' || pathname.endsWith('/')) pathname += 'index.html';
    const target = normalize(join(ROOT, '.' + pathname));
    if (!target.startsWith(ROOT + sep) && target !== ROOT) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    // Resolve static assets from /public (Vite-style) and source from the root.
    let filePath = target;
    let info = await stat(filePath).catch(() => null);
    if (!info && !pathname.startsWith('/src/') && !pathname.startsWith('/tests/')) {
      const inPublic = normalize(join(ROOT, './public' + pathname));
      if (inPublic.startsWith(ROOT + sep)) {
        const pubInfo = await stat(inPublic).catch(() => null);
        if (pubInfo && pubInfo.isFile()) {
          filePath = inPublic;
          info = pubInfo;
        }
      }
    }
    if (info && info.isDirectory()) {
      filePath = join(filePath, 'index.html');
      info = await stat(filePath).catch(() => null);
    }
    if (!info) {
      // SPA fallback for extension-less paths only
      if (!extname(pathname)) {
        const html = await readFile(join(ROOT, 'index.html')).catch(() => null);
        if (html) {
          res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store' }).end(html);
          return;
        }
      }
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    const body = await readFile(filePath);
    res.writeHead(200, {
      'Content-Type': MIME[extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    }).end(body);
  } catch (err) {
    res.writeHead(500).end('Server error');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Tradewinds Reimagined listening on http://${HOST}:${PORT}`);
});
