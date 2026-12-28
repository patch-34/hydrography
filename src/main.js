// Scaled Mercator coordinates, origin 37.62 E, 55.75 N. North is up.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k;
const tone={"paper": "#e1e4e7", "ink": "#1c2730", "sub": "#485660", "edge": "#b3bbc2", "rule": "#929fa8", "light": "#cbd2d8", "sheet": "#f4f6f8", "rust": "#1e5576", "marker": "#ffffff", "f5f4ea": "#fafbfd", "d8e3ca": "#d3dadd", "d7d4c4": "#d2d6db", "babaad": "#a5afb7", "dbd3bd": "#cbd2d6", "fffcee": "#ffffff", "d8c9aa": "#bfc8ce", "fffbea": "#ffffff", "8c9785": "#949ca2", "83988e21": "#5566762a", "a5d7ed": "#c9e5f3", "86c1dc": "#b0cfe0", "77b9d8": "#9cc6dd", "63b1d5": "#83b4cc", "f9f6e8ed": "#fafbfddd", "a8dff590": "#c3dfec99", "339bce": "#2283ba", "176286": "#14577e", "666f66": "#606a73", "424c42": "#242c33", "cdd2c3": "#d7dee3", "133b33b5": "#233647b5", "167fae": "#124e7f", "fffdf0": "#f9fcff", "c1": "#087372", "c2": "#b75032", "c3": "#385bb3", "c4": "#984879", "c5": "#94600d", "c6": "#557530"};
const supplied={"river":"#4cabe6","riverOpacity":59,"weight":151,"riverLabel":"#14577e","riverLabelOpacity":0,"glow":"#a8d7f0","glowOpacity":52,"blur":31,"spread":9,"rivers":"#83b4cc","riversOpacity":41,"stream":"#b0cfe0","streamOpacity":75,"canal":"#9cc6dd","canalOpacity":100,"water":"#c9e5f3","waterOpacity":97,"paper":"#ffffff","land":"#fffefa","landOpacity":86,"forest":"#d3dadd","forestOpacity":52,"grid":"#556676","gridOpacity":21,"tick":"#929fa8","tickOpacity":31,"city":"#242c33","cityOpacity":28,"district":"#606a73","districtOpacity":30,"station":"#606a73","stationOpacity":37,"street":"#d2d6db","streetOpacity":29,"road":"#cbd2d6","roadOpacity":29,"highway":"#bfc8ce","highwayOpacity":29,"rail":"#a5afb7","railOpacity":29,"border":"#949ca2","borderOpacity":29,"halo":"#fafbfd","haloOpacity":87,"c1":"#087372","c2":"#b75032","c3":"#385bb3","c4":"#984879","c5":"#94600d","c6":"#557530","pointAlpha":97,"radius":12,"digits":"#ffffff","digitsOpacity":100,"ring":"#434023","ringOpacity":45,"scan":"#233647","scanOpacity":71,"trace":1.55,"traceAlpha":100,"scoreGrid":"#d7dee3","scoreGridOpacity":100,"ink":"#332b1e","sub":"#485660","rule":"#dedede","edge":"#ffe0e0","sheet":"#ffffff","hover":"#e8e8e8","active":"#217bc4","activeText":"#ffffff","idle":"#edf0f2","light":"#fafafa","cursor":"#1c2730","rust":"#1e5576","marker":"#ffffff","scoreBg":"#f0f0f0","scoreBgOpacity":100,"c7":"#3d789e","c8":"#8056a3","c9":"#966249","c10":"#437a67","c11":"#98475c","c12":"#545c8d"};Object.assign(tone,supplied);
const colors=Array.from({length:12},(_,i)=>tone['c'+(i+1)]);
const skin=(()=>{
 const labels=['Реки','Карта','Голоса','Интерфейс'],blocks=labels.map(()=>[]),defaults={},fields={},settings={};
 const group=(i,s)=>blocks[i].push({title:s});
 function add(i,k,name,initial,max=100,step=1,unit='%'){
  const field={k,name,initial,max,step,unit,i,color:typeof initial==='string'};
  blocks[i].push(field);fields[k]=field;defaults[k]=initial;return field
 }
 function layer(i,k,name,c,a=100){
  const row=add(i,k,name,c);
  if(a!=null){row.opacity=k+'Opacity';defaults[row.opacity]=a;fields[row.opacity]={max:100,step:1,initial:a,k:row.opacity,i,unit:'%',name:'Непрозрачность · '+name}}
 }
 group(0,'Звучащие реки');
 layer(0,'river','Линия русла',tone['339bce']);
 add(0,'weight','Толщина линии',100,300,1);
 layer(0,'riverLabel','Названия',tone['176286']);
 group(0,'Свечение');
 layer(0,'glow','Ореол','#36aaea',68);
 add(0,'blur','Размытие',8,36,.5,'px');
 add(0,'spread','Ширина ореола',3,24,.5,'px');
 group(0,'Вода на карте');
 layer(0,'rivers','Сеть рек',tone['63b1d5']);
 layer(0,'stream','Ручьи',tone['86c1dc']);
 layer(0,'canal','Каналы',tone['77b9d8']);
 layer(0,'water','Водоёмы',tone['a5d7ed']);
 group(1,'Основа');
 layer(1,'paper','Фон страницы',tone.paper,null);
 layer(1,'land','Бумага карты',tone['f5f4ea']);
 layer(1,'forest','Лес',tone['d8e3ca'],23);
 layer(1,'grid','Сетка','#556676',5);
 layer(1,'tick','Деления',tone.rule,62);
 group(1,'Город');
 layer(1,'city','Города',tone['424c42'],72);
 layer(1,'district','Районы',tone['666f66'],50);
 layer(1,'station','Станции метро',tone['666f66'],39);
 layer(1,'street','Улицы',tone['d7d4c4'],29);
 layer(1,'road','Дороги',tone['dbd3bd'],29);
 layer(1,'highway','Магистрали',tone['d8c9aa'],29);
 layer(1,'rail','Железные дороги',tone['babaad'],29);
 layer(1,'border','Границы',tone['8c9785'],29);
 layer(1,'halo','Обводка текста','#fafbfd',87);
 group(2,'Цвет на карте и в партитуре');
 for(let i=1;i<=12;i++)layer(2,'c'+i,'Голос '+i,tone['c'+i],null);
 group(2,'Маркеры');
 add(2,'pointAlpha','Непрозрачность точек',100);
 add(2,'radius','Радиус точки',10,18,.5,'px');
 layer(2,'digits','Цифры',tone.marker);
 layer(2,'ring','Кант точки',tone['fffdf0']);
 layer(2,'scan','Вертикаль','#233647',71);
 group(2,'Партитура');
 add(2,'trace','Толщина кривых',1.55,5,.05,'px');
 add(2,'traceAlpha','Непрозрачность кривых',100);
 layer(2,'scoreGrid','Сетка графика',tone['cdd2c3']);
 group(3,'Страница и текст');
 blocks[3].push(fields.paper);
 for(const [k,name,c] of [['ink','Основной текст',tone.ink],['sub','Подписи',tone.sub],['rule','Рамки',tone.rule],['edge','Разделители',tone.edge],['sheet','Поле поиска',tone.sheet],['hover','При наведении','#d4dde4']])layer(3,k,name,c,null);
 group(3,'Плеер');
 for(const [k,name,c] of [['active','Активные кнопки',tone.ink],['activeText','Знаки на кнопках',tone.paper],['idle','Остальные кнопки','#edf0f2'],['light','Повтор',tone.light],['cursor','Курсор',tone.ink],['rust','Акцент',tone.rust],['marker','Цифры в списке',tone.marker]])layer(3,k,name,c,null);
 layer(3,'scoreBg','Фон партитуры',tone.sheet);
 fields.radius.min=5;fields.weight.min=10;fields.trace.min=.2;
 // Append fields to preserve the numeric property IDs in older shared links.
 group(1,'Рельеф');add(1,'relief','Интенсивность рельефа',90);
 Object.assign(defaults,supplied);Object.assign(settings,defaults);
 return {labels,blocks,defaults,fields,settings}
})();
const inkSet=skin.settings, alphaLayer=k=>inkSet[k+'Opacity']/100;
const tint=(hex,amount)=>hex+Math.round(Math.max(0,Math.min(1,amount))*255).toString(16).padStart(2,'0');

const riverFont="italic 16px Georgia,serif",cityFont="bold 18px Georgia,serif";
const D=300,N=3000;
const kind=['','Ручей','Канал','Река'],wave=['Синус','Треугольник','Пила'];
function inside(q,v){return q.a<=v.r&&q.b<=v.b&&q.c>=v.l&&q.d>=v.t}
// Clip to the viewport and keep separate stretches separate across exits.
function clip(q,v){
 let p=q.p,out=[],a=null;
 for(let i=2;i<p.length;i+=2){
  const x=p[i-2],y=p[i-1],dx=p[i]-x,dy=p[i+1]-y;
  if(!dx&&!dy)continue;
  let lo=0,hi=1;
  if(dx){lo=Math.max(lo,((dx>0?v.l:v.r)-x)/dx);hi=Math.min(hi,((dx>0?v.r:v.l)-x)/dx)}
  else if(x<v.l||x>v.r){a=null;continue}
  if(dy){lo=Math.max(lo,((dy>0?v.t:v.b)-y)/dy);hi=Math.min(hi,((dy>0?v.b:v.t)-y)/dy)}
  else if(y<v.t||y>v.b){a=null;continue}
  if(hi<=lo){a=null;continue}
  if(!a||lo>0){
   a={q,p:[[x+lo*dx,y+lo*dy,0]],len:0,key:q.id+'-'+out.length};
   out.push(a)
  }
  a.len+=Math.hypot(dx,dy)*(hi-lo);a.p.push([x+hi*dx,y+hi*dy,a.len]);
  if(hi<1)a=null
 }
 return out
}
function frameRivers(v,rows){
 let all=[];
 for(let q of rows)if(inside(q,v))for(let seg of clip(q,v)){
  let minX=v.r,maxX=v.l;
  for(const p of seg.p){minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0])}
  seg.rank=(seg.len+.48*(maxX-minX))*(q.name?1.38:1)*[0,1,1.09,1.24][q.type];
  seg.my=seg.p[Math.floor(seg.p.length/2)][1];all.push(seg)
 }
 return all.sort((a,b)=>b.rank-a.rank||a.q.id-b.q.id)
}
// Keep up to six anchor lines. Fill the other slots from different
// areas of the frame, picking short named waterways before large ones.
function choose(all,pins,cap=8,frame){
 const used=new Set(),result=[];
 const key=r=>r.q.name||r.q.id;
 function take(r,detail){
  if(!r||result.length>=cap||used.has(key(r)))return;
  used.add(key(r));result.push({...r,detail:!!detail})
 }
 for(const id of pins)take(all.find(r=>r.q.id===id));
 for(const r of all){if(result.length>=Math.min(cap,6))break;take(r,false)}
 const mainCount=result.length;
 if(cap>mainCount&&all.length){
  const extent=frame?Math.max(frame.w,frame.h):all[0].len;
  const buckets=Array.from({length:8},()=>[]);
  const candidates=new Set();
  for(const r of all){
   const id=key(r);if(used.has(id)||candidates.has(id))continue;
   candidates.add(id);
   if(!r.q.name||r.len<extent*.009||r.len>extent*.18)continue;
   const m=r.p[r.p.length>>1],cell=frame?clamp(Math.floor((m[0]-frame.l)*4/frame.w),0,3)+(r.my>frame.t+.5*frame.h?4:0):0;
   buckets[cell].push(r)
  }
  for(let k=0;k<cap-mainCount;k++){
   let best=null,val=-1;
   for(const pool of buckets)for(let i=0;i<Math.min(pool.length,10);i++){
    const r=pool[i];if(used.has(key(r)))continue;
    let dist=1;
    const m=r.p[r.p.length>>1];
    for(const z of result){
     const b=z.p[z.p.length>>1];dist=Math.min(dist,Math.hypot(m[0]-b[0],m[1]-b[1])/extent)
    }
    const quality=(.25+Math.min(.30,dist)*3)*(.94+Math.min(.15,r.len/extent))*(r.q.type===1?1.1:1);
    if(quality>val){best=r;val=quality}
   }
   if(!best)break;take(best,true)
  }
  for(const r of all){if(result.length>=cap)break;take(r,true)}
 }
 return result.slice(0,mainCount).sort((a,b)=>a.my-b.my).concat(result.slice(mainCount))
}
const arr=()=>new Float64Array(N+1);
function gauss(a,sigma){
 let y=arr(),n=Math.ceil(sigma*3),w=[],z=0;
 for(let i=-n;i<=n;i++){let v=Math.exp(-i*i/(2*sigma*sigma));w.push(v);z+=v}
 for(let j=0;j<=N;j++){
  let s=0;for(let i=-n;i<=n;i++)s+=a[clamp(j+i,0,N)]*w[i+n];y[j]=s/z
 }
 return y
}
const steps=Array.from({length:35},(_,i)=>1200*(Math.floor(i/5)-3+Math.log2([1,1.125,1.25,1.5,5/3][i%5])));
function tune(p){
 let v=p.map((x,i)=>(p[Math.min(N,i+1)]-p[Math.max(0,i-1)])*5);
 let speed=gauss(v.map(Math.abs),12),avg=gauss(v,12);
 return gauss(p.map((x,j)=>{
  let a=speed[j]+1.5*(speed[j]-Math.abs(avg[j])),motion=a*a/(a*a+784);
  let i=steps.findIndex(s=>s>x),l=steps[i-1],h=steps[i],ph=(x-l)/(h-l);
  let z=clamp((ph-.5)/(.29+.52*motion)+.5,0,1);
  return l+(h-l)*mix(z*z*(3-2*z),ph,.012+.185*motion)
 }),5.8)
}
function trajectory(r,v,flow){
 let p=r.p,X=arr(),Y=arr(),A=arr();
 if(flow){
  for(let j=0,i=1;j<=N;j++){
   let d=j/N*r.len;
   while(i<p.length-1&&p[i][2]<d)i++;
   let a=p[i-1],b=p[i],k=(d-a[2])/(b[2]-a[2]);
   X[j]=mix(a[0],b[0],k);Y[j]=mix(a[1],b[1],k);A[j]=1
  }
 }else{
  // Choose the nearest branch to the last crossing to keep a single voice.
  const crosses=Array.from({length:N+1},()=>[]);
  for(let i=1;i<p.length;i++){
   let a=p[i-1],b=p[i],x=(a[0]-v.l)/v.w*N,y=(b[0]-v.l)/v.w*N;
   for(let j=Math.max(0,Math.round(Math.min(x,y)));j<=Math.min(N,Math.round(Math.max(x,y)));j++)
    crosses[j].push(mix(a[1],b[1],clamp((j-x)/(y-x||1),0,1)))
  }
  let last=p[0][1],first=-1;
  for(let j=0;j<=N;j++){
   X[j]=v.l+v.w*j/N;
   if(crosses[j].length){
    last=crosses[j].reduce((a,b)=>Math.abs(a-last)<Math.abs(b-last)?a:b);
    if(first===-1)first=j;A[j]=1
   }
   Y[j]=last
  }
  if(first>0)Y.fill(Y[first],0,first);
  A=gauss(A,18)
 }
 let cents=gauss(Y.map(y=>1200*Math.log2(1.25)+3000*(.5-(y-v.t)/v.h)),flow?11:16);
 return {X,Y,A,free:cents,lad:tune(cents)}
}
function arrange(chosen,v,flow,lad=true){
 const parts=chosen.map(r=>trajectory(r,v,flow)),n=parts.length;
 // A bounded 3 dB/octave tilt per fundamental, before ensemble normalization.
 // Keep a single-river score unchanged. Timbre, unison and detail weights still apply.
 const centre=1200*Math.log2(360/288);
 // Oscillator numbers no longer determine the level of a river.
 const rms=.707;
 for(let i=0;i<n;i++){
  const a=parts[i],relative=clamp((chosen[i].len/Math.max(v.w,v.h))**.18,.65,1.15);
  a.gain=gauss((lad?a.lad:a.free).map((c,j)=>{
   let pile=0;
   for(let b of parts)pile+=b.A[j]*Math.exp(-(((c-(lad?b.lad:b.free)[j])/30)**2));
   const trim=n===1?1:10**(clamp((c-centre)/400,-3.5,3)/20);
   return trim*26*relative*(chosen[i].detail?.53:1)/Math.max(1,pile)**.44
  }),22)
 }
 let balance=gauss(arr().map((_,j)=>{
  let sum=0;for(let i=0;i<n;i++)sum+=(parts[i].gain[j]*parts[i].A[j]*rms)**2;
  return 44/Math.max(Math.sqrt(sum),13)
 }),24);
 for(let i=0;i<n;i++){
  let a=parts[i];
  a.vol=a.gain.map((g,j)=>clamp(g*balance[j]*a.A[j],0,113)/127)
 }
 // Avoid reinforcing near-unisons in large ensembles after normalization.
 if(n>6){
  const norm=gauss(arr().map((_,j)=>{
   let total=0;
   for(let i=0;i<n;i++){
    const p=parts[i];total+=p.vol[j]*rms
   }
   return Math.min(1,.88/Math.max(.001,total))
  }),18);
  for(let a of parts)for(let j=0;j<=N;j++)a.vol[j]*=norm[j]
 }
 return parts
}
function audioData(parts,lad){
 return parts.map(a=>({hz:Float32Array.from(lad?a.lad:a.free,c=>288*2**(c/1200)),vol:Float32Array.from(a.vol)}))
}

// Retain the oscillator of each surviving waterway. Allocate replacements
// by proximity to the current register, even with fewer than six lines.
function assign(next,prior,live,frame,time,flowing,frequencies){
 const available=new Set(Array.from({length:Math.max(next.length,6)},(_,i)=>i));
 const old=prior.map(r=>({slot:r.slot,id:r.q.id,name:r.q.name}));
 next.forEach(r=>r.slot=null);
 if(live){
  for(const exact of [true,false])for(const r of next){
   if(r.slot!=null)continue;
   const same=old.find(a=>available.has(a.slot)&&(exact?r.q.id===a.id:r.q.name&&r.q.name===a.name));
   if(same){r.slot=same.slot;available.delete(same.slot)}
  }
 }
 for(const r of next){
  if(r.slot!=null)continue;
  let best=Infinity;
  const p=r.p,idx=flowing?p.findIndex(o=>o[2]>=time/300*r.len):-1;
  const y=idx<0?r.my:p[idx][1],target=360*2**((.5-(y-frame.t)/frame.h)*2.5);
  for(const i of available){
   const cost=live&&frequencies&&old.some(o=>o.slot===i)?Math.abs(Math.log2(frequencies[i]/target)):6+i;
   if(cost<best){r.slot=i;best=cost}
  }
  available.delete(r.slot)
 }
 return next.sort((a,b)=>a.slot-b.slot)
}

function prepare(request,rows){
 const {frame,prior,live,time,flowing,frequencies,ids,limit,tuned}=request;
 const all=frameRivers(frame,rows);
 // In guided mode keep the Oka even where minor tributaries are longer.
 const keep=request.anchor==null?ids:[request.anchor,...ids.filter(x=>x!==request.anchor)];
 const selected=assign(choose(all,keep,limit,frame),prior,live,frame,time,flowing,frequencies);
 const tracks=arrange(selected,frame,flowing,tuned);
 for(const r of selected){const {id,name,type}=r.q;r.q={id,name,type}}
 for(const a of tracks)delete a.gain;
 return {tracks,selected}
}

class Hydro{
 constructor(sr){
  this.listen=new Float64Array(12).fill(1);
  // Sample-rate independent envelopes. Reversing a fade retains its progress.
  this.attack=1/Math.round(sr*.16);this.release=1/Math.round(sr*.26);
  this.voiceIn=1/Math.round(sr*.09);this.voiceOut=1/Math.round(sr*.135);
  this.mixMask=4095;
  this.wave=new Uint8Array(12);
  this.waveMix=Float64Array.from({length:36},(_,i)=>i%3===0?1:0);
  this.waveFrom=new Float64Array(36);this.waveLeft=new Uint32Array(12);
  this.fadeSamples=Math.round(sr*.24);
  this.sr=sr;this.speed=1;this.seq=0;this.wraps=0;this.gate=0;this.play=false;this.t=0;this.parts=[];
  this.f=new Float64Array(12).fill(440);this.v=new Float64Array(12);
  this.tri=new Float64Array(12);this.phase=new Float64Array(12);
  this.fc=1-Math.exp(-1/(sr*.025));this.vc=1-Math.exp(-1/(sr*.005));
  this.p1=new Float64Array(12);this.p2=new Float64Array(12);
  this.g1=new Float64Array(12);this.g2=new Float64Array(12);
  this.ctrlF=new Float64Array(12);this.ctrlV=new Float64Array(12);
  this.left=0;this.span=Math.round(sr*3.6);this.step=1-Math.exp(-16/(sr*.59));
  this.sine=new Float64Array(8193);
  for(let j=0;j<=8192;j++)this.sine[j]=Math.sin(j*Math.PI/4096);
  this.edge=1
 }
 morph(){
  if(!this.left||this.left<this.sr*1.25){
   for(let i=0;i<12;i++){
    this.p1[i]=this.p2[i]=Math.log2(this.f[i]);
    this.g1[i]=this.g2[i]=this.v[i]
   }
  }
  this.left=this.span
 }
 // Three amplitude ramps share one phase. Retarget from the current mix,
 // including when the user picks a third shape during a transition.
 setWaves(waves){
  for(let i=0;i<12;i++){
   const kind=waves[i];
   if(!Number.isInteger(kind)||kind<0||kind>2||kind===this.wave[i])continue;
   this.wave[i]=kind;
   const n=this.waveLeft[i]=this.gate&&this.v[i]>1e-7?this.fadeSamples:0;
   for(let k=0;k<3;k++){
    const j=3*i+k,to=kind===k?1:0;
    this.waveFrom[j]=this.waveMix[j];
    if(!n)this.waveMix[j]=to
   }
  }
 }
 sample(i,p,d){
  const j=i*3,m=this.waveMix;
  if(this.waveLeft[i]){
   const u=1-(--this.waveLeft[i])/this.fadeSamples,a=u*u*(3-2*u);
   for(let k=0;k<3;k++){
    const from=this.waveFrom[j+k];
    m[j+k]=from+((this.wave[i]===k?1:0)-from)*a
   }
  }
  // Centre the rising edges on the sine's zero crossing. Keep the
  // integrator warm, so switching to triangle never starts from zero.
  const q=p<.75?p+.25:p-.75;
  const sq=(q<.5?1:-1)+this.blep(q,d)-this.blep(q<.5?q+.5:q-.5,d);
  this.tri[i]=(this.tri[i]+sq*d)*(1-d);
  const pos=p*8192,z=pos|0;
  let x=m[j]*(this.sine[z]+(pos-z)*(this.sine[z+1]-this.sine[z]));
  x+=m[j+1]*4.8*this.tri[i];
  if(m[j+2]){
   const r=p<.5?p+.5:p-.5;
   x+=m[j+2]*.72*(r*2-1-this.blep(r,d))
  }
  return x
 }
 set(m){
  if(m.waves){
   this.setWaves(m.waves);
   if(m.seq==null&&m.speed==null&&m.mixMask==null&&!m.parts&&!m.packed&&m.play==null&&m.t==null)return
  }
  // A live tempo change leaves the cursor, oscillator phases and current morph intact.
  if(m.speed!=null){
   if(Number.isFinite(m.speed)&&m.speed>=.5&&m.speed<=24)this.speed=m.speed;
   if(m.seq==null&&m.mixMask==null)return
  }
  if(m.mixMask!=null){
   this.mixMask=m.mixMask;
   if(!this.play&&!this.gate)for(let i=0;i<12;i++)this.listen[i]=(this.mixMask>>i)&1;
   if(m.seq==null)return
  }
  const live=this.play;
  if(m.packed){
   const curves=new Array(12).fill(null);
   for(let i=0;i<12;i++)if(m.mask&(1<<i)){
    const p=i*6002;
    curves[i]={hz:m.packed.subarray(p,p+3001),vol:m.packed.subarray(p+3001,p+6002)}
   }
   m.parts=curves
  }
  if(m.parts){
   if(live&&m.play&&m.t==null)this.morph();
   else this.left=0;
   this.parts=m.parts
  }
  if(m.t!=null){
   this.t=m.t;this.left=0;this.wraps=0;
   if(!live&&!this.gate)this.edge=1
  }
  this.play=m.play;this.repeat=m.repeat;this.seq=m.seq
 }
 blep(t,d){
  if(t<d){let x=t/d;return 2*x-x*x-1}
  if(t>1-d){let x=(t-1)/d;return x*x+2*x+1}
  return 0
 }
 // Retarget a pair of low-pass stages in log pitch and linear amplitude.
 // During long drags, later frames retain the motion already in progress.
 smooth(j,a){
  let u=Math.min(1,this.left/(this.sr*1.2)),w=u*u*(3-2*u);
  for(let i=0;i<12;i++){
   const b=this.parts[i],k=this.step;
   let h=b?b.hz[j]+(b.hz[j+1]-b.hz[j])*a:this.f[i],v=b?b.vol[j]+(b.vol[j+1]-b.vol[j])*a:0;
   const p=b?Math.log2(h):this.p2[i];
   this.p1[i]+=(p-this.p1[i])*k;this.p2[i]+=(this.p1[i]-this.p2[i])*k;
   this.g1[i]+=(v-this.g1[i])*k;this.g2[i]+=(this.g1[i]-this.g2[i])*k;
   this.ctrlF[i]=2**(p+(this.p2[i]-p)*w);
   this.ctrlV[i]=v+(this.g2[i]-v)*w;
  }
 }
 block(buf){
  const sr=this.sr;
  if(!this.play&&!this.gate){buf.fill(0);return}
  // Only the score clock runs faster. DSP, envelopes and pitch stay in real seconds.
  const master=(119/127)/6,step=this.speed/sr,slew=Math.max(1/sr,step);
  for(let k=0;k<buf.length;k++){
   const u=this.t*10,j=Math.min(2999,Math.floor(u)),a=u-j;
   let s=0;
   if(this.play&&this.left>0&&((k&15)===0||this.left===this.span))this.smooth(j,a);
   for(let i=0;i<12;i++){
    const goal=(this.mixMask>>i)&1;
    let g=this.listen[i];
    if(g!==goal){
     g=this.listen[i]=goal?Math.min(1,g+this.voiceIn):Math.max(0,g-this.voiceOut)
    }
    let b=this.parts[i],h=this.f[i],v=0;
    if(!b&&this.v[i]<1e-9&&(!this.left||this.ctrlV[i]<1e-9))continue;
    // Hold the last audible pitch through pause, even if the map changes.
    if(!this.play)v=this.v[i];
    else if(this.left>0){h=this.ctrlF[i];v=this.ctrlV[i]}
    else if(b){h=b.hz[j]+(b.hz[j+1]-b.hz[j])*a;v=b.vol[j]+(b.vol[j+1]-b.vol[j])*a}
    // No portamento from 440 Hz or the previous scene when transport starts silent.
    if(!this.gate&&this.play){this.f[i]=h;this.tri[i]=0;this.phase[i]=0}
    else this.f[i]+=(h-this.f[i])*this.fc;
    this.v[i]+=(v-this.v[i])*this.vc;
    let p=this.phase[i],d=this.f[i]/sr,x;
    x=this.sample(i,p,d);
    this.phase[i]=p+d>=1?p+d-1:p+d;s+=this.v[i]*x*(g*g*(3-2*g))
   }
   if(this.play&&this.left>0)this.left--;
   this.gate=this.play?Math.min(1,this.gate+this.attack):Math.max(0,this.gate-this.release);
   const g=this.gate;
   buf[k]=s*master*g*g*(3-2*g)*this.edge;
   if(this.play){
    // Preserve the longer ending of a non-looping score.
    const q=this.repeat?1:Math.max(0,Math.min(1,(300-this.t)/6));
    this.edge+=Math.max(-slew,Math.min(slew,q*q*(3-2*q)-this.edge));
    this.t+=step;
    if(this.t>=300-1e-8){
     if(this.repeat){this.t=Math.max(0,this.t-300);this.wraps++;this.morph()}
     else{this.t=300;this.play=false;if(this.edge<1e-5)this.gate=0}
    }
   }
  }
 }
}

const $=id=>document.getElementById(id),on=(id,f)=>$(id).onclick=f;
/*IO*/
let db={layers:region.counts.map(()=>[]),places:[],rivers:[]},chosen=[],pins=[],parts=[],voices=[],flow=true,lad=true,repeat=true,playing=false,t=0;
let [cx,cy,width]=region.home;
let W=0,H=0,G=0,B=0,v,unit,changing=false,hover=-1;
const map=$('base'),overlay=$('moving'),seek=$('seek'),PI=Math.PI;
const px=x=>(x-v.l)/unit,py=y=>(y-v.t)/unit,lat=y=>Math.atan(Math.sinh((region.projection.originY-y/region.projection.mx)*Math.PI/180))*180/Math.PI,lon=x=>region.projection.lon+x/region.projection.mx;
const DPR=Math.min(2,devicePixelRatio||1);
function canvas(el,w,h){
 let nw=Math.round(w*DPR),nh=Math.round(h*DPR);
 if(el.width!==nw||el.height!==nh){el.width=nw;el.height=nh}
 let c=el.getContext('2d');c.setTransform(DPR,0,0,DPR,0,0);
 c.globalAlpha=1;c.clearRect(0,0,w,h);return c
}
/*TERRAIN*/
function view(){
 const maxW=Math.max(region.overview[2],region.overview[3]*W/H,listening.frame?.w||0);
 width=clamp(width,650,maxW);const [xmin,ymin,xmax,ymax]=region.centerBounds;cx=clamp(cx,xmin,xmax);cy=clamp(cy,ymin,ymax);
 unit=width/W;
 const height=listening.frame?.h||H*unit;
 v={l:cx-width/2,r:cx+width/2,t:cy-height/2,b:cy+height/2,w:width,h:height};
 follow(v);
 $('plus').disabled=width<=(touring?5000:650);$('minus').disabled=width>=(touring?76000:maxW-1);
 const metres=unit*Math.cos(lat(cy)*Math.PI/180)*111320/region.projection.mx;
 const m=[10,20,50,100,200,500,1000,2000,5000,10000,20000,50000,100000,200000,500000,1000000,2000000].filter(m=>m/metres<=W*.22&&m/metres<120).pop()||10;
 $('bar').style.width=m/metres+'px';$('scale').textContent=m<1000?m+' м':m/1000+' км';
 const longitude=lon(cx);
 $('coords').textContent=lat(cy).toFixed(4)+'° N  '+(longitude>180?(360-longitude).toFixed(4)+'° W':longitude.toFixed(4)+'° E')
}
const titleFor=r=>r.q.name||({'1':'Безымянный ручей','2':'Канал','3':'Безымянная река'}[r.q.type]);
function path(c,p){
 c.moveTo(px(p[0][0]),py(p[0][1]));
 for(let j=1;j<p.length;j++)c.lineTo(px(p[j][0]),py(p[j][1]))
}
function paint(fast=false){
 const c=canvas(map,W,H);
 c.globalAlpha=alphaLayer('land');c.fillStyle=inkSet.land;c.fillRect(0,0,W,H);
 const relief=terrain.draw(c,fast);
 c.lineJoin=c.lineCap='round';
 function layer(n,col,size,min,which=0){
  let k=0;
  function flush(){if(size){c.strokeStyle=col;c.lineWidth=size;c.stroke()}else{c.fillStyle=col;c.fill()}c.beginPath();k=0}
  c.beginPath();
  for(let q of db.layers[n]){
   if(!inside(q,v)||q.L<unit*(fast&&width>100000?Math.max(5,min):min)||which&&q.type!==which)continue;
   let p=q.p,last=-1e6,ly=-1e6;
   for(let i=0;i<p.length;i+=2){
    let x=px(p[i]),y=py(p[i+1]);
    if(i===0)c.moveTo(x,y);
    else if(i===p.length-2||Math.abs(last-x)+Math.abs(ly-y)>(fast?1.7:.56))c.lineTo(x,y);else continue;
    last=x;ly=y;k++
   }
   if(!size)c.closePath();
   if(k>2300)flush()
  }
  flush()
 }
 c.globalAlpha=alphaLayer('forest')*(1-.72*relief);layer(2,inkSet.forest,0,16);
 c.globalAlpha=alphaLayer("street");
 if(unit<120){
  if(unit<65)layer(5,inkSet.street,1,1.5);
  c.globalAlpha=alphaLayer('rail');if(!fast){c.setLineDash([2,3]);layer(6,inkSet.rail,1,3);c.setLineDash([])}
  c.globalAlpha=alphaLayer('road');layer(4,inkSet.road,1.7,0);layer(4,inkSet.land,1,0);
 }
 c.globalAlpha=alphaLayer('highway');layer(3,inkSet.highway,unit<90?2.7:1.3,0);
 if(unit<90)layer(3,inkSet.land,1.6,0);
 c.globalAlpha=alphaLayer('border');c.setLineDash([4,4]);layer(7,inkSet.border,1,0);c.setLineDash([]);
 c.globalAlpha=alphaLayer('grid')*(1-.65*relief);c.strokeStyle=inkSet.grid;c.lineWidth=.7;c.beginPath();
 const gap=[100,200,500,1000,2000,5000,10000,20000,50000,100000,200000,500000,1000000,2000000].find(m=>m/unit>105)||2000000;
 for(let i=Math.ceil(v.l/gap)*gap;i<v.r;i+=gap){c.moveTo(px(i),0);c.lineTo(px(i),H)}
 for(let i=Math.ceil(v.t/gap)*gap;i<v.b;i+=gap){c.moveTo(0,py(i));c.lineTo(W,py(i))}
 c.stroke();
 c.globalAlpha=alphaLayer('tick');c.strokeStyle=inkSet.tick;c.lineWidth=1;c.beginPath();
 for(let i=Math.ceil(v.l/gap)*gap;i<v.r;i+=gap){const x=Math.floor(px(i))+.5;c.moveTo(x,0);c.lineTo(x,7);c.moveTo(x,H);c.lineTo(x,H-7)}
 for(let i=Math.ceil(v.t/gap)*gap;i<v.b;i+=gap){const y=Math.floor(py(i))+.5;c.moveTo(0,y);c.lineTo(7,y);c.moveTo(W,y);c.lineTo(W-7,y)}
 c.stroke();
 c.globalAlpha=1;
 c.globalAlpha=alphaLayer('water');layer(1,inkSet.water,0,5);
 c.globalAlpha=alphaLayer('stream');layer(0,inkSet.stream,unit>120?.70:1.25,fast?2:.3,1);
 c.globalAlpha=alphaLayer('canal');layer(0,inkSet.canal,unit>120?1:1.65,.3,2);
 c.globalAlpha=alphaLayer('rivers');layer(0,inkSet.rivers,unit>150?1.20:1.88,0,3);
 const used=[];
 if(!fast)for(let r of chosen){
    const a=r.p[0],x=px(a[0]),y=py(a[1]);
    used.push([x-13,y-13,x+13,y+13]);
    const course=parts[chosen.indexOf(r)];
    if(course && course.X){
      const j=clamp(Math.round(10*t),0,N),xx=clamp(px(course.X[j]),11,W-11),yy=clamp(py(course.Y[j]),11,H-11);
      used.push([xx-14,yy-14,xx+14,yy+14])
    }
 }
 function label(str,x,y,font,color,dot=false){
  if(!c.globalAlpha)return true;c.font=font;let w=c.measureText(str).width,h=16;
  if(x<4||x+w>W-4||y<9||y>H-9||used.some(a=>a[0]<x+w+6&&a[2]>x-6&&a[1]<y+10&&a[3]>y-10))return false;
  used.push([x-5,y-h/2,x+w+4,y+h/2]);c.fillStyle=color;c.textBaseline='middle';c.lineWidth=3.6;c.strokeStyle=tint(inkSet.halo,alphaLayer('halo'));
  if(dot){c.beginPath();c.arc(x-6,y-1,2.5,0,2*PI);c.stroke();c.fill()}
  c.strokeText(str,x,y);c.fillText(str,x,y);return true
 }
 // Feather the water only. Keep the labels, dots and centreline in focus.
 const sw=(unit>160?1.85:unit>60?2.14:2.62)*inkSet.weight/100;
 const bloom=W<500?.82:1;
 if(inkSet.glowOpacity&&chosen.length){
  c.save();c.globalAlpha=1;
  const energy=alphaLayer('glow')/.68, spread=inkSet.spread*bloom, blur=inkSet.blur*bloom, col=inkSet.glow;
  c.beginPath();
  for(const r of chosen)path(c,r.p);
  if(!fast){
   c.shadowBlur=blur*DPR;c.shadowColor=tint(col,.54*energy);
   c.strokeStyle=tint(col,.23*energy);c.lineWidth=sw+spread;c.stroke();
   c.shadowColor=tint(col,.68*energy);c.shadowBlur=blur*.575*DPR;
  }else{
   c.lineWidth=sw+spread+.375*blur;c.strokeStyle=tint(col,.14*energy);c.stroke()
  }
  c.lineWidth=sw+spread*.45;c.strokeStyle=tint(col,.45*energy);c.stroke();
  c.restore()
 }
 if(relief&&inkSet.riverOpacity){
  c.globalAlpha=relief*alphaLayer('river')*.93;c.strokeStyle=inkSet.halo;c.lineWidth=sw+2.5;
  c.beginPath();for(const r of chosen)path(c,r.p);c.stroke()
 }
 c.globalAlpha=Math.min(1,alphaLayer('river')*(1+.55*relief));
 for(const r of chosen){
  c.beginPath();path(c,r.p);
  c.lineWidth=sw+(r.q.type===3?.42*inkSet.weight/100:0);c.strokeStyle=inkSet.river;c.stroke()
 }
 c.globalAlpha=alphaLayer('riverLabel');
 if(!fast){
  chosen.forEach((r,i)=>{
   let s=titleFor(r);
   for(let f of [.47,.7,.27,.88,.13,.58,.35,.77,.19,.94,.05]){
    let p=r.p[Math.floor((r.p.length-1)*f)],x=px(p[0]),y=py(p[1]);
    if(label(s,x+5,y-12,riverFont,inkSet.riverLabel)||label(s,x-5-c.measureText(s).width,y+14,riverFont,inkSet.riverLabel))break
   }
  })
 }
 let limit=unit>220?1:unit>95?2:unit>38?3:unit>19?5:7;
 c.globalAlpha=.67;
 for(let [s,k,pop,x,y] of visiblePlaces(v,limit)){
  if(k>=limit)break;
  if(x<v.l||x>v.r||y<v.t||y>v.b||k===3&&unit>13)continue;
  if(k===3&&unit>8)continue;
  if(k===3)s='м. '+s;
  const labelKey=k===0?'city':k===3?'station':'district';c.globalAlpha=Math.min(1,alphaLayer(labelKey)*(1+relief*(k===0?.86:.49)))*(W<450&&labelKey==='district'?.86:1);
  let large=!k&&pop>150000;
  label(s,px(x)+7,py(y),(!k&&pop>1000000?cityFont:large?'bold 14px Plex,Arial':k<=1?'14px Plex,Arial':'12px Plex,Arial'),inkSet[labelKey],k!==2&&k!==6)
 }
}
function graphY(c){return B*(.5-(c-1200*Math.log2(1.25))/3250)}
function graph(){
 const c=canvas($('score'),G,B);
 c.globalAlpha=alphaLayer('scoreGrid');c.strokeStyle=inkSet.scoreGrid;c.lineWidth=.7;
 for(let j=1;j<5;j++){c.beginPath();c.moveTo(G*j/5,0);c.lineTo(G*j/5,B);c.stroke()}
 for(let p of steps){
  let y=graphY(p);if(y<0||y>B)continue;
  c.beginPath();c.moveTo(0,y);c.lineTo(G,y);c.stroke()
 }
 c.globalAlpha=inkSet.traceAlpha/100;parts.forEach((a,i)=>{
  c.globalAlpha=inkSet.traceAlpha/100*((mixMask&(1<<chosen[i].slot))||hover===i?1:.15);
  let f=lad?a.lad:a.free;
  c.strokeStyle=colors[chosen[i].slot];c.lineWidth=hover===i?inkSet.trace+1.45:inkSet.trace;c.beginPath();
  for(let j=0;j<=N;j+=2){
   const x=G*j/N,y=graphY(f[j]);
   if(!j||a.A[j]<.025||a.A[j-2]<.025)c.moveTo(x,y);else c.lineTo(x,y)
  }
  c.stroke()
 })
}
const fmt=s=>('0'+Math.floor(s/60)).slice(-2)+':'+('0'+Math.floor(s%60)).slice(-2);
function draw(){
 let c=canvas(overlay,W,H),h=canvas($('head'),G,B),tick=t*10,j=Math.min(N-1,Math.floor(tick)),a=tick-j,u=x=>mix(x[j],x[j+1],a);
 $('pin').style.left=t/3+'%';$('timeLine').style.setProperty('--pr',t/3+'%');
 if(!scrubbing)seek.value=t;
 $('clock').textContent=fmt(t);$('edClock').textContent=fmt(t);seek.setAttribute('aria-valuetext',fmt(t));

 if(!flow&&parts.length){
  c.beginPath();c.moveTo(W*t/D,0);c.lineTo(W*t/D,H);c.globalAlpha=alphaLayer('scan');c.strokeStyle=inkSet.scan;c.lineWidth=1.5;c.stroke()
 }
 const tags=$('voices').querySelectorAll('code');
 parts.forEach((p,i)=>{
  const slot=chosen[i].slot,actual=playing&&!scrubbing&&liveHz&&liveGain;
  const rawX=px(u(p.X)),rawY=py(u(p.Y)),x=clamp(rawX,inkSet.radius+1,W-inkSet.radius-1),y=clamp(rawY,inkSet.radius+1,H-inkSet.radius-1);
  const level=u(p.A),hz=actual?liveHz[slot]:u(voices[i].hz);
  const str=(actual?liveGain[slot]<.0003:level<.01)?'—':hz.toFixed(1).replace('.',',')+' Гц';
  if(tags[i]&&tags[i].textContent!==str)tags[i].textContent=str;
  if(actual?liveGain[slot]<.0003:level<.01)return;
  const opacity=(mixMask&(1<<slot))||hover===i?1:.22;
  h.globalAlpha=inkSet.traceAlpha/100*opacity;h.beginPath();h.arc(G*t/D,graphY(1200*Math.log2(hz/288)),3.5,0,PI*2);h.fillStyle=colors[slot];h.fill();
  if(level<.01||rawX<-.5||rawX>W+.5||rawY<-.5||rawY>H+.5)return;
  c.globalAlpha=Math.max(.88,level)*inkSet.pointAlpha/100*opacity;
  if(hover===i){c.beginPath();path(c,chosen[i].p);c.strokeStyle=inkSet.rust;c.lineWidth=5;c.stroke()}
  c.strokeStyle=tint(inkSet.ring,alphaLayer('ring'));c.lineWidth=2.2;c.fillStyle=colors[chosen[i].slot];
  c.beginPath();c.arc(x,y,inkSet.radius+(hover===i?3:0),0,2*PI);c.fill();c.stroke();
  c.fillStyle=tint(inkSet.digits,alphaLayer('digits'));c.font='bold '+Math.round(inkSet.radius*(i>=9?1:1.2))+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(String(i+1),x,y+.6);

 })
}
// Match the score's identity rule, even when an oscillator changes hands.
const solos=new Set(),mutes=new Set();
const riverKey=r=>r.q.name||r.q.id;
let mixMask=4095;
function readMix(){
 const isolated=chosen.some(r=>solos.has(riverKey(r)));
 let mask=isolated||chosen.length&&chosen.every(r=>mutes.has(riverKey(r)))?0:mixMask;
 for(const r of chosen){
  const bit=1<<r.slot,k=riverKey(r);
  if(isolated?solos.has(k):!mutes.has(k))mask|=bit;
  else mask&=~bit
 }
 mixMask=mask;
}
function syncMix(){
 const rows=$('voices').children;
 chosen.forEach((r,i)=>{
  const k=riverKey(r),row=rows[i];
  row.classList.toggle('quiet',!(mixMask&(1<<r.slot)));
  row.querySelector('.solo').setAttribute('aria-pressed',solos.has(k));
  row.querySelector('.mute').setAttribute('aria-pressed',mutes.has(k))
 });
 $('clearMix').disabled=!solos.size&&!mutes.size;
 $('mixLegend').hidden=!chosen.length&&!solos.size&&!mutes.size
}
function applyMix(){
 readMix();
 if(send)send({mixMask});
 syncMix();graph();draw()
}
function flipChannel(r,solo){
 const k=riverKey(r),a=solo?solos:mutes,b=solo?mutes:solos;
 if(a.has(k))a.delete(k);
 else{b.delete(k);a.add(k)}
 applyMix()
}
function mixButton(r,solo){
 const el=document.createElement('button');
 el.type='button';el.className='mixKey '+(solo?'solo':'mute');
 el.textContent=solo?'S':'M';
 el.title=(solo?'Соло':'Заглушить')+' · '+titleFor(r);
 el.setAttribute('aria-label',el.title);
 el.onclick=()=>flipChannel(r,solo);
 return el
}
$('clearMix').onclick=()=>{solos.clear();mutes.clear();applyMix()};

function reachKm(points){
 let metres=0;
 for(let i=1;i<points.length;i++){
  const p=points[i],q=points[i-1];
  const midLat=lat((p[1]+q[1])*.5);
  metres+=(p[2]-q[2])*Math.cos(midLat*Math.PI/180)*111320/region.projection.mx
 }
 return metres/1000
}
// Keep the user's choice on the atlas feature, even if its oscillator is reused.
const timbres=new Map();
const wavePaths=['M1 10C5 -1 10 -1 15 10S25 21 29 10','M1 10L8 2L22 18L29 10','M1 17L14 3V17L28 3V17'];
function waveOf(r){return timbres.get(r.q.id)??0}
function waveMessage(){
 const waves=new Int8Array(12).fill(-1);
 for(const r of chosen)waves[r.slot]=waveOf(r);
 return waves
}
function waveControl(r){
 const label=document.createElement('label');
 label.className='waveControl';
 label.innerHTML='<svg viewBox="0 0 30 20" aria-hidden="true"><path/></svg><select></select>';
 const select=label.querySelector('select');
 wave.forEach((name,i)=>select.add(new Option(name,String(i))));
 let pointer=false;
 select.onpointerdown=()=>{pointer=true};
 select.onkeydown=select.onblur=()=>{pointer=false};
 select.onchange=()=>{
  const value=select.selectedIndex;
  if(value<0||value>=wave.length)return;
  if(value===0)timbres.delete(r.q.id);else timbres.set(r.q.id,value);
  syncWave(label,r);
  if(send)send({waves:waveMessage()});
  if(pointer)select.blur()
 };
 syncWave(label,r);
 return label
}
function syncWave(label,r){
 const value=waveOf(r),el=label.querySelector('select');
 el.selectedIndex=value;
 el.setAttribute('aria-label','Форма волны · '+titleFor(r));
 el.title='Форма волны · '+wave[value]+' · '+titleFor(r);
 label.querySelector('path').setAttribute('d',wavePaths[value])
}
function names(){
 const root=$('voices');
 while(root.children.length>chosen.length)root.lastElementChild.remove();
 chosen.forEach((r,i)=>{
  const key=r.q.id+'-'+r.slot,old=root.children[i],cur=pins.includes(r.q.id),s=titleFor(r);
  const tooltip=s+(r.detail?' · Тихий голос':'')+' · '+reachKm(r.p).toFixed(2)+' км';
  if(old&&old.dataset.key===key){
   const label=old.firstElementChild;label.title=tooltip;label.setAttribute('aria-pressed',cur);syncWave(old.querySelector('.waveControl'),r);return
  }
  const b=document.createElement('button');
  b.style.setProperty('--c',colors[chosen[i].slot]);b.setAttribute('aria-pressed',cur);

  b.innerHTML='<i>'+(i+1)+'</i><span></span><code></code>';
  b.querySelector('span').textContent=s;
  b.onclick=()=>toggle(r);
  b.className='river';
  b.title=tooltip;
  const row=document.createElement('div');row.className='channel';row.dataset.key=key;
  row.append(b,waveControl(r),mixButton(r,true),mixButton(r,false));
  row.onpointerenter=()=>{hover=i;graph();draw()};
  row.onpointerleave=()=>{hover=-1;graph();draw()};if(old)old.replaceWith(row);else root.append(row)
 });
 syncMix();
 $('summary').textContent='Голоса · '+chosen.length;
 $('reset').hidden=!pins.length;
 $('play').disabled=!playing&&!chosen.length;seek.disabled=!playing&&!chosen.length;
 $('notice').hidden=!!chosen.length;
 $('notice').textContent='Здесь нет русел. Сдвинь карту к воде или отдали её.';
 $('helpText').textContent=touring?'Пробел — играть или поставить на паузу. Нажми на город для перехода. Потяни карту мышью для свободного движения.':(!flow?'Между пересечениями бывает тишина. ':'')+(pins.length?'◆ — закреплённый участок. Нажми ещё раз, чтобы снять закрепление.':'Нажми на реку, чтобы закрепить её в партитуре. Во время звучания можно двигать карту и менять масштаб.')
}

let ac,node,initAudio,send,seq=0,scrubbing=false,liveHz=null,liveGain=null;
let dirty=true,lastTick=0,seenWraps=0;
function deliver(reposition=false){
 if(!send)return;
 const msg={mixMask,speed,seq:++seq,t:reposition||!playing?t:null,play:playing,repeat:repeat||(touring&&chapter===0)};
 if(msg.t!=null)seenWraps=0;
 if(dirty){
  // A single transferable backing store. No score cloning on the audio thread.
  const packed=new Float32Array(6002*(1+Math.max(-1,...chosen.map(r=>r.slot))));
  let mask=0;
  chosen.forEach((r,i)=>{const k=r.slot*6002;mask|=1<<r.slot;packed.set(voices[i].hz,k);packed.set(voices[i].vol,k+3001)});
  msg.mask=mask;msg.packed=packed;msg.waves=waveMessage();
 }
 send(msg);dirty=false
}
function ui(){
 $('edPlay').setAttribute('aria-label',playing?'Пауза':'Играть');$('edIcon').setAttribute('d',playing?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3L21 12 6 21Z');
 $('play').setAttribute('aria-label',playing?'Пауза':'Играть');
 $('play').title=(playing?'Пауза':'Играть')+' · Пробел';
 $('repeat').title=touring?'Повторять эту часть маршрута':'Повторять';
 $('icon').setAttribute('d',playing?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3L21 12 6 21Z');
 $('repeat').setAttribute('aria-pressed',repeat)
}
function report(m){
 if(!playing||m.seq!==seq||scrubbing)return;
 liveHz=m.f;liveGain=m.v;t=clamp(m.t,0,D);
 if(m.wraps!==seenWraps){
  seenWraps=m.wraps;
  if(touring&&!chapter&&!repeat){selectLeg(1,true);return}
 }
 if(!m.play){playing=false;ui();$('play').disabled=!chosen.length;if(touring&&cameraTime<D*trip.arrival)travel(true)}
 if(touring&&m.play)travel();
 if(!m.play||performance.now()-lastTick>26){draw();lastTick=performance.now()}
}
async function connect(){
 try{
  const script=Hydro.toString()+`
  class RiverVoices extends AudioWorkletProcessor {
   constructor(){super();this.raw=new Hydro(sampleRate);this.count=0;this.port.onmessage=e=>this.raw.set(e.data)}
   process(ins,outs){
    const a=outs[0][0],live=this.raw.play;
    this.raw.block(a);
    if(live&&(!this.raw.play||(this.count+=a.length)>=sampleRate/32)){
     this.count=0;this.port.postMessage({seq:this.raw.seq,t:this.raw.t,wraps:this.raw.wraps,play:this.raw.play,f:this.raw.f,v:this.raw.v})
    }
    return true
   }
  }
  registerProcessor('hydro-rivers',RiverVoices)`;
  const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
  try{await ac.audioWorklet.addModule(url)}finally{URL.revokeObjectURL(url)}
  node=new AudioWorkletNode(ac,'hydro-rivers',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1]});
  send=m=>node.port.postMessage(m,m.packed?[m.packed.buffer]:[]);node.port.onmessage=e=>report(e.data);
  node.onprocessorerror=()=>{stop();$('status').textContent='Ошибка звука. Обнови страницу.'}
 }catch(_){
  const raw=new Hydro(ac.sampleRate);
  node=ac.createScriptProcessor(2048,0,1);
  send=m=>raw.set(m);
  node.onaudioprocess=e=>{let was=raw.play;raw.block(e.outputBuffer.getChannelData(0));if(was)report(raw)}
 }
 node.connect(ac.destination)
}
async function play(){
 if(!chosen.length)return;
 if(t>=D-.01){t=0;if(touring){if(!chapter&&!repeat)selectLeg(1);else travel(true)}}
 playing=true;ui();$('status').textContent='';
 try{
  if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'});
  const resume=ac.resume();
  if(!initAudio)initAudio=connect().catch(e=>{initAudio=null;throw e});
  await Promise.all([initAudio,resume]);deliver(true)
 }catch(_){playing=false;ui();$('status').textContent='Браузер не включил звук. Попробуй открыть карту в Safari или Chrome.'}
}
function stop(){playing=false;ui();deliver();$('play').disabled=!chosen.length;draw()}
function jump(n){t=clamp(n,0,D);liveHz=liveGain=null;deliver(true);if(touring)travel(true);else if(!changing)paint();draw()}
on('play',()=>playing?stop():play());on('start',()=>jump(0));on('skip',()=>jump(t+10));
/*KEYBOARD*/
const speeds=[.5,1,2,4,8,12,24];
let speed=1;
function cycleDuration(rate){
 const seconds=D/rate;
 const minutes=Math.floor(seconds/60),rest=seconds%60;
 return [minutes?minutes+' мин':'',rest?String(rest).replace('.',',')+' с':''].filter(Boolean).join(' ')
}
function selectSpeed(rate){
 speed=rate;
 for(const b of $('speed').children)b.setAttribute('aria-pressed',String(Number(b.value)===speed));
 $('cycleTime').textContent=cycleDuration(speed);
 $('time').title='Позиция в партитуре. Весь участок за '+cycleDuration(speed)
}
for(const rate of speeds){
 const button=document.createElement('button');
 button.type='button';button.value=String(rate);
 button.textContent=String(rate).replace('.',',')+'×';
 button.title='Весь участок за '+cycleDuration(rate);
 button.onclick=()=>{
  if(rate===speed)return;
  selectSpeed(rate);
  send?.({speed})
 };
 $('speed').append(button)
}
selectSpeed(1);
on('repeat',()=>{repeat=!repeat;ui();deliver()});
function seekPoint(e){
 let box=$('graph').getBoundingClientRect();
 t=clamp((e.clientX-box.left)/box.width,0,1)*D;seek.value=t;draw()
}
seek.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary||seek.disabled)return;
 e.preventDefault();seek.setPointerCapture(e.pointerId);seek.focus({preventScroll:true});scrubbing=true;seekPoint(e)
};
seek.onpointermove=e=>{if(scrubbing&&e.isPrimary)seekPoint(e)};
seek.onpointerup=seek.onpointercancel=seek.onlostpointercapture=e=>{
 if(!scrubbing||!e.isPrimary)return;
 if(e.type==='pointerup')seekPoint(e);
 scrubbing=false;jump(t)
};
seek.oninput=()=>{if(!scrubbing)jump(+seek.value)};

let lastPaint=0,targetId=null,waitMap=0,redraw=0,traverse=0,rev=0,committed=-1,lastSize='',pointers=new Map(),previous=null,tap=null;
let limit=8,scoreWorker=null,pending=null,running=null,generation=0;
const limitEl=$('polyphony');
try{const value=Number(localStorage.getItem('rs.poly'));if(value>=1&&value<=12&&Number.isInteger(value))limit=value}catch{}
limitEl.value=String(limit);
// At most one computation in flight and one most recent viewport queued.
// The audio graph never waits for a new map. It follows its current score.
function startScorer(){
 const source=[clamp,mix,inside,clip,frameRivers,choose,arr,gauss,tune,trajectory,arrange,assign,prepare];
 const code='const D=300,N=3000,steps='+JSON.stringify(steps)+';\n'+source.map(f=>'const '+f.name+'='+f.toString()+';').join('\n')+
 '\nlet rows;onmessage=e=>{if(e.data.rows){rows=e.data.rows;return}const result=prepare(e.data,rows);const list=[];for(const a of result.tracks)for(const b of Object.values(a))list.push(b.buffer);postMessage(result,list)};';
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
 try{
  scoreWorker=new Worker(url);
  scoreWorker.onmessage=e=>complete(e.data);
  scoreWorker.onerror=e=>{e.preventDefault();fallback()};
  scoreWorker.onmessageerror=()=>fallback();

 }catch{fallback()}finally{URL.revokeObjectURL(url)}
}
function fallback(){
 if(scoreWorker)scoreWorker.terminate();scoreWorker=null;
 pending=pending||running;running=null;if(pending)dispatch()
}
function dispatch(){
 if(running||!pending)return;
 if(pending.signature!==activeSet||pending.signature!==desired.signature){pending=null;return}
 const job=running=pending;pending=null;
 job.prior=chosen.map(({slot,q})=>({slot,q:{id:q.id,name:q.name}}));
 job.live=playing;job.time=t;job.frequencies=liveHz;listening.before(job);
 if(scoreWorker){try{scoreWorker.postMessage(job);return}catch{fallback();return}}
 setTimeout(()=>{if(running===job)complete(prepare(job,db.layers[0]))},0)
}
function complete(result){
 const job=running;running=null;
 if(job&&job.signature===activeSet&&job.signature===desired.signature&&job.generation===generation&&(job.rev===rev||changing)&&(!pending||changing)){
  committed=job.rev;chosen=result.selected;parts=result.tracks;hover=-1;
  if(job.rev===rev)pins=pins.filter(id=>chosen.some(r=>r.q.id===id));
  voices=audioData(parts,lad);listening.after();readMix();dirty=true;deliver();
  placeTitle();names();graph();
  if(!changing)paint();
  else if(!redraw)paint(true);
  draw();
  $('count').removeAttribute('aria-busy')
 }
 dispatch()
}
function modes(){
 for(const [id,mode] of [['mode',flow],['tune',!lad]])[...$(id).children].forEach((b,i)=>b.setAttribute('aria-pressed',i===0?mode:!mode))
}
function capture(){
 if(!desired||activeSet!==desired.signature){pending=null;return}
 if(running&&running.rev===rev&&running.generation===generation&&targetId===null)return;
 if(targetId!==null){pins=[targetId];targetId=null;generation++}
 pending={anchor:touring?trip.id:null,signature:activeSet,frame:v,flowing:flow,tuned:lad,ids:pins.slice(),limit,rev,generation};
 $('count').setAttribute('aria-busy','true');dispatch()
}
function changeSet(){generation++;modes();capture()}
function toggle(r){
 if(changing)return;
 const id=r.q.id;
 if(pins.includes(id))pins=pins.filter(k=>k!==id);
 else{
  pins=pins.filter(k=>!r.q.name||!chosen.some(o=>o.q.id===k&&o.q.name===r.q.name));
  if(pins.length>=limit)pins.shift();pins.push(id)
 }
 changeSet()
}
on('reset',()=>{pins=[];changeSet()});
limitEl.onchange=()=>{
 limit=Number(limitEl.value);pins=pins.slice(-limit);
 try{localStorage.setItem('rs.poly',String(limit))}catch{}
 changeSet()
};
function finish(){
 clearTimeout(waitMap);clearTimeout(traverse);traverse=0;cancelAnimationFrame(redraw);redraw=0;
 changing=false;view();
 if(rev===committed&&targetId===null){paint();draw()}
 else{
  if(!(running&&running.rev===rev&&running.generation===generation&&targetId===null))capture();
  if(committed>=0){paint(true);draw()}
 }
}
function move(final=false){
 listening.release();
 if(!changing){changing=true;hover=-1;$('notice').hidden=true}
 rev++;view();clearTimeout(waitMap);
 if(final)return finish();
 if(!redraw)redraw=requestAnimationFrame(function movingFrame(ms){
  if(!changing){redraw=0;return}
  if(ms-lastPaint<(width>100000?75:40)){redraw=requestAnimationFrame(movingFrame);return}
  lastPaint=ms;redraw=0;paint(true);draw()
 });
 // Follow a sustained pan too. Do not queue every pointer movement.
 if(playing&&!traverse)traverse=setTimeout(()=>{
  traverse=0;
  if(changing&&playing&&committed!==rev)capture(true)
 },width>100000?450:220);
 if(!pointers.size)waitMap=setTimeout(finish,130)
}
function relocate(x,y,w){
 leaveRoute();listening.release(false);
 cx=x;cy=y;width=w;move(true);closeSearch()
}
function zoom(f,x=W/2,y=H/2,final=true){
 if(touring){width=clamp(width*f,5000,76000);travel(true);return}
 let w=clamp(width*f,650,Math.max(region.overview[2],region.overview[3]*W/H));
 if(w===width)return;
 cx+=(x/W-.5)*(width-w);cy+=(y-H/2)/W*(width-w);width=w;move(final)
}
on('plus',()=>zoom(.66));on('minus',()=>zoom(1.5));
on('overview',()=>{listening.release(false);relocate(...bookmarkedView('#all'))});

map.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?16:1)*.0025,-.55,.55)),e.offsetX,e.offsetY,false)};
map.onkeydown=e=>{
 if(e.key==='+'||e.key==='=')zoom(.66);else if(e.key==='-')zoom(1.5);
 else if(e.key.startsWith('Arrow')){
  e.preventDefault();leaveRoute();cx+=width*.15*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));
  cy+=H*unit*.15*((e.key==='ArrowDown')-(e.key==='ArrowUp'));move()
 }
};
function gesture(){
 let [a,b]=[...pointers.values()];if(!a)return null;
 return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}:{...a,d:0}
}
function point(e){let box=map.getBoundingClientRect();return {x:e.clientX-box.left,y:e.clientY-box.top}}
map.onpointerdown=e=>{
 if(e.button!==0)return;closeSearch();map.setPointerCapture(e.pointerId);
 pointers.set(e.pointerId,point(e));previous=gesture();tap=pointers.size===1?previous:null
};
map.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return;
 pointers.set(e.pointerId,point(e));let g=gesture();
 if(tap&&Math.hypot(tap.x-g.x,tap.y-g.y)<4)return;
 tap=null;leaveRoute();
 let w=clamp(g.d&&previous.d?width*previous.d/g.d:width,650,Math.max(region.overview[2],region.overview[3]*W/H));
 cx+=(previous.x-W/2)*unit-(g.x-W/2)*w/W;cy+=(previous.y-H/2)*unit-(g.y-H/2)*w/W;
 width=w;previous=g;move()
};
map.onpointerup=map.onpointercancel=map.onlostpointercapture=e=>{
 if(!pointers.delete(e.pointerId))return;
 previous=gesture();
 if(!pointers.size){
  if(changing)finish();else if(tap&&e.type==='pointerup')pick(tap);
  tap=null
 }
};
function pick(at){
 if(!desired||activeSet!==desired.signature)return;
 let best=14,which=null;
 const x0=v.l+unit*at.x,y0=v.t+unit*at.y,d0=unit*14;
 for(const q of db.layers[0])if(q.a<=x0+d0&&q.c>=x0-d0&&q.b<=y0+d0&&q.d>=y0-d0)for(const r of clip(q,v)){
  for(let j=1;j<r.p.length;j++){
   const p=r.p[j-1],b=r.p[j],x=px(p[0]),y=py(p[1]),dx=px(b[0])-x,dy=py(b[1])-y;
   const k=clamp(((at.x-x)*dx+(at.y-y)*dy)/(dx*dx+dy*dy||1),0,1);
   let d=Math.hypot(x+k*dx-at.x,y+k*dy-at.y);
   if(d<best){best=d;which=r}
  }
 }
 if(which)toggle(which)
}
for(let id of ['mode','tune'])[...$(id).children].forEach((b,i)=>b.onclick=()=>{
 if(changing)finish();
 if(id==='mode')flow=!i;else lad=!!i;changeSet()
});
let q=$('query'),res=$('results');
function clean(s){return s.toLowerCase().replace(/ё/g,'е').replace(/\u0301/g,'').trim()}
function closeSearch(){res.hidden=true;q.blur()}
function search(){
 let text=clean(q.value);
 res.replaceChildren();res.hidden=false;
 if(!searchReady){
  const p=document.createElement('p');p.textContent=searching?'Загрузка поиска…':'Загрузить поиск заново';
  if(!searching){const b=document.createElement('button');b.textContent=p.textContent;b.onmousedown=e=>e.preventDefault();b.onclick=loadIndex;res.append(b)}
  else res.append(p);
  return
 }
 let items=[];
 function found(s,type,x,y,w,priority,id=null,normalized=''){
  let a=normalized||clean(s),k=a.indexOf(text);
  if(k<0)return;
  if(s==='Москва'&&type==='город'){[x,y,w]=region.home;if(W<600)w=16100}
  items.push({s,type,x,y,w,id,rank:(a===text?0:k===0?5:15)+priority})
 }
 if(!text){
  for(const [key,city,river] of region.examples){
   const view=key?region.views[key]:region.home;
   if(view)found(city,river,...view,0)
  }
 }else{
  for(let i=0;i<db.places.length;i++){
   if(!db.placeKeys[i].includes(text))continue;
   const [s,k,pop,x,y]=db.places[i];found(s,['город','город','район','метро','село','деревня','квартал'][k],x,y,k<2?17400:k===3?4400:7300,k*.45,null,db.placeKeys[i])
  }
  for(const [id,name,type,x,y,len,key] of db.rivers){
   if(!key.includes(text))continue;
   found(name,kind[type].toLowerCase(),x,y,clamp(len*.8,4300,47500),.3,id,key)
  }
 }
 items.sort((a,b)=>a.rank-b.rank);
 for(let i of items.slice(0,10)){
  let b=document.createElement('button'),s=document.createElement('small');s.textContent=i.type;
  b.append(document.createTextNode(i.s),s);b.onclick=()=>{q.value='';targetId=i.id;relocate(i.x,i.y,i.w)};res.append(b)
 }
 if(!items.length){let p=document.createElement('p');p.textContent='Совпадений нет';res.append(p)}
}
q.onfocus=q.oninput=search;
$('find').onkeydown=e=>{
 if(e.key==='Escape')closeSearch();
 if(e.key==='Enter'&&e.target===q)res.querySelector('button')?.click();
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();let a=[q,...res.querySelectorAll('button')];a[clamp(a.indexOf(e.target)+(e.key==='ArrowUp'?-1:1),0,a.length-1)].focus()
 }
};
document.addEventListener('pointerdown',e=>{if(!$('find').contains(e.target)&&!res.hidden)closeSearch()});
function bindGuide(){
 const dialog=$('about'),tabs=[...dialog.querySelectorAll('[role=tab]')];
 const panel=tab=>$(tab.getAttribute('aria-controls'));
 function select(tab){
  for(const item of tabs){
   const active=item===tab;
   item.setAttribute('aria-selected',String(active));
   item.tabIndex=active?0:-1;
   panel(item).hidden=!active
  }
 }
 function open(tab){
  select(tab);
  dialog.showModal();
  panel(tab).scrollTop=0;
  tab.focus({preventScroll:true})
 }
 for(const [i,tab] of tabs.entries()){
  tab.onclick=()=>select(tab);
  tab.onkeydown=e=>{
   const next={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
   if(!Number.isInteger(next)||e.ctrlKey||e.altKey||e.metaKey)return;
   e.preventDefault();
   select(tabs[next]);tabs[next].focus()
  }
 }
 on('help',()=>open($('listenTab')));
 on('projectLink',()=>open($('projectTab')));
 on('authorLink',()=>open($('authorTab')));
 on('close',()=>dialog.close());
 dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const box=dialog.getBoundingClientRect();
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close()
 })
}
bindGuide();
on('download',downloadData);
function resize(){
 let [w,h]=listening.measure(),g=$('graph').clientWidth,b=$('graph').clientHeight;
 if(!w||!h)return;
 let first=!W,changed=w!==W||h!==H;
 G=g;B=b;W=w;H=h;
 if(first&&W<600&&!listening.frame)width=16100;
 if(first&&location.hash==='#all')[cx,cy,width]=bookmarkedView('#all');
 caption();
 if(changed&&!first&&listening.frame){
  // A fitted canvas changed size, but the sampled rectangle and slots did not.
  view();paint();graph();draw()
 }else if(changed){rev++;finish()}
 else{graph();draw()}
}
/*VOYAGE*/
/*SHARE*/
try{
 if(!window.DecompressionStream){$('notice').textContent='Для карты нужен браузер с поддержкой gzip. Обнови браузер.';throw Error('No gzip decoder')}
 startScorer();if(!listening.init())itinerary();resize();loadIndex();
 const observer=new ResizeObserver(resize);observer.observe($('mapSize'));observer.observe($('graph'));
 document.fonts.ready.then(()=>{if(!changing)paint()})
}catch(e){$('notice').hidden=false;if(window.DecompressionStream)$('notice').textContent='Карта не открылась. Обнови страницу.';throw e}

;(()=>{
 const {labels,blocks,defaults,fields}=skin,box=$('editorBox'),area=$('edScroll'),storeKey='patch34.hydro.appearance.v3';
 let draft={...defaults},saved='',baseline=false,history=[],future=[],panel=0,queued=0,saving=0,last='',previousKey='',before='',timer=0;
 const tabs=[],pages=[],bindings=[],pct=k=>inkSet[k]/100, app='Гидрография';
 const serialize=()=>JSON.stringify({format:'hydrography-style',version:1,settings:draft},null,2);
 const validColor=s=>typeof s==='string'&&/^#[a-f0-9]{6}$/i.test(s);
 function decode(text){
  if(text.length>64000)throw Error();
  const info=JSON.parse(text.trim().replace(/^\uFEFF/,''));
  if(!info||!['hydrography-style','raw-six-atlas-style'].includes(info.format)||info.version!==1||!info.settings||typeof info.settings!=='object')throw Error();
  const out={};
  for(const [k,f] of Object.entries(fields)){
   let x=info.settings[k];if(x===undefined&&(k==='relief'||/^c(7|8|9|10|11|12)$/.test(k)))x=defaults[k];
   if(f.color){if(!validColor(x))throw Error();x=x.toLowerCase()}
   else if(!Number.isFinite(x)||x<(f.min||0)||x>f.max||Math.abs(x/f.step-Math.round(x/f.step))>.0001)throw Error();
   out[k]=x
  }
  return out
 }
 const equal=(a,b)=>Object.keys(defaults).every(k=>a[k]===b[k]);
 function info(s,error=false){$('edInfo').textContent=s;$('edInfo').classList.toggle('error',error)}
 function save(){
  clearTimeout(saving);
  try{localStorage.setItem(storeKey,serialize());saved=serialize();if(!baseline)info('Черновик сохранён в браузере. Для отправки скачай JSON.')}
  catch(e){info('Автосохранение недоступно. Скачай JSON или скопируй код.',true)}
 }
 function apply(){
  queued=0;Object.assign(inkSet,baseline?defaults:draft);
  const style=document.documentElement.style;
  for(const k of ['paper','ink','sub','edge','rule','light','sheet','rust','marker','active','activeText','idle','hover','cursor'])style.setProperty('--'+k,inkSet[k]);
  style.setProperty('--scoreBg',tint(inkSet.scoreBg,pct('scoreBgOpacity')));
  document.querySelector('meta[name=theme-color]').content=inkSet.paper;
  for(let i=0;i<12;i++)colors[i]=inkSet['c'+(i+1)];
  $('voices').querySelectorAll('.river').forEach((button,i)=>{button.style.setProperty('--c',colors[chosen[i].slot])});
  if(W&&db){paint(changing);graph();draw()}
 }
 function show(){
  if(!queued)queued=requestAnimationFrame(apply)
 }
 function syncButtons(){
  $('edUndo').disabled=!history.length||baseline;$('edRedo').disabled=!future.length||baseline;
  $('edCompare').setAttribute('aria-pressed',baseline);$('edCompare').textContent=baseline?'Мой вариант':'Оригинал';
  $('edReset').disabled=baseline||equal(draft,defaults);
  box.classList.toggle('comparing',baseline);
  for(const btn of [$('edText'),$('edExport'),$('edImport')])btn.disabled=baseline
 }
 function sync(){
  const active=baseline?defaults:draft;
  for(const [el,k,row] of bindings){
   if(document.activeElement!==el||String(active[k])!==el.value.toLowerCase())el.value=active[k];
   el.removeAttribute('aria-invalid');el.disabled=baseline;
   row.classList.toggle('changed',!baseline&&row.keys.some(a=>draft[a]!==defaults[a]))
  }
  syncButtons()
 }
 function finishChange(){previousKey=''}
 function changed(){
  clearTimeout(saving);saving=setTimeout(save,350);show();sync()
 }
 function remember(){
  history.push({...draft});if(history.length>80)history.shift();future=[]
 }
 function update(k,v){
  if(baseline||draft[k]===v)return;
  if(previousKey!==k)remember();previousKey=k;draft[k]=v;changed()
 }
 function replace(next){
  finishChange();if(equal(draft,next))return;
  remember();draft={...next};changed()
 }
 function travel(from,to){
  if(baseline||!from.length)return;
  finishChange();to.push({...draft});draft=from.pop();changed()
 }
 function element(tag,parent,cls,text){
  const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;
  parent.append(el);return el
 }
 function input(parent,cls,type,key,row,desc){
  const el=element('input',parent,cls);el.type=type;el.setAttribute('aria-label',desc);el.autocomplete='off';
  bindings.push([el,key,row]);el.value=draft[key];
  el.onpointerdown=finishChange;el.onchange=finishChange;el.onblur=()=>{finishChange();el.value=draft[key];el.removeAttribute('aria-invalid')};
  el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();el.blur()}};
  return el
 }
 function slider(row,key){
  const f=fields[key],wrap=element('div',row,'eScale');
  const range=input(wrap,'','range',key,row,f.name),readout=element('div',wrap,'eValue');
  const num=input(readout,'','number',key,row,f.name+' · значение');
  for(const el of [range,num]){
   el.min=f.min||0;el.max=f.max;el.step=f.step;el.value=draft[key];
   el.oninput=()=>{
    if(el.value===''||!el.validity.valid)return;
    update(key,+el.value)
   }
  }
  range.id='ed-'+panel+'-'+key;
  range.ondblclick=()=>{finishChange();update(key,defaults[key]);finishChange()};
  num.onfocus=()=>num.select();
  element('span',readout,'',f.unit);
  return range
 }
 function switchTab(i){
  panel=i;finishChange();tabs.forEach((b,j)=>{b.setAttribute('aria-pressed',j===i);pages[j].hidden=i!==j});
  area.scrollTop=0
 }
 blocks.forEach((list,i)=>{
  panel=i;
  const btn=element('button',$('edTabs'),'',labels[i]);tabs.push(btn);btn.onclick=()=>switchTab(i);
  const page=element('div',area,'edPage');pages.push(page);
  let start=true;
  for(const f of list){
   if(f.title){
    const sec=element('div',page,'edSection',f.title);
    if(start&&i<2)element('small',sec,'','Непрозрачность');
    start=false;continue
   }
   const row=element('div',page,'edRow'+(f.color?'':' numeric')),k=f.k;
   row.keys=f.opacity?[k,f.opacity]:[k];
   let picker;
   if(f.color){
    picker=input(row,'edPick','color',k,row,'Цвет · '+f.name);picker.id='color-'+i+'-'+k;
    picker.oninput=()=>update(k,picker.value);
    picker.onchange=()=>{update(k,picker.value);finishChange()}
   }
   const label=element('label',row,'',f.name);
   if(f.color){
    label.htmlFor=picker.id;
    const hex=input(row,'edHex','text',k,row,'HEX · '+f.name);
    hex.spellcheck=false;hex.maxLength=7;hex.onfocus=()=>hex.select();
    hex.oninput=()=>{
     const str='#'+hex.value.trim().replace(/^#/,'').toLowerCase();
     hex.setAttribute('aria-invalid',!validColor(str));
     if(validColor(str))update(k,str)
    };
    if(f.opacity)slider(row,f.opacity)
   }else label.htmlFor=slider(row,k).id;
  }
  const hints=['Сеть рек остаётся под звучащими линиями. Чтобы оставить только свечение, убери непрозрачность линии и сети рек.','При нулевой непрозрачности бумаги виден фон страницы. На крупных масштабах появляются новые детали.','Цвет каждого голоса связан с его точкой, кривой и строкой в списке.','Перенеси панель на другой край стрелками вверху, чтобы видеть плеер.'];
  element('p',page,'edNote',hints[i]);
  const section=element('div',page,'edSection');const back=element('button',section,'','Сбросить вкладку «'+labels[i]+'»');
  back.onclick=()=>{if(baseline)return;const next={...draft};list.forEach(f=>{if(f.k)next[f.k]=defaults[f.k];if(f.opacity)next[f.opacity]=defaults[f.opacity]});replace(next)}
 });
 on('edUndo',()=>travel(history,future));on('edRedo',()=>travel(future,history));
 on('edReset',()=>replace(defaults));
 function compare(state){
  baseline=state;finishChange();sync();show();
  info(state?'Показан оригинал. Нажми «Мой вариант», чтобы вернуться.':'Показаны твои настройки.')
 }
 on('edCompare',()=>compare(!baseline));
 on('edPlay',()=>$('play').click());
 function openEditor(open){
  if(baseline)compare(false);
  box.hidden=!open;document.body.classList.toggle('edOpen',open);$('paletteBtn').setAttribute('aria-expanded',open);
  if(!open)$('paletteBtn').focus({preventScroll:true})
 }
 on('paletteBtn',()=>openEditor(box.hidden));on('edClose',()=>openEditor(false));
 function dock(){box.style.left=box.style.top=box.style.right=''}
 on('edMove',()=>{dock();box.classList.toggle('leftDock')});
 window.addEventListener('resize',dock);
 const handle=$('edHandle');let grab=null;
 handle.onpointerdown=e=>{
  if(e.button!==0||innerWidth<=895||innerHeight<=525)return;
  const r=box.getBoundingClientRect();grab=[e.clientX-r.left,e.clientY-r.top];handle.setPointerCapture(e.pointerId);
 };
 handle.onpointermove=e=>{
  if(!grab)return;box.style.right='auto';box.style.left=clamp(e.clientX-grab[0],0,innerWidth-box.offsetWidth)+'px';box.style.top=clamp(e.clientY-grab[1],0,innerHeight-box.offsetHeight)+'px'
 };
 handle.onlostpointercapture=handle.onpointerup=handle.onpointercancel=()=>{grab=null};
 document.addEventListener('keydown',e=>{
  if(box.hidden||document.querySelector('dialog[open]')||e.target.matches('textarea,input:not([type=range])'))return;
  if(e.key==='Escape'){if(baseline)compare(false);else openEditor(false)}
  if((e.metaKey||e.ctrlKey)&&e.code==='KeyZ'){e.preventDefault();(e.shiftKey?$('edRedo'):$('edUndo')).click()}
 });
 on('edExport',()=>{
  const a=document.createElement('a'),stamp=new Date().toISOString().slice(0,19).replace(/[T:]/g,'-');
  const url=URL.createObjectURL(new Blob([serialize()+'\n'],{type:'application/json'}));
  a.href=url;a.download='Hydrography_Style_'+stamp+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  info('Если загрузка не началась, нажми «Код» и скопируй настройки.')
 });
 on('edImport',()=>$('edFile').click());
 $('edFile').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;e.target.value='';
  try{if(file.size>64000)throw Error();const next=decode(await file.text());if(baseline)compare(false);replace(next);info('Оформление загружено. Изменение можно отменить.')}
  catch{info('Не удалось прочитать оформление. Выбери JSON из этого редактора.',true)}
 };
 const dialog=$('edDialog'),code=$('edCode'),message=$('edMessage');
 on('edText',()=>{code.value=serialize();message.textContent='';dialog.showModal();$('edCopy').focus()});
 on('edCancel',()=>dialog.close());
 on('edCopy',async()=>{
  code.focus();code.select();code.setSelectionRange(0,code.value.length);
  let ok=false;
  try{await navigator.clipboard.writeText(code.value);ok=true}catch{try{ok=document.execCommand('copy')}catch{}}
  message.className='';message.textContent=ok?'Код скопирован.':'Текст выделен. Выбери «Скопировать» на устройстве.'
 });
 on('edPaste',()=>{
  try{const next=decode(code.value);replace(next);dialog.close();info('Оформление применено.')}
  catch{message.textContent='Не удалось прочитать настройки. Вставь весь JSON.';message.className='error'}
 });
 try{const raw=localStorage.getItem(storeKey);if(raw){draft=decode(raw);saved=raw;info('Восстановлен черновик из этого браузера.')}}catch{}
 window.addEventListener('pagehide',()=>{if(serialize()!==saved)save()});
 listening.bindTheme(style=>{
  // Incoming links are session previews. Do not replace the listener's saved palette.
  if(saving){clearTimeout(saving);saving=0;if(serialize()!==saved)save()}
  draft={...style};baseline=false;history=[];future=[];finishChange();
  saved=serialize();sync();apply();info('Оформление из ссылки. Твои настройки в браузере сохранены.')
 });
 switchTab(0);sync();apply();openEditor(false)
})();
