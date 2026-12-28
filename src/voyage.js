// Regular distance samples along the Oka. Use a short symmetric average so
// the camera follows the bends without snapping to each line segment.
function journey(spec){
 const path=[];let x=0,y=0;
 for(let i=0;i<spec.points.length;i+=2){
  x+=spec.points[i];y+=spec.points[i+1];path.push([x,y])
 }
 function point(f,w){
  const a=distanceAt(f)*(path.length-1);
  const radius=Math.min(6,Math.max(1,Math.round(w/7500)));
  let x=0,y=0,total=0;
  for(let k=-radius;k<=radius;k++){
   const u=clamp(a+k,0,path.length-1),j=Math.min(path.length-2,Math.floor(u));
   const weight=radius+1-Math.abs(k);
   x+=mix(path[j][0],path[j+1][0],u-j)*weight;
   y+=mix(path[j][1],path[j+1][1],u-j)*weight;total+=weight
  }
  return [x/total,y/total]
 }
 // Leave ten seconds on the final view for the tail and for direct seeks to Ryazan.
 const arrival=(D-10)/D;
 function distanceAt(f){return clamp(f/arrival,0,1)}
 return {point,distanceAt,arrival,stops:spec.stops,km:spec.km,id:spec.id}
}
const trip=journey(region.tour);
const tripBar=$('tripBar'),sail=$('sail'),rail=$('rail'),heading=$('areaTitle');
let touring=location.hash==='#oka',savedRepeat=repeat,leg=-1,scoreTime=-10,cameraTime=-10;
function setHash(){
 const hash=touring?'#oka':'';
 if(location.hash!==hash)try{history.replaceState(null,'',location.pathname+location.search+hash)}catch{}
}
function caption(){
 $('region').textContent=touring?'ПО ОКЕ · '+Math.round(trip.km*trip.distanceAt(t/D))+' / '+Math.round(trip.km)+' КМ':'Свободная карта';
}
function placeTitle(){
 if(touring||!searchReady)return;
 let best=null,d=Infinity;
 for(const p of db.places){
  if(p[1]>1)break;
  const dist=Math.hypot(p[3]-cx,p[4]-cy);
  if(dist<d){d=dist;best=p}
 }
 heading.textContent=width>180000?'Все регионы':best&&d<=Math.max(12000,width*.65)&&best[0].length<=18?best[0]:'Реки и ручьи'
}
function tourUI(){
 sail.setAttribute('aria-pressed',touring);
 sail.querySelector('span').textContent=touring?'Выйти из маршрута':'По Оке';
 tripBar.hidden=!touring;$('map').classList.toggle('travelling',touring);
 heading.textContent=touring?'Калуга — Рязань':'Реки и ручьи';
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
function startRoute(){
 if(touring)return;
 if(changing)finish();
 touring=true;savedRepeat=repeat;repeat=false;generation++;pins=[];targetId=null;
 if(!playing){t=0;liveHz=liveGain=null}
 width=28500;[cx,cy]=trip.point(t/D,width);
 setHash();tourUI();deliver();resize();travel(true)
}
sail.onclick=()=>touring?leaveRoute():startRoute();
window.addEventListener('hashchange',()=>location.hash==='#oka'?startRoute():leaveRoute());
for(const [name,f] of trip.stops){
 const b=document.createElement('button');b.type='button';b.textContent=name;
 b.title=name+' · '+fmt(f*D*trip.arrival);b.onclick=()=>jump(f*D*trip.arrival);
 b.style.setProperty("--stop",100*f+"%");rail.append(b)
}
function itinerary(){
 if(touring){
  repeat=false;width=28500;[cx,cy]=trip.point(0,width);progress()
 }
 tourUI()
}
