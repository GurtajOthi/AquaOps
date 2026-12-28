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
    assert.deepEqual(errors,[]);
  }finally{await browser.close();await new Promise(r=>server.close(r));fs.rmSync(root,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
