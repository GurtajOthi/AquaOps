'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require(process.env.AQUAOPS_PLAYWRIGHT || 'playwright');
const { initializeDemo, password } = require('../tools/demo.cjs');
const { createServer } = require('../server');

async function run() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aquaops-browser-teams-'));
  let server, browser;
  try {
    const fixture = await initializeDemo({ root });
    server = createServer({ dataDir: fixture.dataDir });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    browser = await chromium.launch({ headless: true,
      ...(process.env.AQUAOPS_BROWSER_CHANNEL ? { channel: process.env.AQUAOPS_BROWSER_CHANNEL } : {}),
    });
    const manager = await browser.newPage({ viewport: { width: 1280, height: 940 } });
    const employee = await browser.newPage({ viewport: { width: 320, height: 830 } });
    const errors = [], external = [], previews = [];
    async function signIn(page, username) {
      page.setDefaultTimeout(8000);
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', request => {
        if (!request.url().startsWith(base + '/') && /^https?:/.test(request.url())) external.push(request.url());
        if (request.url().endsWith('/api/management/teams-alerts/preview')) previews.push(request.postDataJSON());
      });
      await page.goto(base);
      await page.getByLabel('Username', { exact: true }).fill(username);
      await page.getByLabel('Password', { exact: true }).fill(password);
      const login = page.waitForResponse(response => response.url().endsWith('/api/login'));
      await page.getByRole('button', { name: 'Sign in', exact: true }).click();
      assert.equal((await login).status(), 200);
      await page.locator('nav[aria-label="Main navigation"]:visible').waitFor();
      await page.goto(base + '/#alerts');
      await page.locator('#alert-list').waitFor();
    }
    await signIn(manager, 'demo.manager');
    const revision = () => manager.evaluate(() => fetch('/api/workspace').then(r => r.json()).then(result => result.revision));
    const before = await revision();
    const name = 'Preview Teams reminder';
    const trigger = manager.getByRole('button', { name, exact: true });
    await trigger.click();
    const dialog = manager.getByRole('dialog', { name, exact: true });
    await dialog.waitFor();
    const optIn = dialog.getByRole('checkbox', { name: 'Allow this one-time preview', exact: true });
    const submit = dialog.getByRole('button', { name: 'Show preview', exact: true });
    assert.ok(await submit.isDisabled());
    assert.deepEqual(previews, []);
    await optIn.check();
    const response = manager.waitForResponse(r => r.url().endsWith('/api/management/teams-alerts/preview'));
    await submit.click();
    assert.equal((await response).status(), 200);
    const card = dialog.getByRole('region', { name: 'Example Teams card', exact: true });
    await card.getByText('AquaOps has a supervisor follow-up. Sign in to AquaOps to review it.', { exact: true }).waitFor();
    assert.match(await dialog.locator('[data-teams-status]').innerText(), /Nothing was sent/);
    assert.deepEqual(previews, [{ optedIn: true }]);
    if (process.env.AQUAOPS_TEAMS_SCREENSHOTS) await manager.screenshot({ path: path.join(process.env.AQUAOPS_TEAMS_SCREENSHOTS, 'teams-preview-desktop.png') });
    await manager.setViewportSize({ width: 320, height: 830 });
    assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth));
    if (process.env.AQUAOPS_TEAMS_SCREENSHOTS) await manager.screenshot({ path: path.join(process.env.AQUAOPS_TEAMS_SCREENSHOTS, 'teams-preview-mobile.png') });
    await optIn.uncheck();
    assert.ok(await dialog.locator('[data-teams-card]').isHidden());
    await manager.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.ok(await trigger.evaluate(el => el === document.activeElement));
    await trigger.click();
    await dialog.waitFor();
    assert.equal(await optIn.isChecked(), false);
    assert.ok(await submit.isDisabled());
    assert.equal(await revision(), before);
    await signIn(employee, 'demo.employee');
    assert.equal(await employee.getByRole('button', { name, exact: true }).count(), 0);
    assert.deepEqual(external, []);
    assert.deepEqual(errors, []);
    console.log('PASS opt-in Teams preview, verified generic reminder, hidden from employees, 320px layout and no external requests');
  } finally {
    if (browser) await browser.close();
    if (server) await new Promise(resolve => server.close(resolve));
    fs.rmSync(root, { recursive: true, force: true });
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
