from pathlib import Path
import subprocess,concurrent.futures,math,json,sys
base=Path(sys.argv[1])
folder=Path(sys.argv[2]);folder.mkdir(parents=True,exist_ok=True)
meta=json.loads((base/'map.html').read_text().split('<script id="atlasInfo" type="application/json">')[1].split('</script>')[0])
p=meta['projection']
keys=set()
for k in meta['tiles']:
 z,x,y=map(int,k.split('/'))
 if z!=6:continue
 for i in range(-1,2):
  for j in range(-1,2):
   if 34<=x+i<=66 and 4<=y+j<=24:keys.add((z,x+i,y+j))
for x in range(5,21):
 for y in range(9):keys.add((4,x,y))
views=dict(meta['views'],home=meta['home'])
for key in ['tour','downstream']:views[key]=meta[key]['points'][:2]+[28500]
for key,(x,y,w) in views.items():
 if w>500000:continue
 z=min(12,round(math.log2(22536000/w))+1)
 cx=(180+p['lon']+x/p['mx'])/360*2**z
 cy=(180-p['originY']+y/p['mx'])/360*2**z
 r=.67*w*2**z/22536000
 for i in range(math.floor(cx-r),math.floor(cx+r)+1):
  for j in range(math.floor(cy-r),math.floor(cy+r)+1):keys.add((z,i,j))
def fetch(key):
 z,x,y=key;target=folder/f'{z}-{x}-{y}.tif'
 if target.exists():return
 url=f'https://s3.amazonaws.com/elevation-tiles-prod/geotiff/{z}/{x%2**z}/{y}.tif'
 r=subprocess.run(['curl','-fsSL','--max-time','42','--retry','2','-o',str(target)+'.tmp',url],capture_output=True)
 if not r.returncode:Path(str(target)+'.tmp').rename(target)
 else:print('FAIL',key,r.stderr[:80])
if __name__=='__main__':
 print('fetching',len(keys),sum(z==6 for z,x,y in keys))
 with concurrent.futures.ThreadPoolExecutor(9) as pool:
  for i,t in enumerate(pool.map(fetch,sorted(keys))):
   if i%50==49:print(i+1)
