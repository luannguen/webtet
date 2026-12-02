from pathlib import Path
import numpy as np, cv2, math, json, hashlib, sys
from PIL import Image
P=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent
src=np.array(Image.open(P/'swallow-glide-alpha.png').convert('RGBA'));h,w=src.shape[:2]
assert (w,h)==(1018,353)
# Manual polygon contours from native glide art. Cut only visible wings, no synthetic hidden textures.
near_poly=np.array([[0,0],[370,0],[528,143],[519,165],[483,185],[452,210],[417,228],[380,227],[0,226]],np.int32)
far_poly=np.array([[1017,0],[1017,235],[572,235],[593,190],[616,159],[621,136],[740,84]],np.int32)
def matte(poly):
 m=np.zeros((h,w),np.uint8);cv2.fillPoly(m,[poly],255);return cv2.GaussianBlur(m.astype(np.float32)/255,(5,5),.8)
near=matte(near_poly);far=matte(far_poly)*(1-near)
a=src[...,3].astype(np.float32)/255
# Keep a small overlapping root collar as the original body surface. Feather root masks near cut edges.
Y,X=np.mgrid[:h,:w]; body=np.clip(1-np.maximum(near*np.clip((472-X)/22,0,1),far*np.clip((X-635)/18,0,1)),0,1)
def layer(weight):
 q=src.copy();q[...,3]=(a*weight*255).round().astype(np.uint8);q[q[...,3]==0]=0;return Image.fromarray(q)
parts={'body':layer(body),'near-wing':layer(near),'far-wing':layer(far)}
for k,v in parts.items():v.save(P/f'swallow-layer-{k}.png')
# Wing projected three-segment skin. Continuous tangent and fixed anchor; bend distributed over span.
# The projection is a 2D candidate and never pretends to show the opposite feather surface.
W,H=1320,1280; off=np.array([150.,465.]);N=32
pivot={'near-wing':np.array([493.,151.]),'far-wing':np.array([626.,145.])}; sgn={'near-wing':-1,'far-wing':1}
# create separate textured meshes with valid triangle area and no seam between layers.
xs=np.unique(np.r_[np.arange(0,w-1,18),w-1]);ys=np.unique(np.r_[np.arange(0,h-1,18),h-1]);xx,yy=np.meshgrid(xs,ys);allv=np.c_[xx.ravel(),yy.ravel()].astype(float);cols=len(xs)
def mesh(img):
 a=np.array(img)[...,3]; tris=[]
 for j in range(len(ys)-1):
  for i in range(len(xs)-1):
   k=j*cols+i
   for tri in [(k,k+1,k+cols),(k+1,k+cols+1,k+cols)]:
    p=allv[list(tri)].astype(int);l,t=p.min(0);r,b=p.max(0)
    if np.max(a[t:b+1,l:r+1])>3:tris.append(tri)
 tris=np.array(tris);u=np.unique(tris);r=np.full(len(allv),-1);r[u]=np.arange(len(u));return allv[u],r[tris]
meshes={k:mesh(parts[k]) for k in pivot}
def smooth(x):x=np.clip(x,0,1);return x*x*(3-2*x)
def stroke(p):
 p=p%1; knots=[(0,1),(.16,.82),(.43,-1),(.61,-.72),(.83,.35),(1,1)]
 for (a,b),(c,d) in zip(knots,knots[1:]):
  if p<=c:return b+(d-b)*smooth((p-a)/(c-a))
 return 1

def pose(key,v,p,amp):
 r=pivot[key];sign=sgn[key];lag=0 if sign<0 else .035
 dx=v-r;u=np.clip(dx[:,0]*sign/460,0,1)
 s=stroke(p-lag);s2=np.array([stroke(p-lag-.09*ui) for ui in u]);
 # rotation at shoulder plus distal bend lag; no changing pivot; shortening simulates depth.
 angle=-sign*(amp*s+.16*amp*u*s2)
 dx=dx.copy();dx[:,0]*=1-.12*abs(s)*u
 co=np.cos(angle);si=np.sin(angle)
 return np.c_[co*dx[:,0]-si*dx[:,1],si*dx[:,0]+co*dx[:,1]]+r

def area(v,t):a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]];return (b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0])
results=[]
for amp in [.40,.55,.70,.85,1.0]:
 values=[]
 for k,(v,t) in meshes.items():
  r=area(v,t);values.append(np.array([area(pose(k,v,i/180,amp),t)/r for i in range(181)]).ravel())
 z=np.concatenate(values);results.append({'amplitudeRad':amp,'minAreaRatio':float(z.min()),'maxAreaRatio':float(z.max()),'nonpositiveAreas':int((z<=0).sum())})
safe=[r for r in results if r['minAreaRatio']>.3 and r['maxAreaRatio']<2.5 and r['nonpositiveAreas']==0];assert safe; amp=safe[-1]['amplitudeRad'];print(results,flush=True)
def raster(key,p):
 v,t=meshes[key];dst=pose(key,v,p,amp)+off;assert (dst>=0).all() and (dst<np.array([W,H])).all();mx=np.full((H,W),-100,np.float32);my=mx.copy()
 for ids in t:
  d=dst[ids].astype(np.float32);q=v[ids].astype(np.float32);l,top=np.floor(d.min(0)).astype(int);r,b=np.ceil(d.max(0)).astype(int)
  xx,yy=np.meshgrid(np.arange(l,r+1,dtype=np.float32),np.arange(top,b+1,dtype=np.float32));T=cv2.getAffineTransform(d,q);u=T[0,0]*xx+T[0,1]*yy+T[0,2];vv=T[1,0]*xx+T[1,1]*yy+T[1,2]
  e0=d[1]-d[0];e1=d[2]-d[0];den=e0[0]*e1[1]-e0[1]*e1[0];dx=xx-d[0,0];dy=yy-d[0,1];a=(dx*e1[1]-dy*e1[0])/den;c=(e0[0]*dy-e0[1]*dx)/den;ok=(a>=-1e-5)&(c>=-1e-5)&(a+c<=1.00001)
  mx[top:b+1,l:r+1][ok]=u[ok];my[top:b+1,l:r+1][ok]=vv[ok]
 q=np.array(parts[key]).astype(np.float32);q[...,:3]*=q[...,3:]/255;z=cv2.remap(q,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT);z[...,:3]=np.clip(z[...,:3]/np.maximum(z[...,3:]/255,.001),0,255);return Image.fromarray(z.round().astype(np.uint8))
frames=[];bounds=[]
for i in range(N):
 p=i/N;im=raster('far-wing',p);im.alpha_composite(parts['body'],tuple(off.astype(int)));im.alpha_composite(raster('near-wing',p));frames.append(im);bounds.append(im.getbbox())
union=(min(p[0] for p in bounds)-8,min(p[1] for p in bounds)-8,max(p[2] for p in bounds)+8,max(p[3] for p in bounds)+8);uw,uh=union[2]-union[0],union[3]-union[1];cell=384;scale=min((cell-8)/uw,(cell-8)/uh);sz=(round(uw*scale),round(uh*scale));pad=((cell-sz[0])//2,(cell-sz[1])//2)
atlas=Image.new('RGBA',(8*cell,4*cell));preview=[]
for i,im in enumerate(frames):
 tile=Image.new('RGBA',(cell,cell));tile.alpha_composite(im.crop(union).resize(sz,Image.Resampling.LANCZOS),pad);atlas.alpha_composite(tile,((i%8)*cell,(i//8)*cell));back=Image.new('RGBA',(cell,cell),'#350b0c');back.alpha_composite(tile);preview.append(back.convert('RGB'))
atlas.save(P/'swallow-layered-cycle-32.webp',quality=92,method=6)
preview[0].save(P/'swallow-layered-motion.gif',save_all=True,append_images=preview[1:],duration=50,loop=0,disposal=2)
board=Image.new('RGB',(1280,640),'#350b0c')
for k,i in enumerate(range(0,32,4)):board.paste(preview[i].resize((320,320)),(k%4*320,k//4*320))
board.save(P/'swallow-layered-contact.webp',quality=90)
anchor=(np.array([550,176])+off-np.array(union[:2]))*scale+np.array(pad)
meta={'status':'LAYERED_TEXTURED_LIMITED_VIEW_CANDIDATE','source':'swallow-glide-alpha.png','sourceSha256':hashlib.sha256((P/'swallow-glide-alpha.png').read_bytes()).hexdigest(),'candidate':safe[-1],'allTests':results,'nativeDimensions':[w,h],'pivotsPx':{k:v.tolist() for k,v in pivot.items()},'meshCounts':{k:[len(v),len(t)] for k,(v,t) in meshes.items()},'frameCount':N,'atlasLayout':[8,4],'cellPx':[cell,cell],'bodyAnchorPx':anchor.tolist(),'unionCrop':union,'sourceToCellScale':scale,'limitations':['Single visible camera angle, hidden body and opposing feather surfaces not reconstructed.','Manual matte contours with overlap at wing roots; inspect seam and occlusion.','Slowed 20fps motion preview, actual phase uses continuous clock.','No runtime integration.']}
(P/'swallow-layered-manifest.json').write_text(json.dumps(meta,indent=2)+'\n');(P/'swallow-layered-mesh.json').write_text(json.dumps({k:{'vertices':v.tolist(),'triangles':t.tolist()} for k,(v,t) in meshes.items()},separators=(',',':'))+'\n');print(meta,flush=True)
