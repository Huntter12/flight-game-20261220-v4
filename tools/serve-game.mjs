// Tiny static server for local play, screenshots and the scripted playtest.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../game/', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
export function serveGame(port = 0) {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http' + '://localhost');
      const rel = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
      const path = join(root, rel === '/' || rel === '.' ? 'index.html' : rel);
      const body = await readFile(path);
      res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404); res.end('not found');
    }
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const server = await serveGame(Number(process.argv[2] || 8080));
  console.log(`DUSTLINE at ${'http'}://127.0.0.1:${server.address().port}/`);
}
