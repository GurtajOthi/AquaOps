'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright');
const {initializeDemo}=require('../tools/demo.cjs'),{createServer}=require('../server');
(async()=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'aqua-daybook-'));
  const fixture=await initializeDemo({root}), server=createServer({dataDir:fixture.dataDir});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1060}});
    page.setDefaultTimeout(6000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port);
    await page.locator('#demo-entry').click();
    await page.locator('.day-strip').waitFor();
    assert.equal(await page.locator('.day-strip strong').count(),4);
    assert.match(await page.locator('.day-strip strong').last().innerText(),/^\d+$/);
    await page.locator('#aqua-intelligence').waitFor({state:'attached'});
    if(process.argv.includes('--capture'))await page.screenshot({path:'docs/portfolio/manager.png'});
    for(const width of [1440,768,390,320]){
      await page.setViewportSize({width,height:900});
      const grid=await page.locator('.original-dashboard').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
      assert.equal(grid,width>840?2:1);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow '+width);
    }
    assert.equal(await page.locator('.navigation-menu').count(),0);
    await require('./navigation.cjs')(page,'Staff');
    await page.waitForURL('**/#staff');
    assert.equal(await page.locator('#section-menu').getAttribute('aria-expanded'),'false');
    const go=name=>require('./navigation.cjs')(page,name);
    await page.setViewportSize({width:1280,height:900});
    async function submit(kind,values){
      const f=page.locator('form[data-kind="'+kind+'"]').first();
      for(const [k,v] of Object.entries(values)){
        const input=f.locator('[name="'+k+'"]');
        if(await input.evaluate(el=>el.tagName==='SELECT'))await input.selectOption(v);
        else await input.fill(v);
      }
      const done=page.waitForResponse(r=>r.url().includes('/api/records/'+kind));
      await f.locator('[type=submit]').click();
      const response=await done;
      if(!response.ok())throw Error(await response.text());
      await page.waitForFunction(()=>!busy);
    }
    await go('Pool Operations');
    await page.locator('[data-action=edit][data-kind=facility]').first().click();
    await submit('facility',{batherLimit:'70'});
    await go('Daily bathers');
    await submit('bathers',{date:'2025-02-03',count:'71'});
    await page.getByText('Above maximum',{exact:true}).waitFor();
    await page.locator('[data-count-review]').first().click();
    await page.waitForFunction(()=>state.bathers[0]?.reviewedBy);
    await go('Training and drills');
    await submit('training',{date:'2025-02-04',topic:'Test rescue',hours:'2',attendees:['demo-staff-0','demo-staff-1']});
    assert.equal(await page.getByText('2.00',{exact:true}).count(),2);
    await go('Pool closures');
    await submit('closures',{area:'Training pool',closed:'2025-02-03T12:00',reason:'Fictional inspection'});
    await page.locator('[data-action=edit][data-kind=closures]').first().click();
    await submit('closures',{checks:'Fictional review',reopened:'2025-02-03T13:00'});
    await go('Tasks');
    await submit('tasks',{name:'Test backwash',due:'2025-02-03',category:'Maintenance',repeatDays:'30',status:'Completed'});
    await page.reload();
    await page.waitForFunction(()=>state.tasks.some(t=>t.previousMaintenance));
    assert.equal(await page.evaluate(()=>state.tasks.filter(t=>t.name==='Test backwash').length),2);
    await go('Dashboard');
    await page.locator('.today-list [data-chemistry-detail]').click();
    await page.getByText(/Langelier Saturation Index/).waitFor();
    await page.keyboard.press('Escape');
    const employee=await browser.newPage({viewport:{width:390,height:844}});
    employee.on('pageerror',e=>errors.push(e.message));
    await employee.goto('http://127.0.0.1:'+server.address().port);
    await employee.locator('[name=username]').fill('demo.employee');
    await employee.locator('[name=password]').fill(require('../tools/demo.cjs').password);
    await employee.getByRole('button',{name:'Sign in',exact:true}).click();
    await employee.locator('.guard-home').waitFor({timeout:8000});
    assert.equal(await employee.locator('.guard-home a').count(),4);
    assert.equal(await employee.locator('.employee-shortcuts').isVisible(),false);
    assert.equal(await employee.locator('a[href="#training"]').count(),0);
    if(process.argv.includes('--capture'))await employee.screenshot({path:'docs/portfolio/employee.png'});
    assert.deepEqual(errors,[]);
  }finally{await browser.close();await new Promise(r=>server.close(r));fs.rmSync(root,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
