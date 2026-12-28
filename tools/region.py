"""Extract regional layers from OSM France PBFs. Coordinate units match the base atlas."""
from pathlib import Path
import json,sys,gzip,os
import osmium as osm
from shapely import LineString
places={'city':0,'town':1,'suburb':2,'village':4,'hamlet':5,'neighbourhood':6}
rivers={'stream':1,'canal':2,'river':3}
tags=[('waterway',s) for s in rivers]+[('place',s) for s in places]+[('natural','water'),('waterway','riverbank'),('landuse','reservoir'),('natural','wood'),('landuse','forest'),('highway','motorway'),('highway','trunk'),('highway','primary'),('highway','secondary'),('railway','rail'),('admin_level','4'),('station','subway')]
def point(p):return (round(((p.lon+360 if p.lon<0 else p.lon)-37.62)*62600),round((55.75-p.lat)*111320))
def parse(src,dest):
 count=[0]*9
 with gzip.open(str(dest)+'.tmp','wt',encoding='utf8',compresslevel=1) as out:
  def emit(row):
   count[row[0]]+=1;out.write(json.dumps(row,ensure_ascii=False,separators=(',',':'))+'\n')
  fp=osm.FileProcessor(str(src),osm.osm.NODE|osm.osm.WAY).with_locations('sparse_mem_array').with_filter(osm.filter.TagFilter(*tags))
  for w in fp:
   t=w.tags
   if w.is_node():
    k=places.get(t.get('place'),3 if t.get('station')=='subway' else None)
    if k is None:continue
    name=t.get('name:ru') or t.get('name')
    if not name:continue
    try:pop=int(t.get('population','0').replace(' ',''))
    except:pop=0
    emit([-1,w.id,name,k,pop,*point(w.location)])
    continue
   if len(w.nodes)<2:continue
   a=t.get('waterway');h=t.get('highway');nat=t.get('natural');land=t.get('landuse')
   if a in rivers and t.get('area')!='yes' and not w.is_closed():i=0
   elif w.is_closed() and (nat=='water' or a=='riverbank' or land=='reservoir'):i=1
   elif w.is_closed() and (nat=='wood' or land=='forest'):i=2
   elif h in ('motorway','trunk'):i=3
   elif h=='primary':i=4
   elif h=='secondary':i=5
   elif t.get('railway')=='rail' and not t.get('service'):i=6
   elif t.get('boundary')=='administrative' and t.get('admin_level')=='4':i=7
   else:continue
   if i==2 and len(w.nodes)<10:continue
   p=[point(n.location) for n in w.nodes if n.location.valid()]
   if len(p)<2:continue
   if i==0:
    name=t.get('name:ru') or t.get('name') or ''
    emit([0,w.id,name,rivers[a],w.nodes[0].ref,w.nodes[-1].ref,p]);continue
   if i in (1,2) and abs(sum(a*d-b*c for (a,b),(c,d) in zip(p,p[1:])))*.5<(12000 if i==1 else 450000):continue
   line=LineString(p)
   if line.length<[0,0,0,100,240,440,400,60][i]:continue
   xy=line.simplify([0,22,95,20,30,50,45,80][i],preserve_topology=False).coords
   if len(xy)>=(4 if i in (1,2) else 2):emit([i,w.id,[(round(x),round(y)) for x,y in xy]])
 os.replace(str(dest)+'.tmp',dest)
 print(src,count,flush=True)
if __name__=='__main__':parse(*sys.argv[1:3])
