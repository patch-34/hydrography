// One raster, two synchronized renderings. West and north slopes face the light.
// Derivatives use physical distances at this latitude, even at the date line.
function reliefPixels(grid,stride,edge,n,metres){
 const bands=[[-45,130,179,149],[40,146,192,155],[125,164,200,152],[230,186,211,155],
  [420,211,218,161],[680,225,213,163],[1050,221,192,147],[1600,201,159,119],
  [2250,173,132,106],[2900,192,167,149],[3750,233,231,224],[4700,250,251,252]];
 const out=new Uint8ClampedArray(8*n*n);
 const slope=Math.max(.016,Math.min(.092,.056*Math.pow(50/metres,.32)));
 const light=(i,d)=>{
  const x=grid[i+d]-grid[i-d],y=grid[i+stride*d]-grid[i-stride*d],a=2*d*metres*slope;
  return ((.68*x+.73*y)+.27*a)/Math.sqrt(a*a+x*x+y*y)-.27
 };
 const depth=Math.max(7,metres*.15);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y+edge)*stride+x+edge,h=grid[i],k=4*(2*n*y+x),j=k+n*4;
  const sea=h<=-32||h===0;
  const ridge=(h-(grid[i-8]+grid[i+8]+grid[i-stride*8]+grid[i+stride*8])*.25)/depth;
  const s=sea?0:54*(.30*light(i,1)+.43*light(i,3)+.27*light(i,8))+8*Math.tanh(ridge);
  let b=1;
  while(b<bands.length-1&&h>bands[b][0])b++;
  const lo=bands[b-1],hi=bands[b],f=Math.min(1,Math.max(0,(h-lo[0])/(hi[0]-lo[0])));
  const gray=sea?211:229-Math.min(15,Math.max(0,h)*.009)+s*.79;
  out[k]=gray;out[k+1]=gray+(sea?12:3);out[k+2]=gray+(sea?20:4);out[k+3]=255;
  for(let c=0;c<3;c++)out[j+c]=sea?[174,209,224][c]:lo[c+1]+f*(hi[c+1]-lo[c+1])+s;
  out[j+3]=255
 }
 return out
}
function groundStep(z,y,n){
 return 40075016.686/(2**z*n*Math.cosh(Math.PI*(1-2*(y+.5)/2**z)))
}
const terrain=(()=>{
 const names=['plain','gray','physical'],picker=$('terrainMode'),preference='hydro.terrain';
 const local=$('localRelief'),files=local?JSON.parse(local.textContent):null;
 local?.remove();
 let ready=true;
 let mode=2,queued=0,delay,active='',requests=null,budget=110;
 function set(n){
  mode=n;
  for(const b of picker.children)b.setAttribute('aria-pressed',b.dataset.terrain===names[mode]?'true':'false');
 }
 let initial=new URLSearchParams(location.search).get('terrain');
 try{initial=initial||localStorage.getItem(preference)}catch{}
 set(names.includes(initial)?names.indexOf(initial):2);
 [...picker.children].forEach(b=>b.onclick=()=>{
  set(names.indexOf(b.dataset.terrain));try{localStorage.setItem(preference,names[mode])}catch{}
  if(v)paint(changing)
 });
 const atlas=region.relief,images=new Map(),packs=new Map(),waiting=new Set(),retry=new Map();
 // A failed height request must not leave a stationary viewport blank.
 // Retry once without interaction. Further attempts wait for a gesture or
 // a network recovery. This code never touches the score or audio engine.
 const retried=new Set();
 let recovery=0;
 function recover(online=false){
  clearTimeout(recovery);recovery=0;
  if(online){retry.clear();retried.clear()}
  else for(const [key,until] of retry){
   if(!retried.has(key)){retry.delete(key);retried.add(key)}
  }
  if(!mode||!v||!inkSet.relief)return;
  schedule([]);refresh()
 }
 window.addEventListener('online',()=>recover(true));
 function trim(cache,max){
  while(cache.size>max){
   const key=cache.keys().next().value;
   cache.get(key)?.close?.();cache.delete(key)
  }
 }
 function refresh(){
  if(!queued)queued=setTimeout(()=>requestAnimationFrame(()=>{
   queued=0;if(mode&&v&&!changing){paint();presentMap()}
  }),65)
 }
 async function group(id){
  if(files)return new Blob([Uint8Array.from(atob(files[id]),ch=>ch.charCodeAt(0))]);
  const res=await fetch('data/relief-15/'+id+'.bin',{priority:opening?'auto':'low'});
  if(!res.ok)throw Error('Terrain');
  return res.blob()
 }
 async function baked(q){
  const {key,x,y,z}=q,id=[z,x>>2,y>>2].join('-');
  if(!packs.has(id)){
   packs.set(id,group(id).catch(err=>{packs.delete(id);throw err}));trim(packs,20)
  }
  const bytes=await packs.get(id),[start,size]=atlas[key];
  return createImageBitmap(bytes.slice(start,start+size,'image/webp'))
 }
 // Additional close-ups are optional. Never block map data or the audio worker.
 async function extra(q,signal){
  const {x,y,z}=q,n=256,m=9,stride=n+2*m;
  const res=await fetch('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+z+'/'+(x%2**z)+'/'+y+'.png',
    {signal,referrerPolicy:'no-referrer',credentials:'omit',priority:'low'});
  if(!res.ok)throw Error('Elevation');
  const bitmap=await createImageBitmap(await res.blob(),{colorSpaceConversion:'none'});
  const el=document.createElement('canvas');el.width=2*n;el.height=n;
  const c=el.getContext('2d',{willReadFrequently:true});c.drawImage(bitmap,0,0);bitmap.close();
  const rgb=c.getImageData(0,0,n,n).data,grid=new Float32Array(stride*stride);
  for(let j=0;j<stride;j++)for(let i=0;i<stride;i++){
   const k=4*(clamp(j-m,0,n-1)*n+clamp(i-m,0,n-1));
   grid[j*stride+i]=rgb[k]*256+rgb[k+1]+rgb[k+2]/256-32768
  }
  const pixels=reliefPixels(grid,stride,m,n,groundStep(z,y,n));
  c.putImageData(new ImageData(pixels,2*n,n),0,0);return el
 }
 async function load(q,signal){
  const key=q.key;
  if(waiting.has(key)||images.has(key)||retry.get(key)>Date.now())return;
  waiting.add(key);
  try{
   const image=await (atlas[key]?baked(q):extra(q,signal));
   images.set(key,image);trim(images,budget);retry.delete(key);retried.delete(key);refresh()
  }catch(e){
   if(e.name!=='AbortError'){
    retry.set(key,Date.now()+60000);trim(retry,128);
    if(!recovery&&!retried.has(key))recovery=setTimeout(()=>recover(),12000);
    if(retried.size>192)retried.delete(retried.values().next().value)
   }
  }
  finally{waiting.delete(key);if(!signal?.aborted)refresh()}
 }
 function schedule(tasks){
  const id=tasks.map(q=>q.key).join('/');
  if(id===active&&!tasks.some(q=>retry.has(q.key)&&retry.get(q.key)<=Date.now()))return;
  active=id;clearTimeout(delay);requests?.abort();
  if(!tasks.length)return;
  requests=new AbortController();
  const signal=requests.signal;
  delay=setTimeout(()=>{
   async function next(){
    while(tasks.length&&!signal.aborted){await load(tasks.shift(),signal)}
   }
   for(let i=0;i<3;i++)next()
  },320)
 }
 function tiles(z){
  const [u,w]=gridPoint(region,v.l,v.t,z),s=360*region.projection.mx/(2**z*unit);
  const snap=a=>Math.round(a*s*DPR)/DPR,list=[];
  for(let y=Math.max(0,Math.floor(w));y<Math.min(2**z,w+H/s);y++){
   for(let x=Math.max(0,Math.floor(u));x<u+W/s;x++){
    const l=snap(x-u),t=snap(y-w);
    list.push({z,x,y,key:[z,x,y].join('-'),l,t,w:snap(x+1-u)-l,h:snap(y+1-w)-t})
   }
  }
  return list
 }
 const sheet=document.createElement('canvas');
 function draw(c,fast){
  ready=true;
  if(!mode||!inkSet.relief||!window.createImageBitmap){schedule([]);return 0}
  const ideal=Math.log2(360*region.projection.mx/(unit*256));
  const z=clamp(Math.floor(ideal+.25),4,13);
  const levels=[4];
  if(ideal>4.1&&tiles(6).length<=72)levels.push(6);
  // Keep packaged views at their native detail. Avoid a partial change of
  // resolution across a frame while the listener is dragging.
  let detail=false;
  for(let j=Math.min(11,Math.ceil(ideal)+1);j>=Math.max(9,z-2);j--){
   const rows=tiles(j);
   if(rows.length&&rows.every(q=>atlas[q.key])){levels.push(j);detail=j>=z-1;break}
  }
  const dynamic=!embedded&&!detail&&z>=7;
  if(!detail&&z>=8){
   // Keep the surrounding packaged terrain visible while waiting for detail.
   for(let j=Math.min(11,z+1);j>=Math.max(9,z-2);j--){
    const rows=tiles(j);
    if(!levels.includes(j)&&rows.some(q=>atlas[q.key])){levels.push(j);break}
   }
  }
  if(dynamic){
   if(levels.includes(z))levels.splice(levels.indexOf(z),1);
   levels.push(z)
  }
  const groups=levels.map(tiles);
  // Keep visible tiles resident even on a large display. A cache that is
  // smaller than the visible set would continually decode its own evictions.
  budget=Math.max(80,16+groups.reduce((count,rows)=>count+rows.length,0));
  if(!fast)schedule(dynamic?groups.at(-1).filter(q=>!atlas[q.key]):[]);
  else if(active)schedule([]);
  if(sheet.width!==map.width||sheet.height!==map.height){sheet.width=map.width;sheet.height=map.height}
  const ctx=canvas(sheet,W,H);
  let any=false;
  for(const rows of groups){
   // Decode a layer offscreen, then swap the whole visible level at once.
   // If a tile failed, keep the coarser image under its footprint.
   let pending=false;
   for(const q of rows){
    if(images.has(q.key)||retry.get(q.key)>Date.now())continue;
    if(atlas[q.key]){
     if(!fast)load(q);
     pending=true;ready=false
    }else if(dynamic&&q.z===z)pending=true
   }
   if(pending&&(!fast||opening))continue;
   for(const q of rows){
    const picture=images.get(q.key);
    if(!picture)continue;
    images.delete(q.key);images.set(q.key,picture);
    const n=picture.height;
    ctx.drawImage(picture,(mode-1)*n,0,n,n,q.l,q.t,q.w,q.h);any=true
   }
  }
  if(!any)return 0;
  c.globalAlpha=inkSet.relief/100;c.drawImage(sheet,0,0,W,H);
  return inkSet.relief/100
 }
 return {draw,set,get ready(){return ready},get mode(){return mode}}
})();
