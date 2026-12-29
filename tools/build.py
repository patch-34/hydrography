"""Build the portable GitHub checkout or refresh the hosted map."""
from pathlib import Path
import json,gzip,base64,sys,shutil,math
root=Path(__file__).resolve().parents[1]
portable=(root/'atlas').is_dir()
pub=root/('public' if portable else 'dist')
src=root/'src'
region='data/ru-13/'
tiles=pub/region
def read(name):return (src/name).read_text()
def encode(path):return base64.b64encode(path.read_bytes()).decode()
def render(offline):
 meta=json.loads((tiles/'region.json').read_text())
 meta['base']=region
 relief=pub/'data/relief-15'
 meta['relief']=json.loads((relief/'index.json').read_text())
 with gzip.open(tiles/'search.bin','rt',encoding='utf-8') as index:
  places=json.load(index)[0]
 # A small label set is available before the full national search index.
 meta['firstPlaces']=[p for p in places if p[1]<=1 or (abs(p[3])<=12500 and abs(p[4])<18000)]
 meta['views']={}
 def view(lon,lat,w):
  if lon<0:lon+=360
  return [round((lon-37.62)*62600),round((meta['projection']['originY']-math.degrees(math.asinh(math.tan(math.radians(lat)))))*62600),w]
 for key,city,w in [('neva','Санкт-Петербург',17800),('delta','Астрахань',38000),('pechora','Нарьян-Мар',43000),
                    ('yenisei','Красноярск',36000),('angara','Иркутск',32000),('lena','Якутск',61000),
                    ('amur','Хабаровск',43000),('katun','Усть-Кокса',29500),('kamtown','Петропавловск-Камчатский',48000)]:
  point=next(r[3:] for r in places if r[0]==city and r[1]<=1)
  meta['views']['#'+key]=[*point,w]
 meta['views'].update({'#ob':view(69.05,61.07,64000),'#kamchatka':view(160.81,56.343,49000),
   '#anadyr':view(170.41,64.68,56500),'#dateline':view(180,67.94,43000),
   '#east':view(-179.12,66.323,38000),'#siberia':view(94,60,2900000),'#fareast':view(149,60,3180000)})
 meta['examples']=[['','Москва','Москва'],['#neva','Санкт-Петербург','Нева'],['#delta','Астрахань','Волга'],
   ['#ob','Ханты-Мансийск','Обь и Иртыш'],['#katun','Усть-Кокса','Катунь'],['#yenisei','Красноярск','Енисей'],
   ['#lena','Якутск','Лена'],['#amur','Хабаровск','Амур'],['#kamchatka','Ключи','Камчатка'],['#anadyr','Марково','Анадырь']]
 data='<script id="atlasInfo" type="application/json">'+json.dumps(meta,ensure_ascii=False).replace('<','\\u003c')+'</script>'
 page=read('page.html')
 if offline:
  page='\n'.join(line for line in page.split('\n') if not line.startswith('<link rel="preload"'))
  packs={file.stem:encode(file) for file in sorted(relief.glob('*.bin'))}
  data+='<script id="localRelief" type="application/json">'+json.dumps(packs)+'</script>'
  data+='<script id="localAtlas" type="application/json"><!--LOCAL--></script>'
  for name in ['title.woff','body.woff']:
   page=page.replace('url('+name+')','url(data:font/woff;base64,'+encode(pub/name)+')')

 page=page.replace('<!--BACKEND-->','Фрагменты карты встроены в этот файл.' if offline else 'Карта загружается по частям. Соседние фрагменты подгружаются заранее.')
 code=read('main.js').replace('/*LANG*/',read('language.js')).replace('/*TERRAIN*/',read('terrain.js')).replace('/*IO*/',read('tiles.js')+'\n'+read('io.js')).replace('/*VOYAGE*/',read('voyage.js')).replace('/*KEYBOARD*/',read('keyboard.js')).replace('/*SHARE*/',read('share.js'))
 return page.replace('<!--REGION-->',data).replace('/*APP*/',code)
if __name__=='__main__':
 if portable:
  from archives import install
  pub.mkdir(exist_ok=True)
  for f in ('title.woff','body.woff'):shutil.copyfile(root/'assets'/f,pub/f)
  install(root/'atlas',pub/'data/eu-12')
  install(root/'atlas',tiles,'ru13')
  import zipfile,re
  with zipfile.ZipFile(root/'assets/relief-15.zip') as archive:
   for name in archive.namelist():
    if not re.fullmatch(r'index\.json|[0-9]+-[0-9]+-[0-9]+\.bin',name):raise ValueError(name)
    archive.extract(name,pub/'data/relief-15')
 shutil.copyfile(root/'assets/hydrography.jpg',pub/'hydrography.jpg')
 page=render(False)
 (pub/'map.html').write_text(page)
 (pub/'index.html').write_text(page)
 # Bounded static distribution, including per-file padding and headers.
 padded=sum(1024+((f.stat().st_size+511)//512)*512 for f in pub.rglob('*') if f.is_file())
 if padded>250*1024**2:raise ValueError('Site needs more headroom before deployment')
 if '--offline' in sys.argv:
  before,after=render(True).split('<!--LOCAL-->')
  manifest=json.loads((tiles/'region.json').read_text())
  shared=set(manifest['shared'])
  with (root/'Hydrography_Russia_16_Offline.html').open('w',encoding='utf-8') as dst:
   dst.write(before+'{')
   for i,key in enumerate(['search',*manifest['tiles']]):
    if i:dst.write(',')
    folder=pub/'data/eu-12' if key in shared else tiles
    dst.write(json.dumps(key)+':"'+encode(folder/(key+'.bin'))+'"')
   dst.write('}'+after)
