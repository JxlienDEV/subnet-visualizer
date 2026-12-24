import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.js';

const server = createServer();
let base;

before(async () => {
  // Port 0 lets the system pick a free port.
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('the API describes a subnet', async () => {
  const response = await fetch(`${base}/api/subnet?cidr=10.0.0.1/8`);
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.network, '10.0.0.0');
  assert.equal(data.usableHosts, 16777214);
});

test('the API answers wrong or missing input with status 400', async () => {
  for (const query of ['', '?cidr=', '?cidr=10.0.0.1/99', '?cidr=hello']) {
    const response = await fetch(`${base}/api/subnet${query}`);
    assert.equal(response.status, 400, query);
    assert.ok((await response.json()).error);
  }
});

test('every file of the page is served', async () => {
  for (const path of ['/', '/style.css', '/src/app.js', '/src/subnet.js']) {
    assert.equal((await fetch(base + path)).status, 200, path);
  }
});

test('other files and methods are refused', async () => {
  for (const path of ['/package.json', '/.git/config', '/..%2fpackage.json', '/constructor']) {
    assert.equal((await fetch(base + path)).status, 404, path);
  }
  assert.equal((await fetch(`${base}/`, { method: 'POST' })).status, 405);
});
