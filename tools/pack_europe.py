"""Precompute multiscale Mercator tiles. Args: base.json[.gz] regional_directory output_directory."""
from collections import defaultdict
from functools import lru_cache
import gzip,json,math,sys,tempfile,os,pickle,gc
from pathlib import Path
from shapely import LineString, get_coordinates
from atlas import chains,unpack,encode
from pack import encode as dump, save

def north(lat):return math.degrees(math.asinh(math.tan(math.radians(lat))))
origin=north(55.75)
def Y(lat):return round((origin-north(lat))*62600)
def X(lon):return round((lon-37.62)*62600)
@lru_cache(131072)
def project(y):return Y(55.75-y/111320)
def tile(x,y,n):return math.floor((217.62+x/62600)*n),math.floor((180-origin+y/62600)*n)

def build(base,folder,root,tmp):
 extension=base.is_dir()
 # Assign cross-boundary ways to the first extract. Scanning the prefix
 # avoids decoding all geometries in the parent process.
 files=sorted(folder.glob('*.gz'))
 skipped={};owner=set()
 for file in files:
  skip=skipped[file]=set()
  with gzip.open(file,'rb') as stream:
   for row in stream:
    if row.startswith(b'[-1,'):continue
    osm=int(row.split(b',',2)[1])
    if osm in owner:skip.add(osm)
    owner.add(osm)
 del owner
 print('indexed',len(files),flush=True)
 levels=[4,6,8]
 if extension:
  data=json.loads((base/'region.json').read_bytes())
  data.update(region='ru',revision=13,title='Гидрография · Реки России',levels=[3,*levels],
   centerBounds=[X(18),Y(82.5),X(193),Y(40)],groupFrom=178,
   overview=[X(105.5),(Y(79)+Y(40.5))//2,X(194)-X(17),Y(40.5)-Y(79)])
  data['format']+='; longitude above 180 means west of the dateline (subtract 360).'
  data['layers']=[[] for _ in range(9)]
 else:
  with (gzip.open(base,'rt') if base.suffix=='.gz' else base.open()) as infile:data=json.load(infile)
  levels=[4,6,8]
  data.update(region='ru-europe',revision=12,title='Гидрография · Европейская часть России',levels=levels,
   projection=dict(lon=37.62,lat=55.75,mx=62600,originY=origin,mercator=True),
   centerBounds=[X(18),Y(82),X(70),Y(40)],
   overview=[X(43.5),(Y(70.5)+Y(40.5))//2,X(69)-X(18),Y(40.5)-Y(70.5)],
   source='© OpenStreetMap contributors, OSM France, December 2026, https://www.openstreetmap.org/copyright',
   format=data['format'].split('lon=')[0]+'lon=37.62+x/62600, lat=atan(sinh((projection.originY-y/62600)*pi/180))*180/pi')
  for chapter in ['tour','downstream']:
   spec=data[chapter];spec['points']=encode([(x,project(y)) for x,y in unpack(spec['points'])])
 places=[];labels=[];names=set();counts=[0]*8;keys=set()
 @lru_cache(120)
 def handle(key):return (stage/key).open('ab')
 def add_place(s,k,pop,x,y):
  if (s,x,project(y)) in names:return
  names.add((s,x,project(y)));places.append([s,k,pop,x,project(y)])
 def feature(layer,path,name='',typ=0,prepared=False):
  if len(path)<2:return
  pts=[(x,project(y)) for x,y in path]
  line=LineString(pts);L=line.length
  if not layer and not prepared:
   if L<(45 if name else 245):return
   line=line.simplify(6 if name or typ==3 else 12,preserve_topology=False)
   pts=get_coordinates(line).astype('int32').tolist()
  if any(a==b for a,b in zip(pts,pts[1:])):
   pts=[pt for j,pt in enumerate(pts) if not j or pt!=pts[j-1]]
   if len(pts)<2:return
  fid=counts[layer];counts[layer]+=1
  if not layer and name:labels.append([fid,name,typ,*pts[len(pts)//2],round(L)])
  for z in levels:
   if z==4 and (L<[16000,85000,1e20,6000,1e20,1e20,1e20,2000][layer] or not layer and typ!=3):continue
   if z==6 and (L<[1550,6500,1e20,0,900,1e20,2200,0][layer] or not layer and typ==1 and not name):continue
   if z==8:p=pts
   else:
    p=get_coordinates(line.simplify(680 if z==4 else 122,preserve_topology=False)).astype('int32').tolist()
    if layer in (1,2) and len(p)<4:continue
   stride=len(p) if layer in (1,2) else 64
   scale=2**z/360
   for start in range(0,len(p)-1,stride):
    part=p[start:start+stride+1];xs,ys=zip(*part)
    left,top=tile(min(xs),min(ys),scale);right,bottom=tile(max(xs),max(ys),scale)
    row=bytes([layer])+dump([fid,start,name,typ,*encode(part)])+b'\n'
    # Group sparse eastern tiles in 2x2 blocks with no change in precision.
    for i in range(left,right+1):
     step=2 if extension and z==8 and i>=data['groupFrom'] else 1
     if step==2 and i%2 and i>left:continue
     i-=i%step
     for j in range(top-top%step,bottom+1,step):
      k=f'{z}_{i}_{j}';keys.add(k);handle(k).write(row)
 stage=tmp/'base';stage.mkdir()
 baseplaces,*layers=data.pop('layers')
 for place in baseplaces:add_place(*place)
 for i,layer in enumerate(layers):
  for row in layer:
   if i:feature(i,unpack(row))
   else:feature(0,unpack(row[2:]),*row[:2],prepared=True)
  layer.clear()
 print('base',counts,flush=True)
 handle.cache_clear()
 del baseplaces,layers
 gc.collect()
 jobs=[]
 workers=int(os.environ.get('PACK_WORKERS',3)) if hasattr(os,'fork') else 0
 def process(file,part):
  nonlocal stage,keys,counts,places,labels,names
  stage=part;stage.mkdir(exist_ok=True)
  for old in stage.glob('*_*_*'):old.unlink()
  keys=set();counts=[0]*8;places=[];labels=[];names=set()
  groups=defaultdict(list)
  with gzip.open(file,'rt') as stream:
   for text in stream:
    row=json.loads(text);i,osm=row[:2]
    if i<0:add_place(*row[2:]);continue
    if osm in skipped[file]:continue
    if not i:
     # Partial border ways may be missing their first or last node.
     row[4]=(row[4],*row[6][0]);row[5]=(row[5],*row[6][-1])
     groups[tuple(row[2:4])].append(row)
    else:feature(i,row[2])
  for (s,t),ways in groups.items():
   for path in chains(ways):feature(0,path,s,t)
  handle.cache_clear()
  with (stage/'summary').open('wb') as dst:pickle.dump((counts,places,labels),dst)
  print('packed',file.name,flush=True)
 def wait():
  pid=jobs.pop(0)
  if os.waitpid(pid,0)[1]:raise RuntimeError('Regional worker failed')
 if workers:
  for file in files:
   if (tmp/file.stem/'summary').exists():continue
   if len(jobs)>=workers:wait()
   pid=os.fork()
   if not pid:
    process(file,tmp/file.stem)
    os._exit(0)
   jobs.append(pid)
  while jobs:wait()
 if extension:
  counts=data['counts'].copy()
 for file in files:
  part=tmp/file.stem
  if not workers:
   original=stage,keys,counts,places,labels,names
   process(file,part)
   stage,keys,counts,places,labels,names=original
  with (part/'summary').open('rb') as src:sizes,local,rivers=pickle.load(src)
  for r in rivers:r[0]+=counts[0]
  labels.extend(rivers)
  for r in local:
   sig=(r[0],r[3],r[4])
   if sig not in names:places.append(r);names.add(sig)
  for filepart in part.iterdir():
   if filepart.name=='summary':continue
   keys.add(filepart.name)
   with filepart.open('rb') as src:
    dest=handle(filepart.name)
    for row in src:
     i=row.index(b',');n=int(row[2:i])+counts[row[0]]
     dest.write(row[:2]+str(n).encode()+row[i:])
    dest.flush()
  counts=[n+m for n,m in zip(counts,sizes)]
  print(file.name,len(places),counts,flush=True)
 handle.cache_clear()
 if extension:
  with gzip.open(base/'search.bin','rt',encoding='utf8') as src:westplaces,westlabels=json.load(src)
  taken={(s,x,y) for s,k,p,x,y in westplaces}
  places=westplaces+[r for r in places if (r[0],r[3],r[4]) not in taken]
  labels=westlabels+labels
  data['counts']=counts
  data['extracts']+=[f.stem for f in files]
  data['shared']=sorted(set(data['tiles'])-{k.replace('_','/') for k in keys})
 else:data.update(counts=counts,tiles={},extracts=[f.stem for f in files])
 places.sort(key=lambda r:(r[1],-r[2]));labels.sort(key=lambda r:-r[-1])
 save(root/'search.bin',[places,labels])
 for k in sorted(keys):
  key=k.replace('_','/');f=root/(key+'.bin');f.parent.mkdir(exist_ok=True,parents=True)
  table=[[] for _ in counts]
  if extension and key in data['tiles']:
   with gzip.open(base/(key+'.bin'),'rt',encoding='utf8') as src:west=json.load(src)[1]
   for rows,dest in zip(west,table):dest.extend(map(dump,rows))
  with (stage/k).open('rb') as src:
   for row in src:table[row[0]].append(row[1:-1])
  content=b'['+dump(key)+b',['+b','.join(b'['+b','.join(rows)+b']' for rows in table)+b']]'
  f.write_bytes(gzip.compress(content,compresslevel=6,mtime=0));data['tiles'][key]=f.stat().st_size
 if extension:country_level(base,root,data)
 (root/'region.json').write_bytes(dump(data))
 for z in levels:
  sizes=[s for k,s in data['tiles'].items() if k.startswith(str(z)+'/')]
  print(z,len(sizes),sum(sizes),max(sizes))
def country_level(base,root,data):
 # Only major waterways, borders and large water polygons on the country view.
 parents=defaultdict(lambda:[{} for _ in range(8)])
 for key in data['tiles']:
  if not key.startswith('4/'):continue
  path=(base if key in data['shared'] else root)/(key+'.bin')
  with gzip.open(path,'rt',encoding='utf8') as src:rows=json.load(src)[1]
  _,i,j=map(int,key.split('/'))
  dest=parents[f'3/{i//2}/{j//2}']
  for n in [0,1,7]:
   for row in rows[n]:
    ident=tuple(row[:2]);dest[n][ident]=row
 # Filter by complete feature length, preserving pieces across parent tiles.
 large=set()
 for table in parents.values():
  for row in table[0].values():
   if row[1] or (row[2] and sum(math.hypot(x,y) for x,y in zip(row[6::2],row[7::2]))>=54000):large.add(row[0])
 for key,table in sorted(parents.items()):
  content=[[r for r in rows.values() if n or r[0] in large] for n,rows in enumerate(table)]
  if not any(content):continue
  path=root/(key+'.bin');save(path,[key,content]);data['tiles'][key]=path.stat().st_size
if __name__=='__main__':
 with tempfile.TemporaryDirectory(dir=Path(sys.argv[2]).parent) as temp:build(*map(Path,sys.argv[1:4]),Path(temp))
