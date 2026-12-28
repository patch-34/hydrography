"""Resample public Mapzen tiles to a Mercator grid with shared edge samples."""
from pathlib import Path
from functools import lru_cache
from osgeo import gdal
import sys, numpy as np
source,dest=map(Path,sys.argv[1:]);dest.mkdir(parents=True,exist_ok=True)
gdal.UseExceptions()
@lru_cache(40)
def tile(z,x,y):
    p=source/f'{z}-{x}-{y}.tif'
    if not p.is_file():return None
    n=144 if z==4 else 192 if z==6 else 384
    d=gdal.Open(str(p))
    return d.ReadAsArray(buf_xsize=n,buf_ysize=n,resample_alg=gdal.GRIORA_Average)
for z,x,y in sorted(tuple(map(int,f.stem.split('-'))) for f in source.glob('*.tif')):
    a=tile(z,x,y)
    n=len(a);m=9
    out=np.pad(a,m,mode='edge')
    for i in range(-1,2):
        for j in range(-1,2):
            b=tile(z,x+i,y+j)
            if b is None:continue
            xx=m+i*n;yy=m+j*n
            l=max(0,xx);t=max(0,yy);r=min(n+2*m,xx+n);s=min(n+2*m,yy+n)
            out[t:s,l:r]=b[t-yy:s-yy,l-xx:r-xx]
    out.astype('<i2').tofile(dest/f'{z}-{x}-{y}.grid')
