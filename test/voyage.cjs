const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const base=(fs.existsSync(path.join(root,'public'))?'public':'dist')+'/data/oka-09/';
const meta=JSON.parse(read(base+'region.json')),main=read('src/main.js');
const {journey,plan,stitch,prepare,frameRivers,Hydro,audioData}=Function(
 read('src/tiles.js')+main.slice(0,main.indexOf('const tone='))+main.slice(main.indexOf('const D=300'),main.indexOf('const $=id'))+
 read('src/voyage.js').split('const trip=')[0]+';return {journey,plan,stitch,prepare,frameRivers,Hydro,audioData}')();
const trip=journey(meta.tour),cache=new Map();
function tile(k){
 if(!cache.has(k))cache.set(k,JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,base+k+'.bin'))))[1]);
 return cache.get(k)
}
let transitions=0,lastKey,rows;
function windowAt(f,w,ratio=.785){
 const [x,y]=trip.point(f,w),h=w*ratio,v={l:x-w/2,r:x+w/2,t:y-h/2,b:y+h/2,w,h};
 const p=plan(meta,v);
 if(lastKey!==p.signature){
  transitions++;lastKey=p.signature;rows=stitch(p.keys.map(tile),0)
 }
 return v
}
for(const w of [5000,28500,76000]){
 for(let j=0;j<=300;j++){
  const v=windowAt(j/300,w,w===76000?1.28:.68);
  assert(frameRivers(v,rows.filter(q=>q.id===trip.id)).length,'Missing Oka '+w+' '+j)
 }
}
console.log('903 camera positions with Oka, tile changes',transitions);
const sr=48000,buf=new Float32Array(480),engine=new Hydro(sr);
let count=0,slot,prior=[],peak=0,minRms=1,step=0,last=0,swaps=0;
for(let n=0;n<375;n++){
 const t=n*.8,v=windowAt(t/300,28500);
 const r=prepare({frame:v,prior,limit:8,tuned:true,ids:[],anchor:trip.id,live:n>0,time:t,frequencies:engine.f,flowing:true},rows);
 const oka=r.selected.find(a=>a.q.id===trip.id);assert(oka);
 if(slot==null)slot=oka.slot;
 assert.equal(oka.slot,slot,'Voice change '+n);
 if(r.selected.map(a=>a.q.id).join()!=prior.map(a=>a.q.id).join())swaps++;
 prior=r.selected;
 const parts=Array(12).fill(null);
 audioData(r.tracks,true).forEach((p,i)=>parts[prior[i].slot]=p);
 const prev=engine.phase.slice();
 engine.set({play:true,repeat:false,t:n?null:0,parts,seq:n+1});
 assert.deepEqual(engine.phase,prev);
 for(let k=0;k<80;k++){
  engine.block(buf);count+=buf.length;
  let rms=0;for(const a of buf){peak=Math.max(peak,Math.abs(a));rms+=a*a;step=Math.max(step,Math.abs(last-a));last=a}
  if(engine.t>3&&engine.t<294)minRms=Math.min(minRms,Math.sqrt(rms/buf.length))
 }
 assert(Math.abs(engine.t-count/sr)<.0001)
}
console.log({count,slot,peak,minRms,step,swaps});
assert(count===14400000&&minRms>.00001&&peak<1&&step<.12)
