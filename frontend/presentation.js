/* Apply the shared formatter to legacy/free-text display surfaces as they render.
   Data attributes, URLs, native values, raw JSON/code and exports are untouched. */
const AquaPresentation={
 refresh(root=document.body){
  const excluded='script,style,input,textarea,code,pre,[data-raw-format],[contenteditable="true"]';
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  for(const node of nodes){const parent=node.parentElement;if(!parent||parent.closest(excluded)||parent.matches('option:not([value])'))continue;const formatted=AquaFormat.text(node.data);if(formatted!==node.data)node.data=formatted;}
  const elements=root.querySelectorAll?.('[aria-label],[title]')||[];for(const element of elements){if(element.closest(excluded))continue;for(const key of ['aria-label','title'])if(element.hasAttribute(key)){const value=element.getAttribute(key),formatted=AquaFormat.text(value);if(value!==formatted)element.setAttribute(key,formatted);}}
 },
 start(){this.refresh();const pending=new Set();let queued=false;new MutationObserver(records=>{for(const record of records)pending.add(record.type==='characterData'?record.target.parentElement:record.target);if(queued)return;queued=true;queueMicrotask(()=>{queued=false;for(const root of pending)if(root?.isConnected)this.refresh(root);pending.clear();});}).observe(document.body,{childList:true,characterData:true,subtree:true});}
};
AquaPresentation.start();
