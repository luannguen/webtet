from pathlib import Path
import numpy as np, cv2, math, json, hashlib, sys
from PIL import Image
from scipy.ndimage import distance_transform_edt, binary_fill_holes
from zipfile import ZipFile
ROOT=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent
ROOT.mkdir(parents=True,exist_ok=True)
source=Path(sys.argv[2]) if len(sys.argv)>2 else ROOT/'04-glide-crop.png'
rgb=np.array(Image.open(source).convert('RGB')); h,w=rgb.shape[:2]
assert (w,h)==(1018,353)
# White-matte isolation, foreground topology from color; retain bright interior feathers.
x=rgb.astype(np.float32); darkness=255-x.min(2); sat=x.max(2)-x.min(2)
mask=((darkness>30)|(sat>22)).astype(np.uint8)
n,lab,stats,_=cv2.connectedComponentsWithStats(mask,8); mask=lab==1+np.argmax(stats[1:,cv2.CC_STAT_AREA]); mask=binary_fill_holes(mask)
inner=cv2.erode(mask.astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool)
_,ids=distance_transform_edt(~inner,return_indices=True)
nearest=x[ids[0],ids[1]]; bg=255.; denominator=np.maximum(255-nearest.min(2),15)
a=np.clip(darkness/denominator,0,1); a[inner]=1
support=cv2.dilate(mask.astype(np.uint8),np.ones((5,5),np.uint8)).astype(bool); a[~support]=0; a[a<.05]=0
clean=np.clip((x-(1-a[...,None])*bg)/np.maximum(a[...,None],.001),0,255); clean[a==0]=0
rgba=np.dstack([clean,a*255]).round().astype(np.uint8);Image.fromarray(rgba).save(ROOT/'swallow-glide-alpha.png')
