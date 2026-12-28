// Keep native Space activation on controls reached by keyboard. Pointer clicks
// on map controls should leave the transport shortcut available.
function bindTransportKeys(doc, toggle){
 let keyboardFocus=false;
 doc.addEventListener('pointerdown',()=>{keyboardFocus=false},true);
 doc.addEventListener('keydown',e=>{
  if(e.key==='Tab'||e.key==='ArrowUp'||e.key==='ArrowDown')keyboardFocus=true;
  if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
  if(e.code!=='Space'&&e.key!==' '&&e.key!=='Spacebar')return;
  const el=e.target?.closest?e.target:doc.activeElement;
  if(doc.querySelector('dialog[open]')||el?.isContentEditable||
    el?.closest('textarea,select,input:not(#seek),[role="textbox"],[contenteditable="true"],#results'))return;
  if(keyboardFocus&&el?.closest('button,a[href],[role="button"]')&&!el.closest('#play,#edPlay'))return;
  e.preventDefault();
  if(!e.repeat)toggle()
 })
}
bindTransportKeys(document,()=>{if(!scrubbing&&!$('play').disabled)$('play').click()});
