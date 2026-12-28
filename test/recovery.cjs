// Launch against local assets with a deterministic terrain-only outage.
// jsdom is only used for the interaction layer. No remote requests are made.
const {launch,wait}=require('./share.cjs');
const assert=require('node:assert/strict');
async function run(reconnect){
 let requests=0,fail=true,decoded=0,timer;
 const host=launch('#katun',900,590,8,w=>{
  w.createImageBitmap=async blob=>{assert(blob.size>0);decoded++;return {width:768,height:384}};
  const load=w.fetch,set=w.setTimeout.bind(w);
  w.setTimeout=(fn,ms,...rest)=>{
   if(ms===12000){timer=fn;return 0}
   return set(fn,ms,...rest)
  };
  w.fetch=async p=>{
   assert(!p.startsWith('http'));
   if(p.includes('relief-15/')){requests++;if(fail)throw Error('No elevation tiles')}
   return load(p)
  }
 });
 const {w,$}=host;
 try{
  await host.ready();await wait(190);
  const n=requests;assert(n>0&&timer&&decoded===0);
  $('play').click();await wait(60);host.tick();const initial=w.qa();
  if(reconnect){fail=false;w.dispatchEvent(new w.Event('online'))}
  else{fail=false;timer()}
  for(let i=0;i<100&&!decoded;i++)await wait(20);
  assert.equal(requests,2*n);assert(decoded>0);
  host.tick();const next=w.qa();
  assert(next.playing&&next.t>initial.t);
  assert.equal(next.voices,initial.voices);assert.deepEqual(next.frame,initial.frame);
  console.log('Recovered',n,'terrain packs by',reconnect?'online event':'12 s timer')
 }finally{w.close()}
}
run(true).then(()=>run(false)).catch(e=>{console.error(e);process.exitCode=1})
