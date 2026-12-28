"""Join five regional extracts with the Moscow 08 export. Run in the data directory."""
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
 for file in ['kaluga','tula','ryazan','vladimir','nizhny']:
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
     (upper if file in ('kaluga','tula') else lower).append(item)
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
 west=sorted(chains(upper),key=len,reverse=True)
 # OSM relation 163223 marks way 197725899 as the main stream
 # and 197725898 as a side stream. Keep that side channel distinct.
 main=next(w for w in lower if w[1]==197725899)
 east=list(chains(lower))
 u=west[0];before=next(q for q in east if q[-1]==main[6][0] and len(q)>100)
 after=next(q for q in east if q[0]==main[6][-1] and len(q)>100)
 d=before+main[6][1:]+after[1:]
 a=u.index(list(original[0]));b=d.index(list(original[-1]))
 p=u[:a]+original+d[b+1:]
 assert len(p)>1000 and max(math.dist(x,y) for x,y in zip(p,p[1:]))<5000
 assert list(p[-1])==[398961,-65312], 'Recheck the Oka–Volga confluence against the source'
 rivers[278][2:]=encode(p)
 for q in west[1:]+east:
  if q!=before and q!=after and q!=main[6]:add('Ока',3,q)
 places.sort(key=lambda p:(p[1],-p[2]))
 line=LineString(p)
 def trip(cities,finish=False):
  stops=[]
  for city in cities:
   rec=next(x for x in places if x[0]==city and x[1]<=1)
   loc=Point(rec[3:]);pos=line.length if finish and city==cities[-1] else line.project(loc)
   print(city,round(pos),round(line.distance(loc)),flush=True)
   stops.append([city,pos])
  start=stops[0][1];length=stops[-1][1]-start
  assert all(a[1]<b[1] for a,b in zip(stops,stops[1:]))
  n=math.ceil(length/300);points=[list(map(round,line.interpolate(start+length*i/n).coords[0])) for i in range(n+1)]
  return {'id':278,'km':round(length/1000,2),'points':encode(points),'stops':[[s,round((pos-start)/length,6)] for s,pos in stops]}
 a=trip(('Калуга','Алексин','Таруса','Серпухов','Кашира','Коломна','Рязань'))
 b=trip(('Рязань','Спасск-Рязанский','Шилово','Касимов','Муром','Павлово','Нижний Новгород'),True)
 assert unpack(a['points'])[-1]==unpack(b['points'])[0]
 data.update(region='ru-oka',revision=10,title='Гидрография · По Оке до Волги',source='© OpenStreetMap contributors, OSM France 2026-12-23, 2026-12-25, 2026-12-27, https://www.openstreetmap.org/copyright',tour=a,downstream=b,centerBounds=[-265000,-264000,625000,318000],overview=[180000,27000,920000,605000])
 print('km',a['km'],b['km'],list(map(len,layers)))
 data.pop('counts',None);data.pop('tiles',None)
 Path('oka10.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
if __name__=='__main__':build()
