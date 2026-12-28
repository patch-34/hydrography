"""Build world-addressed tiles from a regional Hydrography export. Standard library only."""
from pathlib import Path
from collections import defaultdict
import json, math, gzip, sys
def encode(obj):
 return json.dumps(obj,separators=(',',':'),ensure_ascii=False).encode()
def save(p,obj):
 p.parent.mkdir(parents=True,exist_ok=True)
 p.write_bytes(gzip.compress(encode(obj),compresslevel=7,mtime=0))
def build(data,root):
 cfg=data['projection']
 def tile(x,y,z):
  lon=cfg['lon']+x/cfg['mx']
  lat=max(-85.05112878,min(85.05112878,cfg['lat']-y/cfg['my']))
  n=2**z
  return (int((lon+180)/360*n),max(0,min(n-1,int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n))))
 places,*layers=data['layers']
 entries,labels=[],[]
 tables=defaultdict(lambda:[[] for i in layers])
 def coords(points):
  out=[];px=py=0
  for x,y in points:out.extend((x-px,y-py));px,py=x,y
  return out
 for layer,rows in enumerate(layers):
  for fid,row in enumerate(rows):
   name,typ=row[:2] if not layer else ('',0)
   path=[];x=y=0;length=0
   for k in range(0 if layer else 2,len(row),2):
    if path:length+=math.hypot(row[k],row[k+1])
    x+=row[k];y+=row[k+1];path.append((x,y))
   if not layer and name:labels.append([fid,name,typ,*path[len(path)//2],round(length,4)])
   # Closed rings remain intact. Linear features use overlapping vertex runs.
   stride=len(path) if layer in [1,2] else 96
   for start in range(0,len(path)-1,stride):
    part=path[start:start+stride+1]
    xx,yy=zip(*part)
    chunk=[fid,start,name,typ,*coords(part)]
    for z in data['levels']:
     a,b=tile(min(xx),min(yy),z);c,d=tile(max(xx),max(yy),z)
     for i in range(a,c+1):
      for j in range(b,d+1):
       tables[z,i,j][layer].append(chunk)
 print('source',list(map(len,layers)),len(labels))
 for (z,x,y),table in sorted(tables.items()):
  key=f'{z}/{x}/{y}'
  f=root/(key+'.bin');save(f,[key,table]);entries.append([key,f.stat().st_size])
 save(root/'search.bin',[places,labels])
 meta={k:v for k,v in data.items() if k!='layers'}
 meta['counts']=[len(l) for l in layers];meta['tiles']=dict(entries)
 (root/'region.json').write_bytes(encode(meta))
 for zoom in data['levels']:
  sizes=[size for key,size in entries if key.startswith(str(zoom)+'/')]
  print(zoom,len(sizes),sum(sizes),max(sizes))
if __name__=='__main__':
 data=json.loads(Path(sys.argv[1]).read_text())
 build(data,Path(sys.argv[2]))
