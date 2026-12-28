'use strict';
// Use the single mobile section toggle when the links are collapsed.
module.exports=async function navigate(page,name){
 if(await page.locator('dialog[open]').count()){await page.keyboard.press('Escape');await page.locator('dialog[open]').waitFor({state:'hidden'});}
 const menu=page.locator('#section-menu');
 if(await menu.isVisible()&&await menu.getAttribute('aria-expanded')==='false')await menu.click();
 await page.getByRole('link',{name,exact:true}).first().click();
};
