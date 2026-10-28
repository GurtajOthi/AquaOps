'use strict';
// Exercise the visible category trigger before choosing a formerly flat route.
module.exports=async function navigate(page,name){
 if(await page.locator('dialog[open]').count()){await page.keyboard.press('Escape');await page.locator('dialog[open]').waitFor({state:'hidden'});}
 const visible=page.getByRole('link',{name,exact:true});
 if(await visible.count())return visible.first().click();
 const category=await page.locator('.navigation-menu').evaluateAll((menus,name)=>menus.find(m=>[...m.querySelectorAll('a')].some(a=>a.textContent===name))?.querySelector('summary')?.textContent,name);
 if(!category)throw Error('Navigation route is not available: '+name);
 await page.locator('.navigation-menu>summary').filter({hasText:category}).click();
 await page.getByRole('link',{name,exact:true}).first().click();
};
