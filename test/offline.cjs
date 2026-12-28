const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const pub=fs.existsSync(path.join(root,'public'))?'public/':'dist/';
const app=fs.readFileSync(path.join(root,'Hydrography_Russia_16_Offline.html'));
function find(id){
 const tag='<script id="'+id+'" type="application/json">',i=app.indexOf(tag);
 assert(i>=0);return app.toString('utf8',i+tag.length,app.indexOf('</script>',i))
}
const spec=JSON.parse(find('atlasInfo'));
assert.equal(app.toString('utf8',app.lastIndexOf('<script>')+8),read(pub+'map.html').split('<script>').pop());
assert(!app.includes('url(body.woff)')&&!app.includes('url(title.woff)'));
const io=read('src/io.js').split('const store=')[0];
const {resource:local,embedded:atlas}=Function('document','fetch',io+';return {resource,embedded}')({getElementById:id=>({textContent:find(id),remove(){}})},()=>{throw Error('Offline request')});
const shared=new Set(spec.shared);
for(const k of ['search',...Object.keys(spec.tiles)]){
 assert(Buffer.from(atlas[k],'base64').equals(fs.readFileSync(path.join(root,pub+(shared.has(k)?'data/eu-12/':spec.base)+k+'.bin'))),k);
}
const packs=JSON.parse(find('localRelief'));
for(const [key,[start,len]] of Object.entries(spec.relief)){
 const [z,x,y]=key.split('-').map(Number),pack=[z,x>>2,y>>2].join('-');
 const bytes=Buffer.from(packs[pack],'base64');
 assert.equal(bytes.toString('ascii',start+8,start+12),'WEBP');
 assert.equal(bytes.readUInt32LE(start+4)+8,len)
}
const main=read('src/main.js');
const {plan,stitch,Hydro,prepare,audioData}=Function(read('src/tiles.js')+main.slice(0,main.indexOf('const tone='))+main.slice(main.indexOf('const D=300'),main.indexOf('const $=id'))+';return {plan,stitch,Hydro,prepare,audioData}')();
async function run(){
 const [places,labels]=await local('search');assert(places.length>0&&labels.length>0);
 const sr=48000,engine=new Hydro(sr),buffer=new Float32Array(128);
 let prior=[],frames=0,peak=0,prev=0,step=0,minRms=1;
 const route=[[0,0,23200],[10000,0,23200],[31000,0,27000],[71803,73040,17000],[3500,15900,460000],[0,0,23200]];
 route.push(...['#ob','#yenisei','#lena','#amur','#kamchatka','#anadyr','#dateline','#east','#neva'].map(k=>spec.views[k]));
 for(const [i,[x,y,w]] of route.entries()){
  const h=.8*w,frame={l:x-w/2,r:x+w/2,t:y-h/2,b:y+h/2,w,h};
  const keys=plan(spec,frame).keys,tables=await Promise.all(keys.map(k=>local(k)));
  const tuned=i%2===0;
  const result=prepare({frame,prior,flowing:i<3||i>=6,tuned,ids:[],limit:8,live:i>0,time:engine.t,frequencies:engine.f},stitch(tables,0));
  assert(result.selected.length>0);
  prior=result.selected;
  const parts=Array(12).fill(null);
  audioData(result.tracks,tuned).forEach((a,j)=>parts[prior[j].slot]=a);
  const phase=engine.phase.slice();
  engine.set({parts,t:i?null:0,play:true,repeat:true,seq:i});
  assert.deepEqual(engine.phase,phase);
  for(let n=0;n<(i===0||i===5?1500:i===1?920:125);n++){
   engine.block(buffer);let sum=0;
   for(const s of buffer){sum+=s*s;peak=Math.max(peak,Math.abs(s));step=Math.max(step,Math.abs(s-prev));prev=s}
   frames+=buffer.length;
   if(frames>3*sr)minRms=Math.min(minRms,Math.sqrt(sum/buffer.length));
  }
  assert(Math.abs(engine.t-frames/sr)<1e-6);
 }
 assert(minRms>0&&peak<1&&step<.1);
 console.log({files:Object.keys(atlas).length,places:places.length,labels:labels.length,frames,peak,minRms,step})
}
run().catch(e=>{console.error(e);process.exitCode=1});
