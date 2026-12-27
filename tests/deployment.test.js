'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { createServer } = require('../server');
const { initializeDemo, password } = require('../tools/demo.cjs');

const HOST = 'aquaops-demo.onrender.com';

function request(port, { host, method = 'GET', route = '/', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: route, method, headers: { ...(host ? { Host: host } : {}), ...headers } }, response => {
      let data = '';
      response.on('data', chunk => { data += chunk; });
      response.on('end', () => resolve({ status: response.statusCode, body: data, headers: response.headers }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

async function listen(options) {
  const server = createServer(options);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { port: server.address().port, close: () => new Promise(resolve => server.close(resolve)) };
}

test('a local server keeps the loopback-only guard unless a public host is named', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aquaops-host-guard-'));
  const local = await listen({ dataDir: dir });
  try {
    assert.equal((await request(local.port, { route: '/', host: `127.0.0.1:${local.port}` })).status, 200);
    assert.equal((await request(local.port, { route: '/', host: HOST })).status, 403);
  } finally { await local.close(); }
  const hosted = await listen({ dataDir: dir, publicHosts: [HOST] });
  try {
    assert.equal((await request(hosted.port, { route: '/', host: HOST })).status, 200);
    assert.equal((await request(hosted.port, { route: '/', host: 'someone-else.example' })).status, 403);
  } finally { await hosted.close(); }
});

test('the hosted demo accepts its own https origin and rejects a foreign one', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aquaops-hosted-demo-'));
  const fixture = await initializeDemo({ root });
  const hosted = await listen({ dataDir: fixture.dataDir, publicHosts: [HOST] });
  const payload = JSON.stringify({ username: 'demo.manager', password });
  const headers = { 'Content-Type': 'application/json', 'X-AquaOps-Client': '1', 'Content-Length': Buffer.byteLength(payload) };
  try {
    const foreign = await request(hosted.port, { route: '/api/login', method: 'POST', host: HOST, headers: { ...headers, Origin: 'https://evil.example' }, body: payload });
    assert.equal(foreign.status, 403);
    const own = await request(hosted.port, { route: '/api/login', method: 'POST', host: HOST, headers: { ...headers, Origin: `https://${HOST}`, 'Sec-Fetch-Site': 'same-origin' }, body: payload });
    assert.equal(own.status, 200, own.body);
    const cookie = String(own.headers['set-cookie']).split(';')[0];
    const workspace = await request(hosted.port, { route: '/api/workspace', host: HOST, headers: { Cookie: cookie } });
    assert.equal(workspace.status, 200);
    assert.equal(JSON.parse(workspace.body).state.demo, true);
  } finally { await hosted.close(); }
});
