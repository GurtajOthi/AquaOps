/* Coordinated native-details menus preserve built-in keyboard toggle semantics. */
const AquaMenus={
 selector:'.notification-menu,.account-menu,#quick-actions,.navigation-menu,.getting-started',
 closeOutside(target){for(const menu of document.querySelectorAll(this.selector))if(!menu.contains(target))menu.open=false;},
 closeAll(){for(const menu of document.querySelectorAll(this.selector))menu.open=false;}
};
document.addEventListener('click',e=>{const target=e.target instanceof Element?e.target:e.target.parentElement;if(!target)return;AquaMenus.closeOutside(target);const action=target.closest('a');if(action){const menu=action.closest(AquaMenus.selector);if(menu)menu.open=false;}});
document.addEventListener('toggle',e=>{if(e.target.matches?.(AquaMenus.selector)&&e.target.open)AquaMenus.closeOutside(e.target);},true);
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const open=[...document.querySelectorAll(AquaMenus.selector)].filter(menu=>menu.open);if(!open.length)return;const owner=open.find(menu=>menu.contains(document.activeElement))||open.at(-1);AquaMenus.closeAll();owner.querySelector('summary')?.focus();e.preventDefault();});

// Arrow keys move through the current flat category; native summary keeps Enter/Space.
document.addEventListener('keydown',e=>{if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;const menu=document.activeElement?.closest('.navigation-menu');if(!menu)return;menu.open=true;const items=[...menu.querySelectorAll('a')];if(!items.length)return;const index=items.indexOf(document.activeElement),next=e.key==='Home'?0:e.key==='End'?items.length-1:e.key==='ArrowDown'?(index+1)%items.length:(index<=0?items.length-1:index-1);items[next].focus();e.preventDefault();});
