const {launch,wait}=require('./share.cjs');
const assert=require('node:assert/strict');
async function check(slow){
 let release,started=false;
 const gate=new Promise(resolve=>release=resolve);
 const h=launch('',962,690,8,w=>{
  w.document.documentElement.classList.add('opening');
  const fetch=w.fetch;
  w.createImageBitmap=async blob=>({width:768,height:384});
  w.fetch=async p=>{
   if(p.includes('relief-15/')){started=true;await gate}
   if(p.endsWith('/search.bin'))await new Promise(ok=>setTimeout(ok,700))
   return fetch(p)
  }
 });
 const {w,$}=h;
 try{
  const hidden=()=>w.document.documentElement.classList.contains('opening');
  for(let i=0;i<150&&$('play').disabled;i++)await wait(25);
  assert(started&&hidden()&&!$('play').disabled);
  assert($('voices').textContent.includes('Яуза'));
  if(!slow)release();
  for(let i=0;i<80&&hidden();i++)await wait(20);
  assert(!hidden()&&$('openingNote').hidden);
  assert(!w.qa().ready);
  $('play').click();await wait(40);h.tick();const a=w.qa();
  assert(a.playing);release();await h.ready();h.tick();const b=w.qa();
  assert(b.playing&&a.voices===b.voices&&b.t>a.t);
  console.log('PASS startup with delayed search, terrain timeout:',slow)
 }finally{w.close()}
}
check(false).then(()=>check(true)).catch(e=>{console.error(e);process.exitCode=1})
