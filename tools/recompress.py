"""Optional offline optimization. Only store smaller, byte-equivalent gzip streams."""
import ctypes as c
from ctypes.util import find_library
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import gzip,json,sys

def optimize(folder):
 lib=c.CDLL(find_library('deflate'))
 alloc=lib.libdeflate_alloc_compressor
 alloc.argtypes=[c.c_int];alloc.restype=c.c_void_p
 free=lib.libdeflate_free_compressor
 free.argtypes=[c.c_void_p];free.restype=None
 compress=lib.libdeflate_gzip_compress
 compress.argtypes=[c.c_void_p,c.c_void_p,c.c_size_t,c.c_void_p,c.c_size_t]
 compress.restype=c.c_size_t
 def smaller(path):
  original=path.read_bytes()
  raw=gzip.decompress(original)
  buf=c.create_string_buffer(len(original))
  ctx=alloc(10)
  if not ctx:raise MemoryError()
  try:size=compress(ctx,raw,len(raw),buf,len(buf))
  finally:free(ctx)
  if not size or size>=len(original):return 0
  data=buf.raw[:size]
  if gzip.decompress(data)!=raw:raise ValueError(path)
  tmp=path.with_suffix('.tmp')
  tmp.write_bytes(data);tmp.replace(path)
  return len(original)-size
 manifest=folder/'region.json'
 meta=json.loads(manifest.read_bytes())
 shared=set(meta['shared'])
 with ThreadPoolExecutor(3) as pool:
  saved=sum(pool.map(smaller,folder.rglob('*.bin')))
 for key in meta['tiles']:
  if key not in shared:meta['tiles'][key]=(folder/(key+'.bin')).stat().st_size
 manifest.write_text(json.dumps(meta,ensure_ascii=False,separators=(',',':')))
 print('Bytes saved',saved)
if __name__=='__main__':optimize(Path(sys.argv[1]))
