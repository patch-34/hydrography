"""Build the portable GitHub checkout or refresh the hosted map."""
from pathlib import Path
import json,base64,sys,gzip,shutil
root=Path(__file__).resolve().parents[1]
portable=(root/'atlas/oka-10.json.gz').is_file()
pub=root/('public' if portable else 'dist')
src=root/'src'
region='data/oka-10/'
tiles=pub/region
def read(name):return (src/name).read_text()
def encode(path):return base64.b64encode(path.read_bytes()).decode()
def render(offline):
 meta=json.loads((tiles/'region.json').read_text())
 meta['base']=region
 data='<script id="atlasInfo" type="application/json">'+json.dumps(meta,ensure_ascii=False).replace('<','\\u003c')+'</script>'
 page=read('page.html')
 if offline:
  archive={k:encode(tiles/(k+'.bin')) for k in ['search',*meta['tiles']]}
  data+='<script id="localAtlas" type="application/json">'+json.dumps(archive)+'</script>'
  for name in ['title.woff','body.woff']:
   page=page.replace('url('+name+')','url(data:font/woff;base64,'+encode(pub/name)+')')
 if offline or portable:page=page.replace('<a id="old" href="index.html">Пять этюдов</a>','')
 page=page.replace('<!--BACKEND-->','Фрагменты карты встроены в этот файл.' if offline else 'Карта загружается по частям. Соседние фрагменты подгружаются заранее.')
 code=read('main.js').replace('/*IO*/',read('tiles.js')+'\n'+read('io.js')).replace('/*VOYAGE*/',read('voyage.js')).replace('/*KEYBOARD*/',read('keyboard.js'))
 return page.replace('<!--REGION-->',data).replace('/*APP*/',code)
if __name__=='__main__':
 if portable:
  from pack import build
  pub.mkdir(exist_ok=True)
  for f in ('title.woff','body.woff'):shutil.copyfile(root/'assets'/f,pub/f)
  with gzip.open(root/'atlas/oka-10.json.gz','rt',encoding='utf-8') as raw:build(json.load(raw),tiles)
 page=render(False)
 (pub/'map.html').write_text(page)
 if portable:(pub/'index.html').write_text(page)
 if '--offline' in sys.argv:(root/'Hydrography_Oka_11_Offline.html').write_text(render(True))
