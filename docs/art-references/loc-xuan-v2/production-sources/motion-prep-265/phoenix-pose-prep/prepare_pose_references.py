"""Prepare reference-only phoenix poses, not a rig or motion atlas. No upscale."""
from pathlib import Path
import sys, json, hashlib
import numpy as np
import cv2
from scipy.ndimage import distance_transform_edt
from PIL import Image, ImageDraw

SOURCE = Path(sys.argv[1]); OUT = Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
# Manual reference landmarks in native pixels: eye, torso core, beak tip.
POSES = [
    ('02-upstroke-crop.png', True, (397,74), (381,220), (430,67)),
    ('03-downstroke-crop.png', False, (242,132), (380,176), (228,171)),
    ('04-glide-crop.png', True, (615,127), (543,230), (652,130)),
    ('05-turn-crop.png', False, (271,145), (387,246), (255,180)),
]

def hashfile(path): return hashlib.sha256(path.read_bytes()).hexdigest()

def matte(rgb):
    x = rgb.astype(np.float32)
    border = np.concatenate([x[0],x[-1],x[:,0],x[:,-1]])
    bg = np.median(border,axis=0)
    d = np.max(np.maximum(bg-x,0),axis=2)
    weak = (d>8).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(weak,8)
    strong = d>38
    good = set(np.unique(labels[strong]))-{0}
    support = np.isin(labels,[i for i in good if stats[i,cv2.CC_STAT_AREA]>=3])
    support = cv2.dilate(support.astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool)
    interior = cv2.erode((strong & support).astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool)
    _, near = distance_transform_edt(~interior,return_indices=True)
    nearest = x[near[0],near[1]]
    den = np.maximum(np.max(bg-nearest,axis=2),18)
    a = np.clip(d/den,0,1); a[interior]=1; a[~support]=0; a[a<0.035]=0
    clean = np.clip((x-(1-a[...,None])*bg)/np.maximum(a[...,None],.001),0,255)
    clean[a==0]=0
    return np.dstack([clean,a*255]).round().astype(np.uint8), bg.tolist()

records=[]; images=[]
for source, flip, eye, torso, beak in POSES:
    p=SOURCE/source; rgb=np.array(Image.open(p).convert('RGB')); h,w=rgb.shape[:2]
    rgba,bg=matte(rgb)
    landmarks={'eye':eye,'torso':torso,'beak':beak}
    if flip:
        rgba=rgba[:,::-1].copy();landmarks={k:(w-1-v[0],v[1]) for k,v in landmarks.items()}
    # Assert left-facing beak and no missing registered anchor.
    assert landmarks['beak'][0]<landmarks['eye'][0]
    assert all(rgba[y,x,3]>50 for k,(x,y) in landmarks.items() if k!='beak'), (source,landmarks)
    rgba[rgba[...,3]==0]=0
    im=Image.fromarray(rgba); name=source.replace('-crop.png','-left-alpha.png'); im.save(OUT/name)
    a=rgba[...,3]; edge=int(np.count_nonzero(a[0])+np.count_nonzero(a[-1])+np.count_nonzero(a[:,0])+np.count_nonzero(a[:,-1]))
    row={'source':source,'source_sha256':hashfile(p),'output':name,'output_sha256':hashfile(OUT/name),'native_size':[w,h],'flip_x':flip,'alpha_range':[int(a.min()),int(a.max())],'nonzero_edge_pixels':edge,'visible_bbox':im.getbbox(),'landmarks_px':landmarks,'eye_torso_length_px':float(np.linalg.norm(np.array(landmarks['eye'])-landmarks['torso'])),'background_rgb':bg,'usage':'REFERENCE_ONLY'}
    records.append(row); images.append(im)
# Compare anatomy at same root/approximate head-to-torso length, preserve pose pitch, never upscale.
# This is an inspection board, not a production frame sequence.
length=min(r['eye_torso_length_px'] for r in records); C=820; center=np.array([370.,300.]); board=Image.new('RGB',(2*C,2*C),(42,25,24)); draw=ImageDraw.Draw(board)
for i,(row,im) in enumerate(zip(records,images)):
    scale=length/row['eye_torso_length_px']; w,h=im.size; size=(round(w*scale),round(h*scale)); a=np.array(row['landmarks_px']['torso']); pos=np.round(center-a*scale).astype(int)
    # If an extreme wing extends beyond inspection cell, shrink the whole plate uniformly around its root.
    corners=np.array([[0,0],[w,h]])-a; ext=np.max(np.abs(corners),axis=0); fit=min(1.,(min(center[0],C-center[0])-22)/max(ext[0]*scale,1),(min(center[1],C-center[1])-50)/max(ext[1]*scale,1));scale*=fit
    size=(max(1,round(w*scale)),max(1,round(h*scale))); pos=np.round(center-a*scale).astype(int); tile=Image.new('RGBA',(C,C),(42,25,24,255));tile.alpha_composite(im.resize(size,Image.Resampling.LANCZOS),tuple(pos)); d=ImageDraw.Draw(tile); x,y=center;d.line((x-12,y,x+12,y),fill='#7ee4e4',width=2);d.line((x,y-12,x,y+12),fill='#7ee4e4',width=2);d.text((18,20),row['source']+' | left-facing | reference only',fill='white');board.paste(tile.convert('RGB'),((i%2)*C,(i//2)*C));row['inspection_scale']=scale
board.save(OUT/'phoenix-pose-registration.webp',quality=90)
# Edge audit: same source alpha over four colors, at native or lower size.
W,H=500,300; colors=['#350507','#153a36','#2a2a2a','#fff1d6']; audit=Image.new('RGB',(4*W,4*H));
for j,im in enumerate(images):
    im=im.copy();im.thumbnail((W-20,H-20),Image.Resampling.LANCZOS)
    for i,c in enumerate(colors):
        tile=Image.new('RGBA',(W,H),c);tile.alpha_composite(im,((W-im.width)//2,(H-im.height)//2));audit.paste(tile.convert('RGB'),(i*W,j*H))
audit.save(OUT/'phoenix-alpha-audit.webp',quality=88)
report={'status':'REFERENCE_ONLY_PARTIAL','pose_count':4,'all_left_facing':True,'no_upscale':True,'poses':records,'limitations':['Four independently painted views, not registered temporal animation frames. Body landmarks are manual estimates.','No folded perch, separate underside or back master. No hidden surfaces reconstructed.','Only source preparation; existing live art/rig unchanged.']}
(OUT/'pose-reference-manifest.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print(json.dumps(report,indent=2))
