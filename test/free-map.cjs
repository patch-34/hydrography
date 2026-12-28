const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const page=read((fs.existsSync(path.join(root,'public'))?'public/':'dist/')+'map.html');
const region=JSON.parse(page.split('<script id="atlasInfo" type="application/json">')[1].split('</script>')[0]);
for(const id of ['sail','tripBar','switchLeg'])assert(page.match(new RegExp('id="'+id+'"[^>]* hidden')),'Visible route control '+id);
const src=read('src/voyage.js');
for(const [hash,expected] of [['',region.home],['#oka',[...region.tour.points.slice(0,2),28500]],['#volga',[...region.downstream.points.slice(0,2),28500]]]){
 let onHash,view;
 const location={hash},window={addEventListener:(type,fn)=>{if(type==='hashchange')onHash=fn}};
 const run=Function('region','window','location','relocate',
  "const $=()=>({}),ui=()=>{},repeat=true;let cx,cy,width,t=0,W=880;"+src+
  ";itinerary();selectLeg(1);for(t=0;t<=600;t+=.5)travel();return {touring,cx,cy,width}");
 const state=run(region,window,location,(...args)=>{view=args});
 assert.equal(state.touring,false);assert.deepEqual([state.cx,state.cy,state.width],expected);
 onHash();assert.deepEqual(view,expected)
}
console.log('Stationary camera on free map and both legacy links');
