// Optional DOM integration test. Run with jsdom installed and map.html built.
const {JSDOM}=require('jsdom'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),pub=path.join(root,fs.existsSync(path.join(root,'public'))?'public':'dist');
const html=fs.readFileSync(path.join(pub,'map.html'),'utf8');
const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
const origin='https://local.test/map.html';
function launch(hash,width,height,localLimit=8,configure){
 const d=new JSDOM(html,{url:origin+hash,pretendToBeVisual:true,runScripts:'outside-only'});
 const w=d.window,$=id=>w.document.getElementById(id);
 w.localStorage.setItem('rs.poly',String(localLimit));
 let clipboard='',audio,observer;
 w.navigator.clipboard={writeText:async s=>{clipboard=s}};
 w.document.fonts={ready:Promise.resolve()};
 const ctx=new Proxy({measureText:s=>({width:s.length*9})},{get:(o,k)=>o[k]||(()=>{})});
 w.HTMLCanvasElement.prototype.getContext=()=>ctx;
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false};
 for(const k of ['clientWidth','clientHeight'])Object.defineProperty(w.HTMLElement.prototype,k,{get(){
  if(this.id==='graph')return k==='clientWidth'?395:190;
  return k==='clientWidth'?width:height
 }});
 Object.assign(w,{Blob,Response,DecompressionStream,AbortController,
  ResizeObserver:class{constructor(fn){observer=fn}observe(){}},
  fetch:async p=>new Response(fs.readFileSync(path.join(pub,p))),
  AudioContext:class{sampleRate=48000;createScriptProcessor(size){return audio={size,connect(){}}}resume(){return Promise.resolve()}}});
 const blobs=new Map();
 w.Worker=class{
  constructor(url){this.fn=blobs.get(url).text().then(source=>Function('postMessage','let onmessage;'+source+';return onmessage;')(m=>setImmediate(()=>this.onmessage({data:m}))))}
  postMessage(msg){const data=structuredClone(msg);this.fn.then(fn=>fn({data}))}
  terminate(){}
 };
 w.URL.createObjectURL=b=>{blobs.set('blob:test',b);return 'blob:test'};w.URL.revokeObjectURL=()=>{};
 configure?.(w);
 w.eval(html.split('<script>').pop().split('</script>')[0]+`;
  window.qa=()=>({ready:activeSet&&activeSet===desired.signature&&rev===committed&&!running&&!pending&&!changing&&searchReady,
    playing,speed,cx,cy,width,W,H,frame:v,t,flow,lad,limit,repeat,pins,chosen:chosen.map(r=>[r.q.id,r.slot,r.detail,solos.has(riverKey(r)),mutes.has(riverKey(r))]),
    waves:chosen.map(waveOf),voices,style:inkSet,locked:!!listening.frame,codec:listeningCodec(region,skin.fields,skin.defaults)});
  window.edit=()=>{inkSet.river='#3a79ba';inkSet.glowOpacity=46};`);
 async function ready(){
  for(let i=0;i<800;i++){if(w.qa().ready)return;await wait(20)}
  throw Error($('tileText').textContent||'Not ready')
 }
 async function copy(){
  clipboard='';await $('share').onclick();assert(clipboard.startsWith(origin+'#listen='),$('shareStatus').textContent);
  return new URL(clipboard).hash
 }
 return {w,$,ready,copy,resize:(x,y)=>{width=x;height=y;observer()},tick:()=>audio.onaudioprocess({outputBuffer:{getChannelData:()=>new Float32Array(audio.size)}})}
}
function compare(a,b){
 for(const key of ['cx','cy','width','frame','flow','lad','speed','repeat','limit','pins','chosen','waves','style']){
  assert.equal(JSON.stringify(a[key]),JSON.stringify(b[key]),key)
 }
 assert(Math.abs(a.t-b.t)<=.00051);assert(!b.playing&&b.locked);
 for(let i=0;i<a.voices.length;i++)for(const key of ['hz','vol']){
  assert(Buffer.from(a.voices[i][key].buffer).equals(Buffer.from(b.voices[i][key].buffer)),key+' mismatch on voice '+i)
 }
}
module.exports={launch,wait};
if(require.main===module)(async()=>{
 const sender=launch('#lena',934,685);
 const {w,$,ready,copy}=sender;
 await ready();w.edit();
 $('polyphony').value='11';$('polyphony').onchange();await ready();
 $('play').click();await wait(70);sender.tick();
 $('base').onkeydown({key:'ArrowRight',preventDefault(){}});await wait(250);await ready();
 $('voices').querySelectorAll('.river')[2].click();await ready();
 $('voices').querySelectorAll('.solo')[0].click();$('voices').querySelectorAll('.solo')[3].click();
 $('voices').querySelectorAll('.mute')[1].click();$('repeat').click();
 $('seek').value='119.2';$('seek').oninput();sender.tick();
 const aTerrain=b=>['Светлая','Отмывка','Физическая'].indexOf(b.getAttribute('aria-label'));
 const switcher=$('terrainMode'),before=w.qa();
 assert.equal(switcher.querySelector('[data-terrain=physical]').getAttribute('aria-pressed'),'true');
 assert(!$('paletteBtn')&&!$('editorBox')&&!$('edDialog'));
 for(const index of [0,2,1]){
  switcher.children[index].click();const current=w.qa();
  assert.equal(switcher.children[index].getAttribute('aria-pressed'),'true');
  assert.equal(aTerrain(switcher.children[index]),w.qa().codec.decode(await copy()).terrainMode);
  assert.equal(before.t,current.t);assert.equal(current.playing,true);
  assert.equal(before.voices,current.voices);assert.deepEqual(current.chosen,before.chosen)
 }
 const changeWave=(i,value)=>{
  const el=$('voices').querySelectorAll('.waveControl select')[i];
  el.value=String(value);el.dispatchEvent(new w.Event('change',{bubbles:true}))
 };
 const soloState=w.qa();
 assert(soloState.waves.filter(x=>x===4).length<=1);
 assert(new Set(soloState.waves).size>=2);
 for(const [i,x] of soloState.waves.entries()){
  if(x===4)assert(Math.max(...soloState.voices[i].hz)<=270);
  if(x===3)assert(Math.max(...soloState.voices[i].hz)<=1000)
 }
 const menu=$('voices').querySelector('.waveControl select');
 assert.deepEqual(Array.from(menu.options,o=>+o.value),[0,1,3,2,4]);
 changeWave(2,3);changeWave(3,4);changeWave(4,0);
 changeWave(0,2);changeWave(1,1);
 assert.equal(w.qa().t,soloState.t);assert(w.qa().playing);
 assert.deepEqual(w.qa().chosen,soloState.chosen);assert.equal(w.qa().voices,soloState.voices);
 assert.deepEqual(Array.from(w.qa().waves.slice(0,5)),[2,1,3,4,0]);
 const original=await copy(),old=w.qa();
 assert.equal(old.codec.decode(original).speed,1);
 const buttons=[...$('speed').children];
 assert.deepEqual(buttons.map(b=>+b.value),[.5,1,2,4,8,12,24]);
 for(const b of buttons){
  const s=w.qa();b.click();
  assert.equal(s.t,w.qa().t);assert.equal(s.voices,w.qa().voices);
  assert(w.qa().playing);assert.equal(b.getAttribute('aria-pressed'),'true');
  sender.tick();assert(Math.abs(w.qa().t-s.t-2048*Number(b.value)/48000)<1e-6)
 }
 assert.equal($('cycleTime').textContent,'12,5 с');
 const first=await copy(),a=w.qa();
 assert(a.playing&&a.pins.length&&a.chosen.some(r=>r[3])&&a.chosen.some(r=>r[4]));
 assert(!a.codec.decode('#listen=xx')&&!a.codec.decode(first.slice(0,-5)));
 const body=JSON.parse(Buffer.from(first.slice(8),'base64url').toString());
 assert.equal(body[0],4);assert.equal(body[12],1);assert.equal(body[13],24);
 for(const rate of [-1,0,'24',3,48,null]){
  const bad=body.slice();bad[13]=rate;
  assert.equal(a.codec.decode('#listen='+Buffer.from(JSON.stringify(bad)).toString('base64url')),null)
 }
 const legacy=body.slice(0,12);legacy[0]=1;
 assert.equal(a.codec.decode('#listen='+Buffer.from(JSON.stringify(legacy)).toString('base64url')).terrainMode,0);
 for(const [i,val] of [[12,3],[12,0.9],[1,-1],[2,null],[4,-5],[5,0],[6,300001],[8,30],[9,[9999999]],[10,[[1,1,0],[2,1,2]]],[11,[1,'bad']]]){
  const bad=body.slice();bad[i]=val;
  assert.equal(a.codec.decode('#listen='+Buffer.from(JSON.stringify(bad)).toString('base64url')),null)
 }
 const other=launch(first,655,997,3);
 await other.ready();compare(a,other.w.qa());
 assert.equal(other.$('terrainMode').children[1].getAttribute('aria-pressed'),'true');
 assert.equal(other.w.localStorage.getItem('hydro.terrain'),null);
 assert.equal(await other.copy(),first);assert.equal(other.w.localStorage.getItem('rs.poly'),'3');
 other.resize(1307,514);await other.ready();compare(a,other.w.qa());
 assert.equal(other.$('terrainMode').children[1].getAttribute('aria-pressed'),'true');
 assert.equal(other.w.localStorage.getItem('hydro.terrain'),null);
 // Explicitly exercise a non-canonical slot order after a pan.
 other.w.location.hash=original;await wait(40);await other.ready();compare(old,other.w.qa());
 const slotData=JSON.parse(JSON.stringify(body));
 for(const row of slotData[10])row[1]=slotData[10].length-1-row[1];
 other.w.location.hash='#listen='+Buffer.from(JSON.stringify(slotData)).toString('base64url');
 await wait(40);await other.ready();
 const reversed=other.w.qa();
 assert.equal(reversed.chosen[0][0],a.chosen.at(-1)[0]);
 other.resize(1140,730);await other.ready();compare(reversed,other.w.qa());
 for(const [mode,tune] of [[1,0],[1,1],[0,0]]){
  $('mode').children[mode].click();$('tune').children[tune].click();await ready();sender.tick();
  $('seek').value='60';$('seek').oninput();sender.tick();
  assert(Math.abs(w.qa().t-61.024)<1e-6);
  const hash=await copy(),snapshot=w.qa();
  other.w.location.hash=hash;await wait(40);await other.ready();compare(snapshot,other.w.qa())
 }
 other.w.dispatchEvent(new other.w.Event('pagehide'));
 assert.equal(other.w.localStorage.getItem('patch34.hydro.appearance.v3'),null);
 other.$('plus').click();await other.ready();assert(!other.w.qa().locked);
 other.w.location.hash='#dateline';await wait(50);await other.ready();
 other.w.navigator.clipboard.writeText=async()=>{throw Error('Clipboard denied')};
 await other.$('share').onclick();assert(other.$('shareFallback').open);
 assert(other.w.qa().codec.decode(new URL(other.$('shareURL').value).hash));
 console.log('PASS',a.voices.length,'voices,',first.length,'hash characters, four modes, exact tracks, changed aspect, mix, styling and clipboard fallback');
 w.close();other.w.close()
})().catch(e=>{console.error(e.stack.slice(0,600));process.exit(1)})
