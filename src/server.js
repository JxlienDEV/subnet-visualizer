// Small web server: serves the page and offers the same calculation as an API.
//
//   GET /api/subnet?cidr=192.168.178.42/24

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { describeSubnet } from './subnet.js';

// Only files listed here can be requested, so nobody can read other files
// with tricks like "/../../secret.txt".
const FILES = {
  '/': ['index.html', 'text/html'],
  '/style.css': ['style.css', 'text/css'],
  '/src/app.js': ['src/app.js', 'text/javascript'],
  '/src/subnet.js': ['src/subnet.js', 'text/javascript'],
};
const ROOT = new URL('../', import.meta.url);

function sendJson(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(data));
}

function handleSubnet(url, response) {
  try {
    sendJson(response, 200, describeSubnet(url.searchParams.get('cidr') ?? ''));
  } catch (error) {
    // The input was wrong, not the server. That is what status 400 means.
    sendJson(response, 400, { error: error.message });
  }
}

async function handleRequest(request, response) {
  if (request.method !== 'GET') return sendJson(response, 405, { error: 'Only GET is supported' });

  const url = new URL(request.url, 'http://localhost');
  if (url.pathname === '/api/subnet') return handleSubnet(url, response);

  if (!Object.hasOwn(FILES, url.pathname)) return sendJson(response, 404, { error: 'Not found' });
  const [file, type] = FILES[url.pathname];
  const content = await readFile(new URL(file, ROOT));
  response.writeHead(200, { 'Content-Type': `${type}; charset=utf-8` });
  response.end(content);
}

export function createServer() {
  return http.createServer((request, response) => {
    handleRequest(request, response).catch(() => sendJson(response, 500, { error: 'Internal server error' }));
  });
}

// Start only when this file is run directly, not when a test imports it.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3000);
  createServer().listen(port, '127.0.0.1', () => console.log(`Open http://localhost:${port}`));
}
