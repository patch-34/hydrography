const bundled=document.getElementById('localAtlas');
const embedded=bundled?JSON.parse(bundled.textContent):null;
if(bundled)bundled.remove();
const region=JSON.parse(document.getElementById('atlasInfo').textContent);
const root=region.base;
async function resource(key,signal){
 let bytes;
 if(embedded){
  const raw=atob(embedded[key]);bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 }else{
  const result=await fetch(root+key+'.bin',{signal,credentials:'same-origin'});
  if(!result.ok)throw Error('HTTP '+result.status);
  bytes=new Uint8Array(await result.arrayBuffer())
 }
 if(bytes[0]!==31||bytes[1]!==139)throw Error('Unexpected tile response');
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 const value=await new Response(stream).json();
 if(key==='search')return value;
 if(value[0]!==key||value[1].length!==region.counts.length)throw Error('Wrong tile');
 return value[1]
}
const store=tileStore(region,resource);
let activeSet=null,desired=null,requestId=0,warmTimer,loadTimer,retryTimer,searchReady=false,searching=false;
const tileNote=$('tileNote'),tileText=$('tileText'),again=$('retry');
function message(label='',retry=false){
 tileText.textContent=label;again.hidden=!retry;tileNote.hidden=!label
}
function warmLater(){
 if(touring&&warmTimer)return;
 clearTimeout(warmTimer);
 if(!embedded)warmTimer=setTimeout(()=>{
  warmTimer=null;
  if(!desired||activeSet!==desired.signature)return;
  let warm=desired.neighbors;
  if(touring&&playing){
   const [x,y]=!chapter&&!repeat&&t+6>D?chapters[1].point((t+6-D)/D,width):trip.point(Math.min(1,(t+6)/D),width);
   const ahead=plan(region,{l:x-v.w/2,r:x+v.w/2,t:y-v.h/2,b:y+v.h/2});
   warm=[...new Set([...ahead.keys,...warm])].filter(k=>!desired.keys.includes(k)).slice(0,5)
  }
  store.prefetch(warm)
 },340)
}
const breathe=()=>new Promise(resolve=>setTimeout(resolve,0));
async function requestTiles(planNow,attempt=0){
 const token=++requestId;
 clearTimeout(retryTimer);clearTimeout(warmTimer);warmTimer=null;clearTimeout(loadTimer);
 desired=planNow;
 if(activeSet===planNow.signature){
  store.focus(planNow.keys).catch(()=>{});message();warmLater();return
 }
 if(committed>=0){
  $('notice').hidden=true;
  loadTimer=setTimeout(()=>{if(token===requestId)message('Загрузка карты…')},230)
 }
 try{
  const tables=await store.focus(planNow.keys);
  if(!tables||token!==requestId)return;
  const layers=[];
  for(let n=0;n<region.counts.length;n++){
   layers.push(stitch(tables,n));
   if(layers[n].length>2000){await breathe();if(token!==requestId)return}
  }
  if(token!==requestId)return;
  db.layers=layers;activeSet=planNow.signature;
  clearTimeout(loadTimer);message();warmLater();
  if(scoreWorker)try{scoreWorker.postMessage({rows:layers[0]})}catch{fallback()}
  paint(true);capture();
 }catch(e){
  if(token!==requestId)return;
  clearTimeout(loadTimer);
  if(attempt<2){
   message('Загрузка карты…');retryTimer=setTimeout(()=>requestTiles(desired,attempt+1),attempt?1600:450);
  }else{
   $('count').removeAttribute('aria-busy');$('notice').hidden=true;
   message(playing?'Звучит предыдущий участок. Карта не загрузилась.':'Не удалось загрузить участок карты.',true)
  }
 }
}
function follow(frame){
 const next=plan(region,frame);
 if(next.signature!==desired?.signature)requestTiles(next);
 else{desired=next;if(activeSet===next.signature)warmLater()}
}
function retryTiles(){
 if(desired&&activeSet!==desired.signature)requestTiles(desired);
 if(!searchReady)loadIndex()
}
again.onclick=retryTiles;
window.addEventListener('online',retryTiles);
async function loadIndex(){
 if(searching||searchReady)return;
 searching=true;const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);
 try{
  [db.places,db.rivers]=await resource('search',ctrl.signal);
  searchReady=true;
  if(W&&H){placeTitle();paint(changing)}
 }catch{}finally{
  searching=false;clearTimeout(timer);
  if(document.activeElement===q)search()
 }
}
async function downloadData(){
 const button=$('download');button.disabled=true;
 const label=button.textContent;
 try{
  if(!searchReady)await loadIndex();
  if(!searchReady)throw Error('Index unavailable');
  const keys=Object.keys(region.tiles).filter(k=>k.startsWith(region.levels[0]+'/'));
  const tables=[];
  for(const k of keys){
   button.textContent='Сборка данных · '+tables.length+' / '+keys.length;
   tables.push(await store.exportTile(k))
  }
  const {tiles,base,...meta}=region,blobs=[JSON.stringify(meta).slice(0,-1),',"layers":[',JSON.stringify(db.places)];
  for(let n=0;n<region.counts.length;n++){
   const rows=stitch(tables,n);
   if(rows.length!==region.counts[n])throw Error('Missing data');
   blobs.push(',',JSON.stringify(exportRows(rows,n)));await breathe()
  }
  blobs.push(']}');
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(blobs,{type:'application/json'}));
  link.download='Hydrography_Oka_OSM.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),6000);
  button.textContent=label
 }catch{button.textContent='Скачать данные ещё раз'}finally{button.disabled=false}
}
