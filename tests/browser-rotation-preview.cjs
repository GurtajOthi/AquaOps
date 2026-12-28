'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { chromium } = require(process.env.AQUAOPS_PLAYWRIGHT || 'playwright');
const { initializeDemo, password } = require('../tools/demo.cjs');
const { createServer } = require('../server');

async function run() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aquaops-rotation-browser-'));
  let server, browser;
  try {
    const date = '2030-02-04', at = time => `${date}T${time}`;
    const fixture = await initializeDemo({ root });
    const db = new DatabaseSync(path.join(fixture.dataDir, 'aquaops.sqlite'));
    const state = JSON.parse(db.prepare('SELECT body FROM workspace WHERE id=1').get().body);
    state.shifts = [0, 1].map(index => ({ id: `fiction-rotation-${index}`, staffId: `demo-staff-${index}`,
      start: at('09:00'), end: at('12:00'), location: 'Fictional Lap Pool', requirements: '',
      ...(index === 0 ? { seriesId: 'fiction-rotation-series' } : {}) }));
    // A second upcoming shift in the same series, so publishing can cover both.
    state.shifts.push({ id: 'fiction-rotation-next', staffId: 'demo-staff-0', seriesId: 'fiction-rotation-series',
      start: '2030-02-11T09:00', end: '2030-02-11T12:00', location: 'Fictional Lap Pool', requirements: '' });
    // The relief employee must be rostered on that date too, or the series review refuses it.
    state.shifts.push({ id: 'fiction-rotation-relief-next', staffId: 'demo-staff-1',
      start: '2030-02-11T09:00', end: '2030-02-11T12:00', location: 'Fictional Lap Pool', requirements: '' });
    state.availability = [];
    db.prepare('INSERT INTO schedule_series(id,body) VALUES(?,?)').run('fiction-rotation-series', JSON.stringify({
      id: 'fiction-rotation-series', name: 'Fictional weekly rotation', rule: { frequency: 'Weekly' }, source: 'recurrence',
      version: 'fiction-series-version', updatedAt: new Date().toISOString(), updatedBy: 'demo.manager',
    }));
    // The seeded demo already ships one published rotation; this scenario starts clean.
    db.prepare('DELETE FROM rotation_publications').run();
    db.prepare('DELETE FROM rotation_drafts').run();
    db.prepare('UPDATE workspace SET body=? WHERE id=1').run(JSON.stringify(state));
    db.close();
    server = createServer({ dataDir: fixture.dataDir });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    browser = await chromium.launch({ headless: true,
      ...(process.env.AQUAOPS_BROWSER_CHANNEL ? { channel: process.env.AQUAOPS_BROWSER_CHANNEL } : {}),
    });
    const manager = await browser.newPage({ viewport: { width: 1280, height: 940 } });
    const employee = await browser.newPage({ viewport: { width: 390, height: 850 } });
    const errors = [];
    manager.setDefaultTimeout(5000);
    employee.setDefaultTimeout(5000);
    async function signIn(page, username) {
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base);
      await page.getByLabel('Username', { exact: true }).fill(username);
      await page.getByLabel('Password', { exact: true }).fill(password);
      const signingIn = page.waitForResponse(response => response.url().endsWith('/api/login'));
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      const login = await signingIn;
      assert.equal(login.status(), 200, await login.text());
      try { await page.locator('nav[aria-label="Main navigation"]:visible').waitFor({ timeout: 5000 }); }
      catch (error) { throw Error(`Navigation unavailable after sign-in: ${errors.join('; ')}; ${(await page.locator('main').innerText()).slice(0,300)}`, { cause: error }); }
    }
    await signIn(manager, 'demo.manager');
    await require('./navigation.cjs')(manager, 'Schedule');
    await manager.locator('#team-schedule-grid').waitFor();
    await manager.locator('#team-schedule-date').fill(date);
    const before = await manager.evaluate(() => fetch('/api/workspace').then(response => response.json()));
    const open = manager.getByRole('button', { name: 'Preview rotations and breaks', exact: true });
    await open.focus();
    await manager.keyboard.press('Enter');
    const dialog = manager.getByRole('dialog', { name: 'Preview rotations and breaks', exact: true });
    await dialog.waitFor();
    assert.doesNotMatch(await dialog.innerText(), /No saved shifts/);
    assert.equal(await dialog.locator('select[name=anchor]').inputValue({ timeout: 3000 }), 'fiction-rotation-0');
    await dialog.getByLabel('Stand or zone name', { exact: true }).fill('Deep end');
    await dialog.getByLabel('Reviewed minimum', { exact: true }).fill('1');
    const add = dialog.getByRole('button', { name: 'Add an assignment or break', exact: true });
    async function row(index, staffId, kind, start, end) {
      await add.click();
      const block = dialog.locator('[data-rotation-rows] fieldset').nth(index);
      await block.getByLabel('Staff member').selectOption(staffId);
      await block.getByLabel('Activity').selectOption(kind);
      if (kind === 'stand') await block.locator('[data-row-zone]').selectOption({ label: 'Deep end' });
      else assert.ok(await block.locator('[data-row-zone]').isHidden());
      await block.getByLabel('Row starts').fill(at(start));
      await block.getByLabel('Row ends').fill(at(end));
      return block;
    }
    await row(0, 'demo-staff-0', 'stand', '09:00', '10:00');
    await row(1, 'demo-staff-0', 'break', '10:00', '10:30');
    const relief = await row(2, 'demo-staff-1', 'stand', '10:30', '12:00');
    async function preview() {
      const pending = manager.waitForResponse(response => response.url().endsWith('/api/scheduling/rotations/preview'));
      await dialog.getByRole('button', { name: 'Check draft coverage', exact: true }).click();
      const response = await pending;
      assert.equal(response.status(), 200, await response.text());
      await dialog.getByRole('heading', { name: 'Draft review', exact: true }).waitFor();
      return response.json();
    }
    const gap = await preview();
    assert.deepEqual(gap.gaps, [{ zoneId: 'z1', start: at('10:00'), end: at('10:30'), assigned: 0, missing: 1 }]);
    assert.deepEqual(gap.conflicts, []);
    assert.match(await dialog.locator('[data-rotation-result]').innerText(), /Deep end:.*Assigned 0; missing 1/s);
    assert.match(await dialog.locator('[data-rotation-status]').innerText(), /Nothing was published/);
    if (process.env.AQUAOPS_ROTATION_SCREENSHOTS) {
      await manager.screenshot({ path: path.join(process.env.AQUAOPS_ROTATION_SCREENSHOTS, 'rotation-desktop.png') });
    }
    await relief.getByLabel('Row starts').fill(at('10:00'));
    assert.ok(await dialog.locator('[data-rotation-result]').isHidden());
    assert.match(await dialog.locator('[data-rotation-status]').innerText(), /Draft changed/);
    assert.deepEqual((await preview()).gaps, []);
    await manager.setViewportSize({ width: 320, height: 830 });
    const withinViewport = await dialog.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth);
    assert.ok(withinViewport, 'Rotation preview must fit a 320px viewport without horizontal scrolling');
    if (process.env.AQUAOPS_ROTATION_SCREENSHOTS) {
      await dialog.evaluate(el => { el.scrollTop = 0; });
      await manager.screenshot({ path: path.join(process.env.AQUAOPS_ROTATION_SCREENSHOTS, 'rotation-mobile.png') });
    }
    // Saving a rotation draft keeps the plan, not a published schedule.
    await dialog.getByLabel('Draft name', { exact: true }).fill('Fictional morning rotation');
    const saved = manager.waitForResponse(response => response.url().endsWith('/api/scheduling/rotations') && response.request().method() === 'POST');
    await dialog.getByRole('button', { name: 'Save draft', exact: true }).click();
    const savedResponse = await saved;
    assert.equal(savedResponse.status(), 200, await savedResponse.text());
    await dialog.getByRole('button', { name: 'Open', exact: true }).waitFor();
    assert.match(await dialog.locator('[data-rotation-status]').innerText(), /Rotation draft saved/);
    await manager.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await open.click();
    await dialog.waitFor();
    await dialog.getByRole('button', { name: 'Open', exact: true }).click();
    await dialog.getByText('Saved draft loaded', { exact: false }).waitFor();
    assert.equal(await dialog.getByLabel('Draft name', { exact: true }).inputValue(), 'Fictional morning rotation');
    assert.equal(await dialog.getByLabel('Stand or zone name', { exact: true }).inputValue(), 'Deep end');
    assert.equal(await dialog.locator('[data-rotation-rows] fieldset').count(), 3);
    assert.deepEqual((await preview()).gaps, []);
    // Publishing hands the checked plan to the employees named in it, and the
    // published draft becomes history rather than something to discard.
    const series = dialog.getByRole('checkbox', { name: /recurring series/i });
    assert.ok(await series.isVisible(), 'A shift in a recurring series offers the series scope');
    await series.check();
    manager.once('dialog', prompt => prompt.accept());
    const published = manager.waitForResponse(response => response.url().endsWith('/publish'));
    await dialog.getByRole('button', { name: 'Publish rotation', exact: true }).click();
    const publishedResponse = await published;
    assert.equal(publishedResponse.status(), 200, await publishedResponse.text());
    await dialog.locator('[data-rotation-status]').getByText('published to 2 shifts', { exact: false }).waitFor();
    assert.match(await dialog.locator('[data-rotation-saved]').innerText(), /PUBLISHED/i);
    assert.equal(await dialog.getByRole('button', { name: 'Discard', exact: true }).count(), 0);
    // The view now shows which shifts in the displayed roster carry a published rotation.
    const coverage = dialog.locator('[data-rotation-coverage]');
    await coverage.locator('.rotation-published-tag').first().waitFor();
    assert.equal(await coverage.locator('.rotation-published-tag').count(), 1, 'The published shift in view is marked');
    assert.equal(await coverage.locator('.rotation-missing-tag').count(), 1, 'A shift without a rotation stays visible as missing');
    // Picking a shift from the list moves the planner to it.
    await coverage.locator('[data-rotation-pick="fiction-rotation-1"]').click();
    assert.equal(await dialog.locator('select[name=anchor]').inputValue(), 'fiction-rotation-1');
    assert.match(await dialog.locator('[data-rotation-status]').innerText(), /Planner moved to Fictional Lap Pool/);
    await coverage.locator('[data-rotation-pick="fiction-rotation-0"]').click();
    assert.equal(await dialog.locator('select[name=anchor]').inputValue(), 'fiction-rotation-0');
    if (process.env.AQUAOPS_ROTATION_SCREENSHOTS) {
      await dialog.evaluate(el => { el.scrollTop = 0; });
      await manager.screenshot({ path: path.join(process.env.AQUAOPS_ROTATION_SCREENSHOTS, 'rotation-published-desktop.png') });
    }
    await manager.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.ok(await open.evaluate(el => el === document.activeElement));
    const after = await manager.evaluate(() => fetch('/api/workspace').then(response => response.json()));
    assert.deepEqual({ revision: after.revision, shifts: after.state.shifts }, { revision: before.revision, shifts: before.state.shifts });
    await signIn(employee, 'demo.employee');
    await employee.goto(base + '/#schedule');
    await employee.getByRole('heading', { name: 'Hello, Alex Morgan', exact: true }).waitFor();
    assert.equal(await employee.getByRole('button', { name: 'Preview rotations and breaks', exact: true }).count(), 0);
    await require('./navigation.cjs')(employee, 'My Schedule');
    await employee.getByRole('heading', { name: 'Your Published Rotation', exact: true }).waitFor();
    const mine = employee.locator('[data-rotation-id]');
    assert.equal(await mine.count(), 2, 'Both published shifts in the series reach the employee');
    assert.match(await mine.first().innerText(), /Fictional morning rotation/);
    assert.match(await mine.first().innerText(), /Deep end/);
    assert.match(await mine.first().innerText(), /10:00/);
    assert.equal(await mine.first().locator('li').count(), 2, 'An employee sees only their own stand and break rows');
    if (process.env.AQUAOPS_ROTATION_SCREENSHOTS) {
      await mine.first().scrollIntoViewIfNeeded();
      await employee.screenshot({ path: path.join(process.env.AQUAOPS_ROTATION_SCREENSHOTS, 'rotation-employee-mobile.png') });
    }
    assert.deepEqual(errors, []);
    console.log('PASS supervisor rotation preview, missing relief, adjacent handoff, stale result clearing, saved draft reload, publishing to the assigned employees and to a recurring series, keyboard focus and 320px layout; no published schedule changes');
  } finally {
    if (browser) await browser.close();
    if (server) await new Promise(resolve => server.close(resolve));
    fs.rmSync(root, { recursive: true, force: true });
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
