"""Native single-view phoenix source candidate. Not a full anatomical rig.
Usage: python build_phoenix_layers.py <01-flight-pose-source.png> <output-dir>
Requires numpy, opencv-python, scipy, Pillow.
"""
import sys, json, hashlib, math
from pathlib import Path
import numpy as np, cv2
cv2.setNumThreads(1)
from PIL import Image
from scipy.ndimage import binary_fill_holes, distance_transform_edt

source, dest = map(Path, sys.argv[1:3]); dest.mkdir(parents=True, exist_ok=True)
raw=source.read_bytes(); sha=lambda b: hashlib.sha256(b).hexdigest()
assert sha(raw)=='d5019a05beea8f2059b76eeb1d73b0b0e7f4ce9a18840c6c3fabef24f082370c', 'source mismatch'
img=Image.open(source).convert('RGB'); assert img.size==(1536,1024)
# New crop of glide from original sheet. Remove neighboring poses by connected-component isolation.
rgb=np.asarray(img.crop((0,520,949,1002)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)).astype(np.float32)
h,w=rgb.shape[:2]; dark=255-rgb.min(2); sat=rgb.max(2)-rgb.min(2)
mask=((dark>30)|(sat>22)).astype(np.uint8)
n, labels, stats, _=cv2.connectedComponentsWithStats(mask,8)
main=binary_fill_holes(labels==1+np.argmax(stats[1:,cv2.CC_STAT_AREA])); inner=cv2.erode(main.astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool)
_, ids=distance_transform_edt(~inner,return_indices=True); near=rgb[ids[0],ids[1]]
a=np.clip(dark/np.maximum(255-near.min(2),15),0,1); a[inner]=1; a[~cv2.dilate(main.astype(np.uint8),np.ones((5,5),np.uint8)).astype(bool)]=0; a[a<.05]=0
clean=np.clip((rgb-(1-a[...,None])*255)/np.maximum(a[...,None],.001),0,255); clean[a==0]=0
rgba=np.dstack([clean,a*255]).round().astype(np.uint8)
# Partition visible feathers, with roots overlapping behind body. All coordinates native, y-down.
polys={
 'far-wing':[(0,0),(280,0),(280,142),(327,167),(347,188),(360,217),(350,250),(0,258)],
 'near-wing':[(400,193),(447,182),(488,150),(530,128),(540,0),(949,0),(949,218),(698,231),(596,251),(516,260),(463,247),(415,230)],
 'tail':[(466,260),(510,257),(573,267),(641,248),(762,211),(949,206),(949,482),(530,482),(488,309)]
}
owner=np.zeros((h,w),np.uint8)
for i, (name,pts) in enumerate(polys.items(),1):
 m=np.zeros((h,w),np.uint8);cv2.fillPoly(m,[np.array(pts,np.int32)],1);owner[m>0]=i
# Body is frontmost. Retain a 7 px collar of original visible texture at each cut; do not paint hidden surfaces.
parts={};names=['body',*polys];
for i,name in enumerate(names):
 m=(owner==i).astype(np.uint8)
 if i: m=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))
 q=rgba.copy();q[...,3]=(q[...,3]*m).astype(np.uint8);q[q[...,3]==0]=0;parts[name]=q
 Image.fromarray(q).save(dest/f'phoenix-{name}.webp',lossless=True,method=6)
Image.fromarray(rgba).save(dest/'phoenix-glide-alpha.webp',lossless=True,method=6)
# Native root anchors are estimated from painted anatomy; limited 2D deform, not hidden wing surfaces.
pivots={'far-wing':[348,198],'near-wing':[422,214],'tail':[480,271]}
order=['far-wing','tail','body','near-wing']; cell=384; N=32
W,H=625,460; off=np.array([146.,210.]); xs,ys=np.meshgrid(2*np.arange(W,dtype=np.float32),2*np.arange(H,dtype=np.float32)); X=xs-off[0];Y=ys-off[1]
# Span-dependent angle, smooth at root, delayed at tip; asymmetric power/recovery stroke.
def stroke(p):
 p=p%1; knots=[(0,0),(.17,.90),(.32,1),(.62,-1),(.78,-.65),(1,0)]
 for (t0,a0),(t1,a1) in zip(knots,knots[1:]):
  if p<=t1:
   x=(p-t0)/(t1-t0);return a0+(a1-a0)*x*x*(3-2*x)
 return 0.
def param(name,x,p,amp):
 root=pivots[name]; sign=-1 if name=='far-wing' else 1; span=350 if name=='far-wing' else 480
 u=np.clip((x-root[0])*sign/span,0,1); s=stroke(p-(.035 if name=='far-wing' else 0)); lag=np.sin(2*np.pi*(p-.15))*u
 if name=='tail':return .10*amp*(np.sin(2*np.pi*(p-.20))+.22*u*np.sin(2*np.pi*(p-.35)))
 return sign*(amp*s+.20*amp*lag)
def forward(name,x,y,p,amp):
 r=pivots[name];a=param(name,x,p,amp);c=np.cos(a);s=np.sin(a);dx=x-r[0];dy=y-r[1];return r[0]+c*dx-s*dy,r[1]+s*dx+c*dy
# Check orientation and determinant over each visible layer, including collar.
checks=[]
for amp in [.18,.28,.38,.48]:
 lo,hi=float('inf'),-float('inf')
 for name in pivots:
  y,x=np.where(parts[name][::8,::8,3]>8);x=x.astype(float)*8;y=y.astype(float)*8
  for p in np.linspace(0,1,121):
   fx,fy=forward(name,x,y,p,amp);xx,xy=forward(name,x+.05,y,p,amp);yx,yy=forward(name,x,y+.05,p,amp);det=((xx-fx)*(yy-fy)-(yx-fx)*(xy-fy))/.05**2;lo=min(lo,float(det.min()));hi=max(hi,float(det.max()))
 checks.append({'amp':amp,'minDet':lo,'maxDet':hi,'phaseSamples':121})
amp=.28;assert next(r for r in checks if r['amp']==amp)['minDet']>.4
# Invert angle field with fixed-point updates; premultiplied texture avoids matte fringes.
def draw_layer(name,p):
 q=parts[name].astype(np.float32);q[...,:3]*=q[...,3:]/255
 if name=='body':
  out=Image.new('RGBA',(W,H));out.alpha_composite(Image.fromarray(parts[name]).resize((w//2,h//2),Image.Resampling.LANCZOS),tuple((off/2).astype(int)));return out,0.
 r=pivots[name];dx=X-r[0];dy=Y-r[1];x=X.copy()
 for _ in range(8):
  ang=param(name,x,p,amp);c=np.cos(ang);s=np.sin(ang);x=r[0]+c*dx+s*dy
 y=r[1]-s*dx+c*dy
 z=cv2.remap(q,x.astype(np.float32),y.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT);z[...,:3]=np.clip(z[...,:3]/np.maximum(z[...,3:]/255,.001),0,255);z=z.round().astype(np.uint8);z[z[...,3]==0]=0
 fx,fy=forward(name,x,y,p,amp);visible=z[...,3]>8;err=float(np.hypot(fx-X,fy-Y)[visible].max()) if visible.any() else 0.;return Image.fromarray(z),err
frames=[];maxerr=0.;bounds=[]
for i in range(N):
 im=Image.new('RGBA',(W,H));p=i/N
 for name in order:
  layer,err=draw_layer(name,p);maxerr=max(maxerr,err);im.alpha_composite(layer)
 frames.append(im);bounds.append(im.getbbox());assert im.getbbox() and min(im.getbbox()[:2])>0 and im.getbbox()[2]<W and im.getbbox()[3]<H
assert maxerr<.75,maxerr
union=(min(b[0] for b in bounds)-8,min(b[1] for b in bounds)-8,max(b[2] for b in bounds)+8,max(b[3] for b in bounds)+8)
uw,uh=union[2]-union[0],union[3]-union[1];scale=min((cell-8)/uw,(cell-8)/uh);size=(round(uw*scale),round(uh*scale));pad=((cell-size[0])//2,(cell-size[1])//2)
atlas=Image.new('RGBA',(8*cell,4*cell));tiles=[];board=Image.new('RGB',(1536,768),'#32130f')
for i,im in enumerate(frames):
 tile=Image.new('RGBA',(cell,cell));tile.alpha_composite(im.crop(union).resize(size,Image.Resampling.LANCZOS),pad);atlas.alpha_composite(tile,((i%8)*cell,(i//8)*cell));bg=Image.new('RGBA',(cell,cell),'#32130f');bg.alpha_composite(tile);tiles.append(bg.convert('RGB'))
 if i%4==0:board.paste(tiles[-1],((i//4%4)*cell,(i//16)*cell))
atlas.save(dest/'phoenix-glide-cycle-32.webp',quality=92,method=6);board.save(dest/'phoenix-glide-contact.webp',quality=92)
tiles[0].save(dest/'phoenix-glide-motion.gif',save_all=True,append_images=tiles[1:],duration=55,loop=0,disposal=2)
# decoded atlas QA, frame diversity, border and anchor.
arr=np.asarray(Image.open(dest/'phoenix-glide-cycle-32.webp').convert('RGBA')); hashes=[];border=0
for i in range(N):
 q=arr[i//8*cell:(i//8+1)*cell,i%8*cell:(i%8+1)*cell];hashes.append(sha(q.tobytes()));border=max(border,int(max(q[0,:,3].max(),q[-1,:,3].max(),q[:,0,3].max(),q[:,-1,3].max())))
assert len(set(hashes))==N and border==0
meta={'status':'SINGLE_VIEW_LAYERED_CANDIDATE_HOLD','sourceGitBlob':'89b0253bbec9347d205c4b0f4d9cb0065d596062','sourceSHA256':sha(raw),'crop':[0,520,949,1002],'flipX':True,'nativeSize':[w,h],'pivotsPx':pivots,'drawOrder':order,'amplitudeRad':amp,'jacobianTests':checks,'maxInverseResidualPx':maxerr,'atlasLayout':[8,4],'cellPx':[cell,cell],'uniqueDecodedFrames':len(set(hashes)),'maxCellBorderAlpha':border,'bodyAnchorPx':(((np.array([405,230])+off)/2-np.array(union[:2]))*scale+pad).tolist(),'limitations':['Visible layers only; no independent folded perch, underside, or back artwork.','Root overlap and hidden feather/torso gaps require visual acceptance; geometry determinant test is not global overlap proof.','Offline candidate, not runtime.']}
(dest/'phoenix-layer-manifest.json').write_text(json.dumps(meta,indent=2)+'\n');print(json.dumps(meta,indent=2))
