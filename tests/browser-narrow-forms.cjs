'use strict';
const {chromium}=require(process.env.AQUAOPS_PLAYWRIGHT||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {initializeDemo,password}=require('../tools/demo.cjs'),{createServer}=require('../server');
(async()=>{
  const root=path.join(__dirname,'../test-data');fs.mkdirSync(root,{recursive:true});const fixture=await initializeDemo({root:fs.mkdtempSync(path.join(root,'narrow-forms-'))}),server=createServer({dataDir:fixture.dataDir});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;let browser;
  try{
    browser=await chromium.launch({headless:true,...(process.env.AQUAOPS_BROWSER_CHANNEL?{channel:process.env.AQUAOPS_BROWSER_CHANNEL}:{})});const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'America/Toronto'}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
    const settled=p=>p.waitForFunction(()=>typeof busy==='boolean'&&!busy);
    await page.goto(base);await page.locator('form[data-kind="login"] [name="username"]').fill('demo.manager');await page.locator('form[data-kind="login"] [name="password"]').fill(password);await page.getByRole('button',{name:'Sign in',exact:true}).click();await settled(page);
    // The create menu belongs with the other header controls. Appending it to the secondary
    // navigation strip, which is empty on most pages, left it floating alone under the header.
    assert.equal(await page.locator('#session-bar #quick-actions').count(),1);
    assert.equal(await page.locator('.secondary-nav #quick-actions').count(),0);
    for(const width of [390,320]){
      await page.setViewportSize({width,height:844});await page.locator('#quick-actions > summary').click();
      const menu=await page.locator('#quick-actions .quick-menu').boundingBox();assert.ok(menu&&menu.x>=-1&&menu.x+menu.width<=width+1,`The create menu leaves the ${width}px viewport: ${JSON.stringify(menu)}`);
      await page.keyboard.press('Escape');assert.equal(await page.locator('#quick-actions').getAttribute('open'),null);
      // Manager forms with long labels and option lists must stay inside the viewport.
      for(const route of ['documents','people','staff','operations','inventory','incidents']){
        await page.goto(base+'/#'+route);await settled(page);
        const layout=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,wide:[...document.querySelectorAll('#content *')].filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.left<-1)&&!el.closest('dialog,.table-wrapper,.schedule-scroll');}).slice(0,3).map(el=>el.tagName+(el.className?'.'+el.className:''))}));
        assert.ok(layout.overflow<=1,`#${route} overflows the ${width}px viewport by ${layout.overflow}px${layout.wide.length?': '+layout.wide.join(', '):''}`);
      }
    }
    assert.deepEqual(errors,[]);console.log('PASS header create menu placement, in-view menu at 390/320px, and manager form containment at 390/320px; zero page errors');
  }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
