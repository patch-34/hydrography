"""Read OSM France regional .osm.pbf snapshots, retaining source way and node IDs."""
import sys,json,osmium as osm
places={'city':0,'town':1,'suburb':2,'village':4,'hamlet':5,'neighbourhood':6}
waterways={'stream':1,'canal':2,'river':3}
def name(t):return t.get('name:ru') or t.get('name') or ''
def point(p):return (round((p.lon-37.62)*62600),round((55.75-p.lat)*111320))
def parse(f):
 out=open(f+'.ndjson','w')
 def emit(row):print(json.dumps(row,ensure_ascii=False,separators=(',',':')),file=out)
 fp=osm.FileProcessor(f+'.osm.pbf',osm.osm.NODE|osm.osm.WAY).with_locations('sparse_mem_array')
 fp=fp.with_filter(osm.filter.KeyFilter('place','waterway','railway','highway','natural','landuse','boundary'))
 for w in fp:
  t=w.tags
  if w.is_node():
   k=places.get(t.get('place'))
   if k is not None and name(t):
    try:pop=int(t.get('population','0').replace(' ',''))
    except:pop=0
    emit([-1,w.id,name(t),k,pop,*point(w.location)])
   continue
  if not w.is_way() or len(w.nodes)<2:continue
  a=t.get('waterway');h=t.get('highway');nat=t.get('natural');land=t.get('landuse')
  if a in waterways and t.get('area')!='yes' and not w.is_closed():i=0
  elif w.is_closed() and (nat=='water' or a=='riverbank' or land in ('reservoir','basin')):i=1
  elif w.is_closed() and (nat=='wood' or land=='forest'):i=2
  elif h in ('motorway','trunk'):i=3
  elif h=='primary':i=4
  elif h=='secondary':i=5
  elif t.get('railway')=='rail' and not t.get('service'):i=6
  elif t.get('boundary')=='administrative' and t.get('admin_level')=='4':i=7
  else:continue
  p=[point(n.location) for n in w.nodes if n.location.valid()]
  if len(p)>1:emit([i,w.id,name(t) if i==0 else '',waterways.get(a,0) if i==0 else 0,w.nodes[0].ref,w.nodes[-1].ref,p])
 out.close()
if __name__=='__main__':
 for f in sys.argv[1:]:
  parse(f);print(f,flush=True)
