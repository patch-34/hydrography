"""Join three regional extracts with the Moscow 08 export. Run in the data directory."""
import json,math,sys
from collections import defaultdict
from pathlib import Path
from shapely import LineString,Point
def unpack(row):
 p=[];x=y=0
 for a,b in zip(row[::2],row[1::2]):
  x+=a;y+=b;p.append((x,y))
 return p
def encode(p):
 row=[];x=y=0
 for a,b in p:
  a,b=round(a),round(b)
  if row and (x,y)==(a,b):continue
  row.extend([a-x,b-y]);x,y=a,b
 return row
def chains(ways):
 # Join only unambiguous directed continuations in the same river group.
 starts=defaultdict(list);ends=defaultdict(list)
 for i,(_,_,_,_,s,e,p) in enumerate(ways):
  starts[s].append(i);ends[e].append(i)
 used=set()
 def unique(k):return len(ends[k])==len(starts[k])==1
 for i in sorted(range(len(ways)),key=lambda i:unique(ways[i][4])):
  if i in used:continue
  p=[]
  while i not in used:
   used.add(i);q=ways[i];end=q[5]
   if p and p[-1]!=q[6][0]:raise ValueError('Inconsistent boundary node')
   p.extend(q[6][int(bool(p)):])
   if not unique(end):break
   i=starts[end][0]
  if len(p)>1:yield p
def build():
 data=json.loads(Path(sys.argv[1]).read_text())
 layers=data['layers'];places=layers[0];rivers=layers[1]
 assert rivers[278][:2]==['Ока',3]
 original=unpack(rivers[278][2:]);seen=set();placeset={(s,x,y) for s,_,__,x,y in places}
 groups=defaultdict(list);upper=[];lower=[]
 endpoints=defaultdict(list)
 for idx,row in enumerate(rivers):
  if row[0]:
   p=unpack(row[2:]);endpoints[row[0]].append((idx,p[0],p[-1]))
 for file in ['kaluga','tula','ryazan']:
  for line in open(file+'.ndjson'):
   item=json.loads(line);i,ident=item[:2]
   if (i,ident) in seen:continue
   seen.add((i,ident))
   if i==-1:
    s,k,pop,x,y=item[2:]
    if (s,x,y) not in placeset:places.append(item[2:]);placeset.add((s,x,y))
    continue
   if i==0:
    if item[2:4]==['Ока',3]:
     (lower if file=='ryazan' else upper).append(item)
    else:groups[tuple(item[2:4])].append(item)
    continue
   p=item[6];geom=LineString(p)
   if geom.length<[0,260,1800,120,160,250,250,40][i]:continue
   if i in (1,2) and abs(sum(a*d-b*c for (a,b),(c,d) in zip(p,p[1:])))*.5<(3800 if i==1 else 105000):continue
   xy=geom.simplify([0,15,70,16,25,35,40,65][i],preserve_topology=False).coords
   if len(xy)>=(4 if i in (1,2) else 2):layers[i+1].append(encode(xy))
 def add(name,typ,p):
  line=LineString(p)
  if line.length<(60 if name else 310):return
  p=[tuple(x) for x in line.simplify(3 if name else 6,preserve_topology=False).coords]
  if name:
   for idx,a,b in endpoints[name]:
    if a==p[0] and b==p[-1]:return
    if a==p[-1] or b==p[0]:
     old=unpack(rivers[idx][2:]);pts=old[:-1]+p if b==p[0] else p[:-1]+old
     rivers[idx][2:]=encode(pts)
     endpoints[name].remove((idx,a,b));endpoints[name].append((idx,pts[0],pts[-1]));return
  rivers.append([name,typ,*encode(p)])
 for (name,typ),ways in groups.items():
  for p in chains(ways):add(name,typ,p)
 # The 23 and 27 December snapshots split an Oka way differently.
 # Replace the overlapping tails at *exact* common vertices.
 west=sorted(chains(upper),key=len,reverse=True);east=sorted(chains(lower),key=len,reverse=True)
 u,d=west[0],east[0]
 a=u.index(list(original[0]));b=d.index(list(original[-1]))
 p=u[:a]+original+d[b+1:]
 assert len(p)>1000 and max(math.dist(x,y) for x,y in zip(p,p[1:]))<5000
 rivers[278][2:]=encode(p)
 for q in west[1:]+east[1:]:add('Ока',3,q)
 places.sort(key=lambda p:(p[1],-p[2]))
 line=LineString(p);stops=[]
 for city in ('Калуга','Алексин','Таруса','Серпухов','Кашира','Коломна','Рязань'):
  rec=next(x for x in places if x[0]==city and x[1]<=1)
  loc=Point(rec[3:]);pos=line.project(loc)
  print(city,round(pos),round(line.distance(loc)))
  stops.append([city,pos])
 start=stops[0][1];length=stops[-1][1]-start
 n=math.ceil(length/300);points=[list(map(round,line.interpolate(start+length*i/n).coords[0])) for i in range(n+1)]
 # Route distances follow the same projected metres as the synthesis.
 trip={'id':278,'km':round(length/1000,2),'points':encode(points),'stops':[[s,round((pos-start)/length,6)] for s,pos in stops]}
 data.update(region='ru-oka',revision=9,title='Гидрография · По Оке',source='© OpenStreetMap contributors, OSM France 2026-12-23 / 2026-12-27, https://www.openstreetmap.org/copyright',tour=trip,centerBounds=[-264000,-135000,323000,316000],overview=[29500,90500,610000,475000])
 print('points',len(points),'km',trip['km'],list(map(len,layers)))
 for layer in [0,1,2,3,8]:
  coords=[p[3:] for p in places] if layer==0 else (v for q in layers[layer] for v in unpack(q[2:] if layer==1 else q))
  print(layer,LineString(coords).bounds)
 data.pop('counts',None);data.pop('tiles',None)
 Path('oka.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
if __name__=='__main__':build()
