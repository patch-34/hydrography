// Regular distance samples along the Oka. Use a short symmetric average so
// the camera follows the bends without snapping to each line segment.
function journey(spec,tail=0){
 const path=[];let x=0,y=0;
 for(let i=0;i<spec.points.length;i+=2){
  x+=spec.points[i];y+=spec.points[i+1];path.push([x,y])
 }
 function point(f,w){
  const a=distanceAt(f)*(path.length-1);
  const radius=Math.min(6,Math.max(1,Math.round(w/7500)));
  let x=0,y=0,total=0;
  for(let k=-radius;k<=radius;k++){
   const u=a+k*Math.min(1,a/radius,(path.length-1-a)/radius),j=Math.min(path.length-2,Math.floor(u));
   const weight=radius+1-Math.abs(k);
   x+=mix(path[j][0],path[j+1][0],u-j)*weight;
   y+=mix(path[j][1],path[j+1][1],u-j)*weight;total+=weight
  }
  return [x/total,y/total]
 }
 // Only the final chapter has a stationary coda at the confluence.
 const arrival=(D-tail)/D;
 function distanceAt(f){return clamp(f/arrival,0,1)}
 return {point,distanceAt,arrival,stops:spec.stops,km:spec.km,id:spec.id}
}
// Keep the itinerary for a later release. Legacy bookmarks open a static view.
const chapters=[];
const voyageEnabled=false;
if(voyageEnabled)chapters.push(journey(region.tour),journey(region.downstream,10));
function bookmarkedView(hash){
 if(region.views?.[hash])return region.views[hash];
 if(hash==='#all'){
  const [x,y,w,h]=region.overview;
  return [x,y,W?Math.max(w,h*W/H):w]
 }
 const section=hash==='#oka'?region.tour:hash==='#volga'?region.downstream:null;
 if(!section)return region.home;
 const [x,y]=section.points; // First coordinate pair is absolute.
 return [x,y,28500]
}
let chapter=location.hash==='#volga'?1:0,trip=chapters[chapter];
const switchLeg=$('switchLeg');
const tripBar=$('tripBar'),sail=$('sail'),rail=$('rail'),heading=$('areaTitle');
let touring=voyageEnabled&&(location.hash==='#oka'||location.hash==='#volga'),savedRepeat=repeat,leg=-1,scoreTime=-10,cameraTime=-10;
function setHash(){
 const hash=touring?(chapter?'#volga':'#oka'):'';
 if(location.hash!==hash)try{history.replaceState(null,'',location.pathname+location.search+hash)}catch{}
}
function caption(){
 $('region').textContent=touring?(chapter?'II · ':'I · ')+Math.round(trip.km*trip.distanceAt(t/D))+' / '+Math.round(trip.km)+tr(' КМ'):tr('Свободная карта');
}
function placeTitle(){
 if(touring||(!searchReady&&!db.places.length))return;
 let best=null,d=Infinity;
 for(const p of db.places){
  if(p[1]>1)break;
  const dist=Math.hypot(p[3]-cx,p[4]-cy);
  if(dist<d){d=dist;best=p}
 }
 heading.textContent=width>=region.overview[2]*.99?tr('Реки России'):width>180000?tr('Реки и ручьи'):best&&d<=Math.max(12000,width*.65)&&best[0].length<=18?placeName(best[0]):tr('Реки и ручьи')
}
function tourUI(){
 sail.setAttribute('aria-pressed',touring);
 sail.querySelector('span').textContent=touring?tr('Выйти из маршрута'):tr('По Оке');
 tripBar.hidden=!touring;$('map').classList.toggle('travelling',touring);
 heading.textContent=touring?(chapter?tr('Рязань — Волга'):tr('Калуга — Рязань')):tr('Реки и ручьи');
 switchLeg.hidden=!touring;
 switchLeg.textContent=chapter?tr('← К Калуге'):tr('К Волге →');
 switchLeg.title=chapter?tr('К началу маршрута в Калуге'):tr('Из Рязани до Нижнего Новгорода');
 caption();placeTitle();ui()
}
function progress(){
 const f=trip.distanceAt(t/D);
 rail.style.setProperty('--pos',(100*f)+'%');
 let i=0;while(i+1<trip.stops.length&&f>=trip.stops[i+1][1]-1e-6)i++;
 if(leg!==i){
  leg=i;[...rail.children].forEach((b,j)=>b.setAttribute('aria-current',j===i?'step':'false'))
 }
 caption()
}
function travel(force=false){
 if(!touring||!W)return;
 if(!force&&(Math.abs(t-cameraTime)<.045||t>=D*trip.arrival&&cameraTime>=D*trip.arrival))return;
 cameraTime=t;progress();
 [cx,cy]=trip.point(t/D,width);
 if(t>=D*trip.arrival)force=true;
 if(force||Math.abs(t-scoreTime)>=.8){
  scoreTime=t;rev++;view();capture()
 }else view();
 paint();draw()
}
function leaveRoute(){
 if(!touring)return;
 touring=false;repeat=savedRepeat;generation++;setHash();tourUI();deliver();
 resize()
}
function makeRail(){
 rail.replaceChildren();leg=-1;
 for(const [name,f] of trip.stops){
  const b=document.createElement('button');b.type='button';
  b.textContent=name==='Спасск-Рязанский'?'Спасск':name==='Нижний Новгород'?'Нижний':name;
  const at=f*D*trip.arrival;
  b.title=name+' · '+fmt(at);b.setAttribute('aria-label',name);
  b.onclick=()=>{if(!chapter&&f===1)selectLeg(1);else jump(at)};
  b.style.setProperty('--stop',100*f+'%');rail.append(b)
 }
}
function selectLeg(index,continuous=false){
 if(!voyageEnabled)return;
 if(changing)finish();
 const joining=!touring;
 if(joining){touring=true;savedRepeat=repeat;repeat=false;width=28500}
 chapter=index;trip=chapters[chapter];generation++;pins=[];targetId=null;
 if(!continuous&&!(joining&&playing)){t=0;liveHz=liveGain=null}
 [cx,cy]=trip.point(t/D,width);
 makeRail();setHash();tourUI();progress();
 // Natural rollover keeps the worklet clock and oscillator phases intact.
 deliver(!continuous&&!joining);
 if(joining)resize();
 travel(true)
}
if(voyageEnabled){
 sail.hidden=false;
 switchLeg.onclick=()=>selectLeg(1-chapter);
sail.onclick=()=>touring?leaveRoute():selectLeg(0);
window.addEventListener('hashchange',()=>{
 if(location.hash==='#oka'||location.hash==='#volga')selectLeg(location.hash==='#volga'?1:0);
 else leaveRoute()
});
}else{
 window.addEventListener('hashchange',()=>{
  if(region.views?.[location.hash]||['','#oka','#volga','#all'].includes(location.hash))relocate(...bookmarkedView(location.hash))
 })
}
function itinerary(){
 if(!voyageEnabled){
  [cx,cy,width]=bookmarkedView(location.hash);
  caption();ui();return
 }
 if(touring){
  repeat=false;width=28500;[cx,cy]=trip.point(0,width);makeRail();progress()
 }
 tourUI()
}
