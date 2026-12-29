// A listening link contains no recording, server-side ID or browser storage.
// The atlas revision and format are versioned independently of UI releases.
function listeningCodec(atlas,fields,defaults){
 const keys=Object.keys(fields),prefix='#listen=';
 const integer=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
 const id=x=>integer(x,0,atlas.counts[0]-1);
 function encode({x,y,w,h,time,flow,lad,repeat,limit,pins,channels,style,terrainMode=2,speed=1,waves}){
  const changes=[];
  keys.forEach((key,i)=>{if(style[key]!==defaults[key])changes.push(i,style[key])});
  const flags=+flow+2*lad+4*repeat;
  const raw=[2,atlas.revision,x,y,w,h,Math.round(time*1000),flags,limit,pins,channels,changes,terrainMode];
  // Keep normal-speed links readable by older copies of the map.
  if(waves){raw[0]=4;raw.push(speed,waves)}
  else if(speed!==1){raw[0]=3;raw.push(speed)}
  return prefix+btoa(JSON.stringify(raw)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 }
 function decode(hash){
  if(typeof hash!=='string'||hash.length>4096||!hash.startsWith(prefix))return null;
  try{
   const body=hash.slice(prefix.length);
   if(!/^[A-Za-z0-9_-]+$/.test(body))return null;
   const data=JSON.parse(atob(body.replaceAll('-','+').replaceAll('_','/')));
   if(!Array.isArray(data)||!integer(data[0],1,4)||data.length!==11+data[0])return null;
   if(data[0]>=2&&!integer(data[12],0,2))return null;
   if(data[0]>=3&&!speeds.includes(data[13]))return null;
   const [version,rev,x,y,w,h,ms,flags,limit,pins,channels,changes]=data;
   const [l,t,r,b]=atlas.centerBounds;
   if(rev!==atlas.revision||![x,y,w,h].every(Number.isFinite)||
      x<l||x>r||y<t||y>b||w<650||h<=0||w/h<.05||w/h>20||
      w>Math.max(atlas.overview[2],atlas.overview[3]*w/h)+.01||
      !integer(ms,0,300000)||!integer(flags,0,7)||!integer(limit,1,12))return null;
   if(!Array.isArray(channels)||channels.length>limit||!Array.isArray(pins)||
      pins.length>limit||new Set(pins).size!==pins.length)return null;
   const ids=new Set(),slots=new Set();
   for(const row of channels){
    if(!Array.isArray(row)||row.length!==3)return null;
    const [key,slot,mix]=row;
    if(!id(key)||!integer(slot,0,Math.max(6,channels.length)-1)||!integer(mix,0,2)||
       ids.has(key)||slots.has(slot))return null;
    ids.add(key);slots.add(slot)
   }
   if(!pins.every(n=>ids.has(n))||!Array.isArray(changes)||changes.length%2||changes.length>2*keys.length)return null;
   // Pre-selector links encoded timbres implicitly through slot numbers.
   const waves=version===4?data[14]:channels.map(([,slot])=>[0,1,0,1,2,0][slot%6]);
   if(!Array.isArray(waves)||waves.length!==channels.length||!waves.every(n=>integer(n,0,4)))return null;
   const style={...defaults};
   for(let i=0;i<changes.length;i+=2){
    const k=changes[i],value=changes[i+1];
    if(!integer(k,0,keys.length-1))return null;
    const prop=keys[k],f=fields[prop];
    if(f.color?typeof value!=='string'||!/^#[a-f0-9]{6}$/i.test(value):
       !Number.isFinite(value)||value<(f.min||0)||value>f.max||Math.abs(value/f.step-Math.round(value/f.step))>.0001)return null;
    style[prop]=value
   }
   return {waves,speed:version>=3?data[13]:1,terrainMode:version===1?0:data[12],x,y,w,h,time:ms/1000,flow:!!(flags&1),lad:!!(flags&2),repeat:!!(flags&4),limit,pins,channels,style}
  }catch{return null}
 }
 return {encode,decode,prefix}
}

const listening=(()=>{
 const codec=listeningCodec(region,skin.fields,skin.defaults);
 let frame=null,restore=null,theme=null,themeHandler=null,noteTimer;
 const input=$('shareURL'),dialog=$('shareFallback'),note=$('shareStatus');
 function say(text){
  clearTimeout(noteTimer);note.textContent=text;note.hidden=false;
  noteTimer=setTimeout(()=>{note.hidden=true},3700)
 }
 function link(){
  const channels=chosen.map(r=>[r.q.id,r.slot,solos.has(riverKey(r))?1:mutes.has(riverKey(r))?2:0]);
  const hash=codec.encode({x:cx,y:cy,w:v.w,h:v.h,time:t,flow,lad,repeat,speed,limit,pins,channels,waves:chosen.map(waveOf),terrainMode:terrain.mode,style:inkSet});
  if(!codec.decode(hash))return null;
  // A file URL is local to the sender. Offline builds point to the hosted map.
  const url=new URL(embedded||location.hostname==='rivers.patch34.com'?'https://rivers.patch34.com/':location.href);
  url.hash=hash;url.search=english?'?lang=en':'';
  return url.href
 }
 on('share',async()=>{
  if(!v||scrubbing||changing||running||pending||committed!==rev||desired?.signature!==activeSet){
   say(tr('Карта ещё обновляется. Попробуй ещё раз через секунду.'));return
  }
  const url=link(),stamp=fmt(t);
  if(!url){say(tr('Не удалось сохранить вид. Измени размер окна и попробуй ещё раз.'));return}
  try{
   await navigator.clipboard.writeText(url);
   say(tr('Ссылка скопирована · ')+stamp)
  }catch{
   input.value=url;dialog.showModal();input.focus();input.select()
  }
 });
 on('shareClose',()=>dialog.close());
 input.onclick=()=>input.select();
 function measure(){
  const size=$('mapSize');
  const w=size.clientWidth||map.clientWidth,h=size.clientHeight||map.clientHeight;
  if(!w||!h||!frame)return [w,h];
  const fit=Math.min(w/frame.w,h/frame.h);
  const a=frame.w*fit,b=frame.h*fit;
  for(const el of [map,overlay]){el.style.width=a+'px';el.style.height=b+'px'}
  return [a,b]
 }
 function release(preserveScale=true){
  if(!frame)return;
  const scale=width/W;
  frame=restore=null;
  for(const el of [map,overlay]){el.style.width='';el.style.height=''}
  [W,H]=measure();
  if(preserveScale)width=W*scale
 }
 function open(hash,initial=false){
  const state=codec.decode(hash);
  if(!state){say(tr('Не удалось открыть участок. Проверь, целиком ли скопирована ссылка.'));return false}
  if(playing)stop();
  clearTimeout(waitMap);clearTimeout(traverse);cancelAnimationFrame(redraw);
  traverse=redraw=0;changing=scrubbing=false;pending=null;targetId=null;generation++;
  terrain.set(state.terrainMode);frame=restore=state;theme=state.style;themeHandler?.(theme);
  cx=state.x;cy=state.y;width=state.w;t=state.time;flow=state.flow;lad=state.lad;
  selectSpeed(state.speed);repeat=state.repeat;limit=state.limit;limitEl.value=String(limit);pins=state.pins.slice();
  liveHz=liveGain=null;solos.clear();mutes.clear();timbres.clear();mixMask=4095;
  $('play').disabled=true;seek.disabled=true;ui();modes();caption();closeSearch();
  if(!initial){[W,H]=measure();rev++;finish()}
  return true
 }
 function before(job){
  if(!restore)return;
  // A pan can leave the same channel on a different oscillator than a fresh load.
  job.prior=restore.channels.map(([id,slot])=>({slot,q:{id,name:''}}));
  job.live=true;job.frequencies=null
 }
 function after(){
  if(!restore)return;
  const {channels,waves}=restore;restore=null;
  channels.forEach(([id],i)=>timbres.set(id,waves[i]));
  let mismatch=channels.length!==chosen.length;
  for(const [id,slot,mode] of channels){
   const r=chosen.find(r=>r.q.id===id);
   if(!r||r.slot!==slot)mismatch=true;
   if(r&&mode)(mode===1?solos:mutes).add(riverKey(r))
  }
  if(mismatch)say(tr('Карта изменилась. Часть голосов могла измениться.'))
 }
 window.addEventListener('hashchange',()=>{if(location.hash.startsWith(codec.prefix))open(location.hash)});
 return {before,after,measure,release,get frame(){return frame},
  init:()=>location.hash.startsWith(codec.prefix)&&open(location.hash,true),
  bindTheme(fn){themeHandler=fn;if(theme)fn(theme)}
 }
})();
