// Serve only the generated Godot site, not the repository or the prototype.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const PORT = Number(process.env.PORT || 5173);
const site = new URL('./_site/', import.meta.url);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.pck': 'application/octet-stream',
};

const server = http.createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/godot' || path === '/godot/' || path === '/godot/index.html') {
      res.writeHead(302, { Location: '/' }).end();
      return;
    }
    const name = path === '/' ? 'index.html' : path.slice(1);
    const type = MIME[extname(name)];
    if (!type || (!/^ship-bookmark\.(svg|png)$/.test(name) && !/^index\.(?:[a-z.]+|[a-f0-9]{16}\.pck)$/.test(name))) {
      res.writeHead(404).end('Not found');
      return;
    }
    const file = await readFile(new URL(name, site));
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(file);
  } catch (err) {
    res.writeHead(err.code === 'ENOENT' ? 404 : 500).end('File unavailable');
  }
});

server.listen(PORT, '0.0.0.0', () => console.log(`Godot game listening on port ${PORT}`));
