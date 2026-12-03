import { createServer } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PROJECT_ROOT = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const MIME_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.wasm', 'application/wasm'],
  ['.json', 'application/json; charset=utf-8'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.md', 'text/plain; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.gif', 'image/gif'],
  ['.webp', 'image/webp'],
  ['.avif', 'image/avif'],
  ['.ico', 'image/x-icon'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'],
  ['.ttf', 'font/ttf'],
  ['.otf', 'font/otf'],
  ['.pdf', 'application/pdf'],
]);

export function parsePort(value = process.env.PORT) {
  if (value === undefined) return 4178;
  if (!/^\d+$/u.test(value)) throw new Error('PORT must be an integer from 0 to 65535.');
  const port = Number(value);
  if (!Number.isSafeInteger(port) || port > 65535) {
    throw new Error('PORT must be an integer from 0 to 65535.');
  }
  return port;
}

function isInside(root, target) {
  const relative = path.relative(root, target);
  return relative === '' || (!path.isAbsolute(relative)
    && relative !== '..' && !relative.startsWith('..' + path.sep));
}

function reply(request, response, status, message) {
  const body = Buffer.from(message + '\n');
  response.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': body.length,
  });
  response.end(request.method === 'HEAD' ? undefined : body);
}

export function createStaticServer() {
  return createServer(async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('Referrer-Policy', 'no-referrer');
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.setHeader('Allow', 'GET, HEAD');
      reply(request, response, 405, 'Method not allowed');
      return;
    }

    let pathname;
    try {
      const rawPath = (request.url || '/').split(/[?#]/u, 1)[0];
      if (!rawPath.startsWith('/')) throw new Error('Invalid request path');
      pathname = decodeURIComponent(rawPath);
      if (/[\u0000-\u001f\u007f]/u.test(pathname)) throw new Error('Invalid path character');
    } catch {
      reply(request, response, 400, 'Bad request');
      return;
    }
    if (pathname.includes('\\') || pathname.includes(':')) {
      reply(request, response, 403, 'Forbidden');
      return;
    }
    const segments = pathname.split('/').filter(Boolean);
    if (segments.some((segment) => segment === '..')) {
      reply(request, response, 403, 'Forbidden');
      return;
    }
    if (segments.some((segment) => segment.startsWith('.'))) {
      reply(request, response, 404, 'Not found');
      return;
    }

    try {
      const root = await realpath(PROJECT_ROOT);
      let target = path.resolve(root, ...segments);
      if (!isInside(root, target)) {
        reply(request, response, 403, 'Forbidden');
        return;
      }
      target = await realpath(target);
      if (!isInside(root, target)) {
        reply(request, response, 403, 'Forbidden');
        return;
      }
      let info = await stat(target);
      if (info.isDirectory()) {
        target = await realpath(path.join(target, 'index.html'));
        if (!isInside(root, target)) {
          reply(request, response, 403, 'Forbidden');
          return;
        }
        info = await stat(target);
      }
      if (!info.isFile()) {
        reply(request, response, 404, 'Not found');
        return;
      }

      const mime = MIME_TYPES.get(path.extname(target).toLowerCase());
      response.setHeader('Content-Type', mime || 'application/octet-stream');
      if (!mime) response.setHeader('Content-Disposition', 'attachment');
      if (request.method === 'HEAD') {
        response.setHeader('Content-Length', info.size);
        response.writeHead(200);
        response.end();
        return;
      }
      const body = await readFile(target);
      response.setHeader('Content-Length', body.length);
      response.writeHead(200);
      response.end(body);
    } catch (error) {
      const status = ['ENOENT', 'ENOTDIR', 'EISDIR'].includes(error.code) ? 404
        : ['EACCES', 'EPERM'].includes(error.code) ? 403 : 500;
      reply(request, response, status,
        status === 404 ? 'Not found' : status === 403 ? 'Forbidden' : 'Internal server error');
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const server = createStaticServer();
    server.on('error', (error) => {
      console.error('Preview server failed: ' + error.message);
      process.exitCode = 1;
    });
    server.listen(parsePort(), '127.0.0.1', () => {
      console.log('Local preview: http://127.0.0.1:' + server.address().port);
    });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
