"""Build the portable GitHub checkout or refresh the hosted map."""
from pathlib import Path
import json,gzip,base64,sys,shutil
root=Path(__file__).resolve().parents[1]
portable=(root/'atlas').is_dir()
pub=root/('public' if portable else 'dist')
src=root/'src'
region='data/eu-12/'
tiles=pub/region
def read(name):return (src/name).read_text()
def encode(path):return base64.b64encode(path.read_bytes()).decode()
def render(offline):
 meta=json.loads((tiles/'region.json').read_text())
 meta['base']=region
 with gzip.open(tiles/'search.bin','rt',encoding='utf-8') as index:
  places=json.load(index)[0]
 meta['views']={}
 for key,city,w in [('neva','Санкт-Петербург',17800),('delta','Астрахань',38000),('pechora','Нарьян-Мар',43000)]:
  point=next((r[3:] for r in places if r[0]==city and r[1]<=1),None)
  if point:meta['views']['#'+key]=[*point,w]
 data='<script id="atlasInfo" type="application/json">'+json.dumps(meta,ensure_ascii=False).replace('<','\\u003c')+'</script>'
 page=read('page.html')
 if offline:
  data+='<script id="localAtlas" type="application/json"><!--LOCAL--></script>'
  for name in ['title.woff','body.woff']:
   page=page.replace('url('+name+')','url(data:font/woff;base64,'+encode(pub/name)+')')
 if offline or portable:page=page.replace('<a id="old" href="index.html">Пять этюдов</a>','')
 page=page.replace('<!--BACKEND-->','Фрагменты карты встроены в этот файл.' if offline else 'Карта загружается по частям. Соседние фрагменты подгружаются заранее.')
 code=read('main.js').replace('/*IO*/',read('tiles.js')+'\n'+read('io.js')).replace('/*VOYAGE*/',read('voyage.js')).replace('/*KEYBOARD*/',read('keyboard.js'))
 return page.replace('<!--REGION-->',data).replace('/*APP*/',code)
if __name__=='__main__':
 if portable:
  from archives import install
  pub.mkdir(exist_ok=True)
  for f in ('title.woff','body.woff'):shutil.copyfile(root/'assets'/f,pub/f)
  install(root/'atlas',tiles)
 page=render(False)
 (pub/'map.html').write_text(page)
 if portable:(pub/'index.html').write_text(page)
 if '--offline' in sys.argv:
  before,after=render(True).split('<!--LOCAL-->')
  manifest=json.loads((tiles/'region.json').read_text())
  with (root/'Hydrography_Europe_12_Offline.html').open('w',encoding='utf-8') as dst:
   dst.write(before+'{')
   for i,key in enumerate(['search',*manifest['tiles']]):
    if i:dst.write(',')
    dst.write(json.dumps(key)+':"'+encode(tiles/(key+'.bin'))+'"')
   dst.write('}'+after)
