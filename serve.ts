// Local static server for DUSTLINE: `node serve.ts [port]`, then open the
// printed address. Serves game/ only; the game itself makes no network calls.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./game/', import.meta.url));
const types: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
};
const port = Number(process.argv[2] || 8080);
createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http' + '://localhost');
    const rel = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
    const path = join(root, rel === '/' || rel === '.' ? 'index.html' : rel);
    const body = await readFile(path);
    res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
}).listen(port, () => console.log(`DUSTLINE at ${'http'}://localhost:${port}/`));
