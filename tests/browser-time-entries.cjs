'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require(process.env.AQUAOPS_PLAYWRIGHT || 'playwright');
const { initializeDemo, password } = require('../tools/demo.cjs');
const { createServer } = require('../server');

async function run() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aquaops-browser-time-entries-'));
  let server, browser;
  try {
    const fixture = await initializeDemo({ root });
    server = createServer({ dataDir: fixture.dataDir });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    browser = await chromium.launch({ headless: true,
      ...(process.env.AQUAOPS_BROWSER_CHANNEL ? { channel: process.env.AQUAOPS_BROWSER_CHANNEL } : {}),
    });
    const worker = await browser.newPage({ viewport: { width: 320, height: 830 } });
    const manager = await browser.newPage({ viewport: { width: 1280, height: 940 } });
    const other = await browser.newPage();
    const errors = [];
    async function signIn(page, username) {
      page.setDefaultTimeout(8000);
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base);
      await page.getByLabel('Username', { exact: true }).fill(username);
      await page.getByLabel('Password', { exact: true }).fill(password);
      const login = page.waitForResponse(r => r.url().endsWith('/api/login'));
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      assert.equal((await login).status(), 200);
      await page.locator('nav[aria-label="Main navigation"]:visible').waitFor();
    }
    const go = (page, label) => require('./navigation.cjs')(page, label);
    const open = async (page, label) => {
      await page.getByRole('button', { name: label, exact: true }).click();
      return page.getByRole('dialog', { name: label, exact: true });
    };
    async function post(page, label, suffix) {
      const response = page.waitForResponse(r => r.url().endsWith(suffix) && r.request().method() === 'POST');
      await page.getByRole('button', { name: label, exact: true }).click();
      const result = await response;
      assert.equal(result.status(), 200, await result.text());
      return result.json();
    }
    await signIn(worker, 'demo.employee');
    await go(worker, 'My Schedule');
    const own = await open(worker, 'My time entries');
    await own.getByText('No entries to show.', { exact: true }).waitFor();
    assert.match(await own.locator('.time-entry-week').innerText(), /0\.00 hours recorded this week/);
    const punch = await post(worker, 'Clock in now', '/time-entries/clock-in');
    await own.getByText('Clock-in recorded.', { exact: true }).waitFor();
    const closed = await post(worker, 'Clock out now', `/time-entries/${punch.id}/clock-out`);
    await own.getByText('Clock-out recorded.', { exact: true }).waitFor();
    await own.getByText('Request a correction', { exact: true }).click();
    const earlier = new Date(Date.parse(closed.start) - 3600_000).toISOString();
    await own.getByLabel('Proposed start (UTC)', { exact: true }).fill(earlier.slice(0,19));
    await own.getByLabel('Reason for correction', { exact: true }).fill('Fictional correction for the privacy test.');
    const proposed = await post(worker, 'Send for review', `/time-entries/${punch.id}/correction`);
    assert.equal(proposed.start, punch.start);
    assert.equal(proposed.pendingCorrection, true);
    await own.getByText('Correction submitted for supervisor review.', { exact: true }).waitFor();
    assert.ok(await own.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth));
    if (process.env.AQUAOPS_TIME_SCREENSHOTS) await worker.screenshot({ path: path.join(process.env.AQUAOPS_TIME_SCREENSHOTS, 'time-entry-employee.png') });

    await signIn(other, 'demo.employee9');
    await go(other, 'My Schedule');
    const privateList = await open(other, 'My time entries');
    await privateList.getByText('No entries to show.', { exact: true }).waitFor();
    assert.doesNotMatch(await privateList.innerText(), /Fictional correction/);

    await signIn(manager, 'demo.manager');
    await go(manager, 'Schedule');
    const review = await open(manager, 'Review time entries');
    await review.getByLabel('Pending corrections only', { exact: true }).check();
    await review.getByRole('heading', { name: 'Pending corrections', exact: true }).waitFor();
    await review.getByRole('button', { name: /View entry: Alex Morgan/ }).click();
    await review.getByText('Fictional correction for the privacy test.', { exact: true }).waitFor();
    await review.locator('select[name=decision]').selectOption('approve');
    await review.getByLabel('Reason for decision', { exact: true }).fill('Fictional supervisor review.');
    const approved = await post(manager, 'Record decision', `/time-entries/${punch.id}/review`);
    assert.deepEqual(approved.history.map(e => e.type), ['clock-in', 'clock-out', 'correction-requested', 'correction-approved']);
    assert.equal(approved.start.slice(0,19), earlier.slice(0,19));
    assert.equal(approved.end, closed.end);
    await review.getByText('Decision recorded.', { exact: true }).waitFor();
    const day = (instant, offset) => new Date(Date.parse(instant)+offset*86400000).toISOString().slice(0,10);
    await review.getByLabel('Pay period start').fill(day(approved.start,-1));
    await review.getByLabel('Through (inclusive)').fill(day(approved.end,1));
    const download = manager.waitForEvent('download');
    await review.getByRole('button',{name:'Export recorded hours CSV'}).click();
    const csv = fs.readFileSync(await (await download).path(),'utf8');
    assert.match(csv,/Recorded hours/);
    const record = csv.split('\n').find(line=>line.includes('Alex Morgan'));
    assert.ok(record?.includes(((Date.parse(approved.end)-Date.parse(approved.start))/3600000).toFixed(4)));

    // The pay period opens filled in, and the same rows can be reviewed before anything is downloaded.
    assert.ok(await review.getByLabel('Pay period start').inputValue());
    assert.ok(await review.getByLabel('Through (inclusive)').inputValue());
    let hoursRequests = 0;
    manager.on('request', request => { if (request.url().includes('/recorded-hours')) hoursRequests += 1; });
    await review.getByRole('button', { name: 'Review recorded hours', exact: true }).click();
    await review.getByRole('heading', { name: /^Recorded hours · / }).waitFor();
    const reviewed = await review.locator('.time-entry-reviewed').innerText();
    assert.match(reviewed, /Alex Morgan/);
    assert.match(reviewed, /not payable hours/);
    assert.ok(reviewed.includes(((Date.parse(approved.end)-Date.parse(approved.start))/3600000).toFixed(2)), reviewed);
    // An inverted period is refused on the page, without a request.
    const beforeInverted = hoursRequests;
    await review.getByLabel('Pay period start').fill(day(approved.end, 2));
    await review.getByLabel('Through (inclusive)').fill(day(approved.start, -2));
    await review.getByRole('button', { name: 'Review recorded hours', exact: true }).click();
    await review.getByText('The pay period must end on or after the day it starts.', { exact: true }).waitFor();
    assert.equal(hoursRequests, beforeInverted);

    if (process.env.AQUAOPS_TIME_SCREENSHOTS) await manager.screenshot({ path: path.join(process.env.AQUAOPS_TIME_SCREENSHOTS, 'time-entry-review.png') });
    await own.getByRole('button', { name: 'Reload entry', exact: true }).click();
    await own.getByText('Correction approved', { exact: true }).waitFor();
    // The employee sees their own recorded hours for the week, after the approved correction.
    await own.getByRole('button', { name: 'Back to entries', exact: true }).click();
    await own.locator('.time-entry-week').waitFor();
    const week = await own.locator('.time-entry-week').innerText();
    assert.ok(week.includes(((Date.parse(approved.end)-Date.parse(approved.start))/3600000).toFixed(2)), week);
    assert.match(week, /not payable hours/);
    await worker.keyboard.press('Escape');
    await own.waitFor({ state: 'hidden' });
    assert.ok(await worker.getByRole('button', { name: 'My time entries', exact: true }).evaluate(el => el === document.activeElement));
    assert.deepEqual(errors, []);
    console.log('PASS employee punch and correction, employee isolation, supervisor review, retained punch history, reviewed pay period before export, and 320px drawer layout');
  } finally {
    if (browser) await browser.close();
    if (server) await new Promise(resolve => server.close(resolve));
    fs.rmSync(root, { recursive: true, force: true });
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
