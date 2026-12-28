const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const lib=read('src/tiles.js'),main=read('src/main.js');
const {plan,stitch,exportRows,tileStore}=Function(lib+';return {plan,stitch,exportRows,tileStore}')()
const {frameRivers,prepare}=Function(main.slice(0,main.indexOf('const tone='))+main.slice(main.indexOf('const D=300'),main.indexOf('class Hydro{'))+';return {frameRivers,prepare}')()
const base=(fs.existsSync(path.join(root,'public'))?'public':'dist')+'/data/eu-12/',manifest=JSON.parse(read(base+'region.json'));
const tile=k=>JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root,base+k+'.bin'))));
const readTile=k=>{const [id,data]=tile(k);assert.equal(id,k);return data}
const atlas=z=>Object.keys(manifest.tiles).filter(k=>k.startsWith(z+'/')).map(readTile);
const references=new Map(),detail=manifest.levels.at(-1);
for(const z of manifest.levels){
 const tables=atlas(z);
 for(let n=0;n<8;n++){
  const layer=stitch(tables,n);
  if(z===detail)assert.equal(layer.length,manifest.counts[n]);
  else assert(layer.length<=manifest.counts[n]);
  assert(layer.every((q,i)=>q.id<manifest.counts[n]&&q.start===0&&(z!==detail||q.id===i)));
  if(!n)references.set(z,layer);
  for(const table of tables)table[n]=null;
 }
 console.log('full reconstruction',z,tables.length,'tiles',references.get(z).length,'curves')
}
const [places,labels]=tile('search');
assert(places.every((r,i)=>!i||r[1]>=places[i-1][1]));
assert(labels.every(([id,name])=>references.get(detail)[id].name===name));
function frame(x,y,w,h=w*.84){return {l:x-w*.5,t:y-h*.5,r:x+w*.5,b:y+h*.5,w,h}}
let seed=732,scores=0,total=0;function random(){return (seed=(seed*1664525+1013904223)>>>0)/4294967296}
let tests=[frame(0,0,23200),frame(0,0,90000),frame(0,0,88000),frame(3500,15900,391000,335000)];
for(let i=0;i<80;i++)tests.push(frame(250000*(random()-.5),235000*(random()-.42),650*145**random()));
tests.push(frame(...manifest.overview));
for(let i=0;i<18;i++)tests.push(frame(145000+random()*410000,random()*310000-185000,5000+random()*72000));
const cities=['Москва','Санкт-Петербург','Калининград','Казань','Пермь','Астрахань','Сочи','Волгоград','Мурманск','Нарьян-Мар','Сыктывкар','Петрозаводск','Архангельск','Грозный','Уфа','Великий Новгород','Смоленск','Махачкала','Екатеринбург','Челябинск','Воронеж','Нижний Новгород','Владикавказ','Псков'];
for(const city of cities){
 const row=places.find(p=>p[0]===city&&p[1]<=1);assert(row,city);
 const v=frame(row[3],row[4],36000),tables=plan(manifest,v).keys.map(readTile);
 const rows=stitch(tables,0);
 const music=prepare({frame:v,flowing:true,tuned:true,prior:[],ids:[],limit:8,live:false,time:0},rows);
 assert(music.selected.length,city);
 console.log(city,music.selected.length,music.selected.slice(0,3).map(r=>r.q.name).join(' '));
 tests.push(v)
}
for(let i=0;i<tests.length;i++){
 const v=tests[i],{keys,neighbors}=plan(manifest,v),tables=keys.map(readTile),local=stitch(tables,0);
 const ref=references.get(+keys[0].split("/")[0]);
 const repr=rows=>frameRivers(v,rows).map(r=>[r.q.id,r.len,r.my,r.rank,r.p.length]);
 assert(JSON.stringify(repr(local))===JSON.stringify(repr(ref)),"clip mismatch "+i);total+=keys.length;
 if(i===0)console.log('Moscow first view',keys,keys.reduce((a,k)=>a+manifest.tiles[k],0),'bytes + prefetch',neighbors);
 if(i===0||i===1||i===3||i%15===0)for(let flowing of [false,true])for(let tuned of [true,false]){
   const job={frame:v,flowing,tuned,prior:[],ids:[],limit:12,live:false,time:0};
   const localMusic=prepare(job,local),fullMusic=prepare(job,ref);
   assert.deepEqual(localMusic.tracks,fullMusic.tracks);
   assert.deepEqual(localMusic.selected.map(r=>r.q.id),fullMusic.selected.map(r=>r.q.id));scores++
 }
}
console.log('viewport matches',tests.length,'score matches',scores,'keys',total);
async function simulate(){
 const counts={},fail=new Set(['bad']);
 let fetches=0;
 const fake=async(key,signal)=>{
  counts[key]=(counts[key]||0)+1;fetches++;
  await new Promise(r=>setTimeout(r,key==='old'?50:3));
  if(signal.aborted||fail.has(key))throw Error(key);return [key]
 }
 const tiles=tileStore({tiles:Object.fromEntries(['a','old','new','c','bad',...Array.from({length:100},(_,i)=>i)].map(k=>[k,150000]))},fake);
 const late=tiles.focus(['a','old']);const now=tiles.focus(['new','a']);
 assert.deepEqual(await now,[['new'],['a']]);assert.equal(await late,null);
 await tiles.focus(['a','new']);assert.equal(fetches,3);assert.equal(counts.a,1);
 await assert.rejects(tiles.focus(['bad']));fail.clear();assert.deepEqual(await tiles.focus(['bad']),[['bad']]);
 for(let n=0;n<100;n++)await tiles.focus([String(n)]);
 assert(tiles.cache.size<=32);console.log('cache size',tiles.cache.size,'supersession, shared requests, retry and eviction passed')
}
simulate().catch(e=>{console.error(e);process.exitCode=1})
