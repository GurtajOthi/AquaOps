'use strict';
const {chromium}=require(process.env.AQUAOPS_PLAYWRIGHT||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {initializeDemo,password}=require('../tools/demo.cjs'),{createServer}=require('../server');
(async()=>{
  const root=path.join(__dirname,'../test-data');fs.mkdirSync(root,{recursive:true});const fixture=await initializeDemo({root:fs.mkdtempSync(path.join(root,'chemistry-browser-'))}),server=createServer({dataDir:fixture.dataDir});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;let browser;
  try{
    browser=await chromium.launch({headless:true,...(process.env.AQUAOPS_BROWSER_CHANNEL?{channel:process.env.AQUAOPS_BROWSER_CHANNEL}:{})});const manager=await browser.newPage({viewport:{width:1280,height:900}}),employee=await browser.newPage({viewport:{width:390,height:844}}),errors=[];for(const p of [manager,employee]){p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());}
    const settled=p=>p.waitForFunction(()=>typeof busy==='boolean'&&!busy);
    async function form(p,selector,data,button){const f=typeof selector==='string'?p.locator(selector):selector;await f.waitFor();for(const [name,value]of Object.entries(data)){const el=f.locator(`[name="${name}"]`);if(await el.evaluate(e=>e.tagName==='SELECT'))await el.selectOption(String(value));else await el.fill(String(value));}assert.deepEqual(await f.evaluate(f=>[...f.elements].filter(e=>e.willValidate&&!e.checkValidity()).map(e=>e.name)),[]);const wait=p.waitForResponse(r=>r.url().includes('/api/')&&r.request().method()==='POST'||r.url().includes('/api/records/')&&r.request().method()==='PUT');await f.getByRole('button',{name:button,exact:true}).click();const r=await wait;assert.ok(r.ok(),await r.text());await settled(p);}
    async function nav(p,name){await require('./navigation.cjs')(p,name);await p.locator('nav a[aria-current="page"]').filter({hasText:name}).first().waitFor({state:"attached"});await settled(p);}
    async function login(p,username){await p.goto(base);await form(p,'form[data-kind="login"]',{username,password},'Sign in');}
    await login(manager,'demo.manager');await nav(manager,'Pool Operations');await form(manager,'form[data-kind="portal-chemistry-parameters"]:not(:has(input[name="id"]))',{name:'Browser ORP',unit:'mV',minimum:650,maximum:850,notes:'Fictional browser test procedure; not operating guidance',required:'true',active:'true'},'Add reviewed parameter');const id=await manager.evaluate(()=>state.chemistryParameters.find(p=>p.name==='Browser ORP').id);
    await form(manager,'form[data-kind="chemistry"]',{chlorine:2,ph:7.4,temperature:28,alkalinity:90,notes:'Manager extra reading',['extra-'+id]:600},'Add record');await nav(manager,'Dashboard');assert.match(await manager.locator('.chemistry-warning').innerText(),/Browser ORP 600/);await manager.locator('.additional-reading summary').click();assert.match(await manager.locator('.additional-reading').innerText(),/600 mV/);
    await login(employee,'demo.employee');await nav(employee,'Daily Operations');await form(employee,'form[data-kind="portal-chemistry"]',{chlorine:2.1,ph:7.4,temperature:28,alkalinity:90,notes:'Employee extra reading',['extra-'+id]:720},'Save chemistry reading');assert.equal(await employee.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await nav(manager,'Reports');await manager.locator('#analytics-metric').selectOption('extra:'+id);await manager.locator('svg.chemistry-trend').filter({has:manager.locator('title',{hasText:'Browser ORP recorded history'})}).waitFor();await manager.getByText('View chart data',{exact:true}).click();assert.match(await manager.locator('#report-analytics details').first().innerText(),/720/);assert.match(await manager.locator('#report-analytics details').first().innerText(),/600/);await manager.locator('#report-filter').selectOption('Chemistry');const exported=manager.waitForEvent('download');await manager.getByRole('button',{name:'Export filtered CSV'}).click();assert.match(fs.readFileSync(await (await exported).path(),'utf8'),/Browser ORP: 720 mV/);
    await nav(manager,'Pool Operations');const definition=manager.locator('form[data-kind="portal-chemistry-parameters"]').filter({has:manager.locator(`input[name="id"][value="${id}"]`)});await definition.locator('xpath=..').locator('summary').click();await form(manager,definition,{active:'false'},'Save parameter changes');assert.equal(await manager.locator(`form[data-kind="chemistry"] [name="extra-${id}"]`).count(),0);
    const saved=manager.locator('tr').filter({hasText:'Employee extra reading'});await saved.getByRole('button',{name:'Edit',exact:true}).click();await form(manager,'form[data-kind="chemistry"]',{notes:'Retained archived parameter context'},'Save changes');assert.equal(await manager.evaluate(id=>state.chemistry.find(r=>r.notes==='Retained archived parameter context').additional.find(x=>x.parameterId===id).value,id),720);
    // Exercise the native reading selector on narrow manager screens.
    const followUp = manager.locator('form[data-kind="chemistryactions"]');
    const sourceId = await manager.evaluate(() => state.chemistry.find(r => r.notes === 'Retained archived parameter context').id);
    await followUp.locator(`select[name="readingId"] option[value="${sourceId}"]`).waitFor({state:'attached'});
    for (const width of [390, 320]) {
      await manager.setViewportSize({width, height:844});
      const overflow = await followUp.evaluate(el => ({
        viewport: document.documentElement.scrollWidth - innerWidth,
        form: el.scrollWidth - el.clientWidth,
      }));
      assert.ok(overflow.viewport <= 1 && overflow.form <= 1, `Chemistry follow-up overflows at ${width}px: ${JSON.stringify(overflow)}`);
      await followUp.getByRole('button', {name:'Add record', exact:true}).scrollIntoViewIfNeeded();
      assert.ok(await followUp.getByRole('button', {name:'Add record', exact:true}).isVisible());
    }
    const action = 'Fictional mobile follow-up';
    await form(manager, followUp, {readingId:sourceId, action}, 'Add record');
    assert.equal(await manager.evaluate(action => state.chemistryactions.find(r => r.action === action)?.readingId, action), sourceId);
    await nav(employee,'My Dashboard');await nav(employee,'Daily Operations');assert.equal(await employee.locator(`[name="extra-${id}"]`).count(),0);assert.deepEqual(errors,[]);console.log('PASS reviewed custom chemistry definition, out-of-range save/alert, authorized employee reading, fresh cross-role history, custom trend/CSV, archive and preserved snapshots; phone layout; zero page errors');
  }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
