const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../src/keyboard.js'),'utf8');
const events={};let open=false,presses=0,disabled=false;
const doc={addEventListener:(type,fn)=>events[type]=fn,querySelector:()=>open};
const control={click:()=>presses++,get disabled(){return disabled}};
Function('document','$','scrubbing',src)(doc,id=>{assert.equal(id,'play');return control},false);
function check(changes,handled,toggle){
 const prev=presses;let prevented=false;
 events.keydown({code:'Space',key:' ',preventDefault(){prevented=true},...changes});
 assert.equal(prevented,handled);assert.equal(presses-prev,toggle?1:0)
}
const target=selector=>({closest:s=>s.split(',').includes(selector)});
check({},true,true);check({repeat:true},true,false);check({key:' ',code:''},true,true);
for(const mod of ['ctrlKey','metaKey','altKey','shiftKey','isComposing','defaultPrevented'])check({[mod]:true},false,false);
for(const s of ['input:not(#seek)','textarea','select','#results','[role="textbox"]'])check({target:target(s)},false,false);
check({target:{isContentEditable:true,closest:()=>false}},false,false);
check({target:target('#seek')},true,true);open=true;check({},false,false);open=false;
disabled=true;check({},true,false);disabled=false;
check({code:'Tab',key:'Tab'},false,false);check({target:target('button')},false,false);
events.pointerdown();check({target:target('button')},true,true);
console.log('Space toggles once, respects keyboard navigation, editing, dialogs and disabled playback.');
