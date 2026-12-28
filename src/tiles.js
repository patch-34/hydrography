// Both backends use the same immutable z/x/y keys and the same decoder.
// Coordinates in a pack are integer projected units. The grid itself is global.
function gridPoint(region,x,y,z){
 const p=region.projection,n=2**z;
 if(p.mercator)return [n*(180+p.lon+x/p.mx)/360,n*(180-p.originY+y/p.mx)/360];
 const lon=p.lon+x/p.mx,lat=Math.max(-85.05112878,Math.min(85.05112878,p.lat-y/p.my));
 return [n*(lon+180)/360,n*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2]
}
function plan(region,view){
 const detail=region.levels.at(-1);
 const [x0,y0]=gridPoint(region,view.l,view.t,detail),[x1,y1]=gridPoint(region,view.r,view.b,detail);
 const span=Math.max(x1-x0,y1-y0);
 let z=region.levels[0];
 for(const level of region.levels)if(span*2**(level-detail)<=3.25)z=level;
 const [l,t]=gridPoint(region,view.l,view.t,z),[r,b]=gridPoint(region,view.r,view.b,z);
 const need=[],near=[],seen=new Set(),cx=(l+r)/2,cy=(t+b)/2;
 // Use continuous x coordinates past 180°. Eastern blocks share one request.
 for(let y=Math.floor(t)-1;y<=Math.floor(b)+1;y++)for(let x=Math.floor(l)-1;x<=Math.floor(r)+1;x++){
  const side=z===detail&&x>=region.groupFrom?2:1;
  const i=side*Math.floor(x/side),j=side*Math.floor(y/side),k=z+'/'+i+'/'+j;
  if(seen.has(k)||!region.tiles[k])continue;
  seen.add(k);
  const gap=Math.max(l-i-side,i-r,t-j-side,j-b);
  if(gap<=0)need.push(k);
  else if(z===detail&&gap<=.42)near.push([k,gap+.015*Math.hypot(i+side/2-cx,j+side/2-cy)])
 }
 near.sort((a,b)=>a[1]-b[1]);
 return {keys:need,signature:z+':'+need.join(','),neighbors:near.slice(0,4).map(x=>x[0])}
}
// Reconstruct only contiguous runs of the same source curve. A duplicated
// boundary vertex is kept once. Missing intervals never create new bridges.
function stitch(tiles,n){
 const groups=new Map();
 for(const table of tiles)for(const piece of table[n]){
  const id=piece[0];
  let group=groups.get(id);if(!group)groups.set(id,group=new Map());
  group.set(piece[1],piece)
 }
 const layer=[];
 for(const id of Array.from(groups.keys()).sort((a,b)=>a-b)){
  const pieces=Array.from(groups.get(id).values()).sort((a,b)=>a[1]-b[1]);
  for(let k=0;k<pieces.length;){
   const first=pieces[k],start=first[1],begin=k;
   let end=start;
   do{end+=(pieces[k++].length-4)/2-1}while(k<pieces.length&&pieces[k][1]===end);
   const p=new Int32Array(2*(end-start+1));let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity,L=0,i=0;
   for(let h=begin;h<k;h++){
    const part=pieces[h];let x=0,y=0;
    for(let j=4;j<part.length;j+=2){
     x+=part[j];y+=part[j+1];
     if(i&&j===4){
      if(p[i-2]!==x||p[i-1]!==y)throw Error('Noncontiguous data');
      continue
     }
     if(i)L+=Math.hypot(part[j],part[j+1]);
     p[i++]=x;p[i++]=y;a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)
    }
   }
   layer.push({p,a,b,c,d,L,id,name:first[2],type:first[3],start})
  }
 }
 return layer
}
function exportRows(layer,n){
 return layer.map(q=>{
  const a=n?[]:[q.name,q.type],p=q.p;
  for(let i=0;i<p.length;i++)a.push(i<2?p[i]:p[i]-p[i-2]);
  return a
 })
}
function tileStore(region,load){
 const cache=new Map(),busy=new Map();
 let wanted=new Set(),warm=new Set(),extra=new Set(),serial=0;
 function hit(key){
  const data=cache.get(key);if(data){cache.delete(key);cache.set(key,data)}
  return data
 }
 function trim(){
  let weight=0;
  for(const k of cache.keys())weight+=region.tiles[k];
  for(const k of cache.keys()){
   if(weight<=4800000&&cache.size<=44)break;
   if(wanted.has(k)||warm.has(k))continue;
   cache.delete(k);weight-=region.tiles[k]
  }
 }
 function pump(){
  for(const priority of [wanted,extra,warm]){
   for(const key of priority){
    const op=busy.get(key);if(!op||op.controller)continue;
    if([...busy.values()].filter(x=>x.controller).length>=(priority===warm?2:5))return;
    const ctl=op.controller=new AbortController();
    const timer=setTimeout(()=>ctl.abort(),12500);
    Promise.resolve().then(()=>load(key,ctl.signal)).then(data=>{
     if(busy.get(key)!==op)return;
     cache.set(key,data);trim();op.resolve(data)
    },e=>op.reject(e)).finally(()=>{
     clearTimeout(timer);if(busy.get(key)===op)busy.delete(key);pump()
    })
   }
  }
 }
 function retrieve(key){
  const data=hit(key);if(data)return Promise.resolve(data);
  let op=busy.get(key);
  if(!op){
   op={};op.promise=new Promise((ok,fail)=>{op.resolve=ok;op.reject=fail});
   busy.set(key,op)
  }
  return op.promise
 }
 function prune(){
  for(const [k,op] of busy)if(!wanted.has(k)&&!warm.has(k)&&!extra.has(k)){
   busy.delete(k);op.controller?.abort();op.reject(new Error('Superseded'))
  }
 }
 function focus(keys){
  const token=++serial;
  wanted=new Set(keys);warm.clear();prune();
  const job=Promise.all(keys.map(retrieve));pump();
  return job.then(data=>token===serial?data:null,e=>{if(token!==serial)return null;throw e})
 }
 function prefetch(keys){
  warm=new Set(keys);prune();
  for(const k of keys)retrieve(k).catch(()=>{});
  pump();trim()
 }
 async function exportTile(key){
  extra.add(key);const p=retrieve(key);pump();
  try{return await p}finally{extra.delete(key)}
 }
 return {focus,prefetch,exportTile,cache}
}
