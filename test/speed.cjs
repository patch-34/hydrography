// Production DSP: accelerate the trajectory, never the oscillator or a fade.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../src/main.js'),'utf8');
const Hydro=Function('return class Hydro{'+src.split('class Hydro{')[1].split('const $=id')[0])();
const near=(n,m,tol=1e-7)=>assert(Math.abs(n-m)<tol,n+' vs '+m);
const rates=[.5,1,2,4,8,12,24];
const tone={hz:new Float32Array(3001).fill(432),vol:new Float32Array(3001).fill(.25)};
const varying={hz:Float32Array.from(tone.hz,(_,j)=>250+.1*j),vol:tone.vol};
function run(h,samples,block=128){
 const x=new Float32Array(samples);
 for(let i=0;i<x.length;i+=block)h.block(x.subarray(i,i+block));
 assert(x.every(Number.isFinite));
 return x
}
for(const sr of [44100,48000,96000]){
 const h=new Hydro(sr);
 h.set({play:true,t:0,parts:[tone,varying],repeat:true,seq:1});
 let elapsed=0;
 for(const speed of rates){
  const phase=h.phase[0],level=h.gate,voices=h.parts;
  h.set({speed});
  assert.equal(h.phase[0],phase);assert.equal(h.gate,level);assert.equal(h.parts,voices);
  const x=run(h,sr/2);
  elapsed+=.5*speed;
  near(h.t,elapsed);near(h.f[0],432);near(h.f[1],250+elapsed-.025*speed,.01);
 }
 h.set({play:false,t:h.t,seq:2,repeat:true});run(h,sr/2,2048);
 h.set({speed:4});near(h.t,elapsed);assert(!run(h,128).some(Boolean));
 h.set({play:true,t:299,speed:24,seq:3,repeat:true});
 run(h,sr/2);near(h.t,11);assert.equal(h.wraps,1);
 const left=h.left;h.set({speed:2});assert.equal(h.left,left);
 h.set({play:true,t:288,speed:24,seq:4,repeat:false});
 const out=run(h,sr/2);near(h.t,300);assert(!h.play);
 assert(Math.abs(out.at(-1))<1e-6);assert(!run(h,2048).some(Boolean));
 console.log('Clock, pitch, pause, wrap and end fade OK',sr)
}
const h=new Hydro(48000);
h.set({play:true,parts:[tone],t:0,speed:24,seq:1,repeat:true});
const x=run(h,600000);
assert.equal(h.wraps,1);near(h.t,0);
let crossings=0;for(let i=48000;i<96000;i++)if(x[i-1]<0&&x[i]>=0)crossings++;
near(crossings,432,1.1);
console.log('12.5 s loop at 24x, measured',crossings,'Hz')
