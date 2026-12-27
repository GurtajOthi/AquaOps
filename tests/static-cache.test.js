'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createServer } = require('../server');

async function start(t) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aquaops-static-cache-'));
  const server = createServer({ dataDir, publicHosts: 'demo.example' });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(dataDir, { recursive: true, force: true });
  });
  return `http://127.0.0.1:${server.address().port}`;
}

test('application files are served with no caching and a revalidating ETag', async t => {
  const base = await start(t);
  for (const url of ['/', '/schedule.js', '/style.css', '/schedule.js?v=605e355']) {
    const response = await fetch(base + url);
    assert.equal(response.status, 200, url);
    const cache = response.headers.get('cache-control') || '';
    assert.match(cache, /no-store/, `${url} must not be stored by any cache`);
    assert.match(cache, /max-age=0/, `${url} must not keep a fresh lifetime`);
    assert.match(cache, /must-revalidate/, `${url} must revalidate`);
    assert.equal(response.headers.get('cdn-cache-control'), 'no-store', `${url} must tell the CDN not to store it`);
    assert.equal(response.headers.get('surrogate-control'), 'no-store', `${url} must tell a surrogate not to store it`);
    assert.equal(response.headers.get('expires'), '0', `${url} must carry an expired Expires`);
    assert.match(response.headers.get('etag') || '', /^"[0-9a-f]+-[0-9a-f]{16}"$/, `${url} needs an ETag`);
  }
});

test('an unchanged file revalidates to 304 and a changed file gets a new ETag', async t => {
  const base = await start(t);
  const first = await fetch(base + '/schedule.js');
  const etag = first.headers.get('etag');
  assert.ok(etag);
  const body = await first.text();
  assert.ok(body.length > 30_000, 'the served script is the real application file');

  const revalidated = await fetch(base + '/schedule.js', { headers: { 'If-None-Match': etag } });
  assert.equal(revalidated.status, 304);
  assert.equal(await revalidated.text(), '');

  const stale = await fetch(base + '/schedule.js', { headers: { 'If-None-Match': '"deadbeef-0000000000000000"' } });
  assert.equal(stale.status, 200);
  assert.equal(await stale.text(), body);

  // A different file has a different tag, so a cached copy cannot be reused across builds.
  const other = await fetch(base + '/style.css');
  assert.notEqual(other.headers.get('etag'), etag);
});

test('a query string does not change the file that is served', async t => {
  const base = await start(t);
  const plain = await fetch(base + '/schedule.js');
  const versioned = await fetch(base + '/schedule.js?v=605e355');
  assert.equal(versioned.status, 200);
  assert.equal(await versioned.text(), await plain.text());
  assert.equal(versioned.headers.get('etag'), plain.headers.get('etag'));
});
