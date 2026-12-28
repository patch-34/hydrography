"""Bundle immutable tiles in reproducible parts for Git checkouts."""
from pathlib import Path
import json,sys,zipfile,re

def bundle(tiles,folder):
 folder.mkdir(exist_ok=True,parents=True)
 manifest=json.loads((tiles/'region.json').read_bytes())
 prefix='ru13' if manifest['revision']==13 else 'eu12'
 shared=set(manifest.get('shared',[]))
 names=['region.json','search.bin']+[k+'.bin' for k in manifest['tiles'] if k not in shared]
 packs=[[]];size=0
 for name in names:
  length=(tiles/name).stat().st_size+160
  if size+length>6650000:packs.append([]);size=0
  size+=length;packs[-1].append(name)
 for index,pack in enumerate(packs):
  with zipfile.ZipFile(folder/f'{prefix}-{index:02d}.zip','w') as out:
   for name in pack:out.writestr(zipfile.ZipInfo(name), (tiles/name).read_bytes())
 for old in folder.glob(prefix+'-??.zip'):
  if int(old.stem[-2:])>=len(packs):old.unlink()

def install(folder,tiles,prefix='eu12'):
 names=set()
 for src in sorted(folder.glob(prefix+'-??.zip')):
  with zipfile.ZipFile(src) as archive:
   for name in archive.namelist():
    if name in names or not re.fullmatch(r'region\.json|search\.bin|\d+/\d+/\d+\.bin',name):
     raise ValueError('Invalid archive member '+name)
    names.add(name)
    archive.extract(name,tiles)
 manifest=json.loads((tiles/'region.json').read_bytes())
 shared=set(manifest.get('shared',[]))
 expected=set(manifest['tiles'])-shared
 if any((tiles.parent/'eu-12'/(key+'.bin')).stat().st_size!=manifest['tiles'][key] for key in shared):
  raise ValueError('Incompatible base atlas')
 if names!={'region.json','search.bin',*(k+'.bin' for k in expected)}:raise ValueError('Incomplete atlas')
if __name__=='__main__':bundle(*map(Path,sys.argv[1:3]))
