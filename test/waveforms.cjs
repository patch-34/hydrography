// Waveform switching in the production audio engine and link codec.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'../src/main.js'),'utf8');
const share=fs.readFileSync(path.join(__dirname,'../src/share.js'),'utf8');
const Hydro=Function('return class Hydro{'+src.split('class Hydro{')[1].split('const $=id')[0])();
const makeCodec=Function('speeds',share.split('const listening=')[0]+';return listeningCodec')([.5,1,2,4,8,12,24]);
const atlas={revision:13,counts:[100],centerBounds:[0,0,5000,5000],overview:[5000,5000]};
const codec=makeCodec(atlas,{},{});
const scene={x:2400,y:1700,w:2300,h:1550,time:28.25,flow:true,lad:true,repeat:true,limit:8,
 pins:[1],channels:[[1,4,2],[2,3,1],[3,0,0]],style:{}};
for(const speed of [1,24]){
 const old=codec.decode(codec.encode({...scene,speed}));
 assert.deepEqual(old.waves,[2,1,0]);
 const link=codec.encode({...scene,waves:[1,0,2],speed});
 const now=codec.decode(link);
 assert.equal(now.speed,speed);assert.deepEqual(now.waves,[1,0,2]);
 assert.equal(codec.encode(now),link);
 assert.deepEqual(codec.decode(codec.encode({...scene,waves:[3,4,0],speed})).waves,[3,4,0]);
 for(const waves of [[0],[],[1,0,5],[0,-1,0],[0,0,'1'],[0,0,.5],[0,0,null]]){
  assert.equal(codec.decode(codec.encode({...scene,waves,speed})),null)
 }
}
const ids=Function('chosen',src.slice(src.indexOf('const timbres='),src.indexOf('function waveControl('))+
 ';return {timbres,waveMessage,preferences,assignWaves}');
const chosen=[{q:{id:7},slot:0},{q:{id:42},slot:1}];
const user=ids(chosen);
 user.preferences.set(42,{pick:.5,priority:.2});
 user.assignWaves(chosen,[{hz:[800]},{hz:[500]}],false);
 assert.equal(user.waveMessage()[1],1);
 user.timbres.set(42,0);assert.equal(user.waveMessage()[1],0);
 user.timbres.set(7,2);
assert.equal(user.waveMessage()[0],2);
chosen[0]={q:{id:8},slot:0};
assert.equal(user.waveMessage()[0],0);
chosen.push({q:{id:7},slot:11});
assert.equal(user.waveMessage()[11],2);
const tone={hz:new Float32Array(3001).fill(431),vol:new Float32Array(3001).fill(.32)};
function run(h,n){
 const x=new Float32Array(n);
 for(let i=0;i<n;i+=128)h.block(x.subarray(i,i+128));
 assert(x.every(Number.isFinite));return x
}
for(const sr of [44100,48000,96000]){
 const h=new Hydro(sr),ref=new Hydro(sr);
 const start={t:4,seq:5,play:true,repeat:true,speed:8,parts:[tone,tone],mixMask:1,waves:[0,0]};
 for(const g of [h,ref]){g.set(start);run(g,sr/2)}
 const levels=[];
 for(const wave of [0,1,2,0]){
  const {t,parts,seq,gate,speed}=h,phase=h.phase[0];
  h.set({waves:[wave,2]});
  assert(h.t===t&&h.parts===parts&&h.seq===seq&&h.speed===speed&&h.phase[0]===phase&&h.gate===gate&&h.play&&h.mixMask===1);
  run(h,sr/2);
  const x=run(h,sr);
  levels.push(Math.sqrt(x.reduce((a,b)=>a+b*b,0)/sr));
  assert.equal(h.waveMix[wave],1);
  let crossings=0;
  for(let j=1;j<x.length;j++)if(x[j-1]<0&&x[j]>=0)crossings++;
  assert(Math.abs(crossings-431)<=1);
 }
 assert(levels[2]>.31*levels[0]&&levels[2]<.35*levels[0]);
 assert(Math.abs(levels[1]/levels[0]-.89)<.035);
 run(ref,sr*6);
 assert.equal(h.phase[0],ref.phase[0]);
 assert.equal(h.t,ref.t);
 const pcm=run(h,128),dry=run(ref,128);
 for(let i=0;i<128;i++)assert(Math.abs(pcm[i]-dry[i])<1e-7);
 h.set({...start,t:null,seq:6});
 for(let i=0;i<48;i++){
  const left=h.left;
  h.set({waves:[i%5,1]});
  assert.equal(h.left,left);
  run(h,128);
  const total=h.waveMix.slice(0,5).reduce((a,b)=>a+b,0);
  assert(Math.abs(total-1)<1e-10)
 }
 assert.equal(h.left,h.span-48*128);
 h.set({seq:7,play:false});run(h,sr/2);
 h.set({waves:[1]});assert(!run(h,2048).some(Boolean));
 assert.equal(h.waveMix[1],1);
 console.log('Waveform, cursor, mute, phase, morph and pause OK',sr,levels)
}
// Check fixed gain differences against the original per-shape voicing.
for(const sr of [44100,48000,96000]){
 const engine=new Hydro(sr),baseline=new Hydro(sr);
 baseline.sawTrim.fill(.72);baseline.triTrim.fill(4.8);
 for(const wave of [0,1,2])for(const hz of [180,360,540,864]){
  const msg={t:0,play:true,repeat:true,seq:1,waves:[wave],parts:[{...tone,hz:new Float32Array(3001).fill(hz)}]};
  for(const h of [engine,baseline]){h.set(msg);run(h,sr/2)}
  const energy=x=>x.reduce((s,y)=>s+y*y,0);
  const ratio=10*Math.log10(energy(run(engine,8192))/energy(run(baseline,8192)));
  const oct=Math.log2(hz/360);
  const db=[0,Math.min(-.15,-.65-.6*oct),Math.min(-1.8,-4.2-2.5*oct)][wave];
  assert(Math.abs(ratio-db)<.005);
 }
 console.log('PASS pitch-dependent timbre trim',sr)
}
// Check the square fundamental and the filtered noise over the map's range.
for(const sr of [44100,48000,96000]){
 let previous=0;
 for(const hz of [144,432,864]){
  const h=new Hydro(sr),part={hz:new Float32Array(3001).fill(hz),vol:new Float32Array(3001).fill(.32)};
  h.set({t:0,seq:1,play:true,repeat:true,waves:[3],parts:[part]});
  run(h,sr/2);
  const square=run(h,sr);
  let crossings=0;
  for(let i=1;i<sr;i++)if(square[i-1]<=0&&square[i]>0)crossings++;
  assert(Math.abs(crossings-hz)<=1);
  const rms=x=>Math.sqrt(x.reduce((a,b)=>a+b*b,0)/x.length);
  assert(rms(square)>.009&&rms(square)<.02);
  h.set({waves:[4]});run(h,sr/2);
  const noise=run(h,sr);
  assert(rms(noise)>.0055&&rms(noise)<.0075);
  const change=rms(noise.slice(1).map((x,i)=>x-noise[i]))/rms(noise);
  assert(change>previous*1.2);previous=change;
  assert(Math.abs(change-Math.sqrt(2*(1-Math.exp(-2*Math.PI*hz/sr))))<.05);
  h.set({mixMask:0});run(h,sr/4|0);assert.equal(rms(run(h,1024)),0);
  console.log('PASS square and noise',sr,hz,rms(square).toFixed(4),rms(noise).toFixed(4))
 }
}

// Test the whole pitch trajectory, not just the opening note.
const rivers=Array.from({length:6},(_,slot)=>({q:{id:slot},slot}));
const choice=ids(rivers), pitches=[[864,360,250],[100,1010,200],[500],[160,227],[160,185],[200,290]];
const parts=pitches.map(hz=>({hz}));
rivers.forEach((r,i)=>choice.preferences.set(i,{pick:.95,priority:i/7}));
choice.assignWaves(rivers,parts,true);
assert.deepEqual(Array.from(choice.waveMessage().slice(0,6)),[0,0,3,4,3,3]);
choice.timbres.set(0,4);
choice.assignWaves(rivers,parts,true);
assert.deepEqual(Array.from(choice.waveMessage().slice(0,6)),[4,0,3,3,3,3]);
choice.timbres.clear();
choice.assignWaves(rivers,parts,false);
assert(!choice.waveMessage().includes(4));
for(let i=0;i<500;i++){
 const picker=ids(rivers);
 picker.assignWaves(rivers,parts);
 const w=picker.waveMessage();
 assert(w.filter(k=>k===4).length<=1);
 assert(w[0]!==3&&w[1]!==3&&w[5]!==4);
 picker.assignWaves(rivers,parts);
 assert.deepEqual(picker.waveMessage(),w);
}
console.log('PASS random voices, register limits, overrides and stable redraws')
