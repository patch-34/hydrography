// Verify the production synth at the worklet and fallback buffer sizes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../src/main.js'),'utf8');
const Hydro=Function('return class Hydro{'+src.split('class Hydro{')[1].split('const $=id')[0])();
function check(sr,block){
 const h=new Hydro(sr);
 const constant=x=>new Float32Array(3001).fill(x);
 const tone=f=>[{hz:constant(f),vol:constant(.32)}];
 let seq=0;
 const send=(play,t,parts)=>h.set({play,t,parts,repeat:true,seq:++seq});
 const render=ms=>{
  const result=new Float32Array(Math.round(ms*sr/1000));
  for(let i=0;i<result.length;i+=block)h.block(result.subarray(i,i+block));
  assert(result.every(Number.isFinite));return result
 };
 const near=(x,y)=>assert(Math.abs(x-y)<1e-8,x+' vs '+y);
 const rms=a=>Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length);
 send(true,0,tone(440));const a=render(160);near(h.gate,.5);
 const b=render(160);near(h.gate,1);assert(rms(a)<.4*rms(b));
 send(true,null,tone(288));render(200);near(h.gate,1);assert(h.left>0);
 const now=h.t,hz=h.f[0];send(false,now);const tail=render(260);
 near(h.gate,.5);near(h.f[0],hz);near(h.t,now);
 send(false,100,tone(792));const end=render(260);
 near(h.f[0],hz);assert(rms(tail)>2*rms(end));near(h.gate,0);assert(!render(85).some(Boolean));
 send(true,100);render(160);near(h.gate,.5);send(false,h.t);render(130);
 near(h.gate,.25);send(true,h.t);render(240);near(h.gate,1);
 h.set({mixMask:0});render(135);near(h.listen[0],1-Math.round(.135*sr)/Math.round(.27*sr));render(136);
 assert(!render(50).some(Boolean));h.set({mixMask:1});render(90);near(h.listen[0],.5);
 render(100);near(h.listen[0],1);assert(rms(render(50))>.02);
 send(true,299.95);render(100);assert.equal(h.wraps,1);near(h.gate,1);
 h.set({play:true,repeat:false,t:293,seq:++seq});render(7100);assert(!h.play);assert(!render(50).some(Boolean));
 console.log('PASS',sr,block);
}
for(const rate of [44100,48000,96000])for(const block of [128,8192])check(rate,block);
