// ART-09B: pixel-aligned atlas using the original embedded artwork once.
// No new painted surfaces; all cutout pixels come from the pinned WebP.
export function buildLayerAtlas(cfg,webpBase64){
 const [W,H]=cfg.sourceSize,parts=cfg.parts,N=parts.length,owner=new Uint8Array(W*H);owner.fill(N-1);
 const inside=(x,y,p)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [xi,yi]=p[i],[xj,yj]=p[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)hit=!hit;
 }return hit;};
 for(let k=N-2;k>=0;k--){
  const p=parts[k].polygon,x0=Math.max(0,Math.floor(Math.min(...p.map(v=>v[0])))),x1=Math.min(W,Math.ceil(Math.max(...p.map(v=>v[0])))),y0=Math.max(0,Math.floor(Math.min(...p.map(v=>v[1])))),y1=Math.min(H,Math.ceil(Math.max(...p.map(v=>v[1]))));
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(inside(x+.5,y+.5,p))owner[y*W+x]=k;
 }
 const rows=parts.map(()=>[]),bounds=parts.map(()=>[W,H,0,0]),counts=parts.map(()=>0);
 for(let y=0;y<H;y++)for(let x=0;x<W;){
  const k=owner[y*W+x];let end=x+1;while(end<W&&owner[y*W+end]===k)end++;
  rows[k].push([x,y,end-x,1]);counts[k]+=end-x;const b=bounds[k];b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],end);b[3]=Math.max(b[3],y+1);x=end;
 }
 const rects=rows.map(rs=>{
  const out=[],last=new Map();for(const [x,y,w] of rs){const key=x+':'+w,r=last.get(key);if(r&&r[1]+r[3]===y)r[3]++;else{const q=[x,y,w,1];out.push(q);last.set(key,q);}}return out;
 });
 const pad=3,atlasW=2048;let x=pad,y=pad,rowH=0;
 const entries=parts.map((p,i)=>{
  if(!counts[i])throw Error('empty region '+p.id);
  const [x0,y0,x1,y1]=bounds[i],w=x1-x0,h=y1-y0;
  if(x+w+pad>atlasW){x=pad;y+=rowH+2*pad;rowH=0;}
  const cell=[x,y,w,h];x+=w+2*pad;rowH=Math.max(rowH,h);
  return {id:p.id,label:p.label,sourceRect:[x0,y0,w,h],atlasRect:cell,pivotSource:p.pivot,pivotLocal:[p.pivot[0]-x0,p.pivot[1]-y0],ownedPixels:counts[i],maskRects:rects[i].length};
 });
 const atlasH=y+rowH+pad;
 const paths=rects.map(rs=>rs.map(([x,y,w,h])=>'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z').join(''));
 // Integer pixel boundaries; the clip is the exclusive source-pixel ownership mask.
 const defs='<image id="dragon-art" width="'+W+'" height="'+H+'" href="data:image/webp;base64,'+webpBase64.replace(/\s/g,'')+'"/>'+entries.map((p,i)=>'<clipPath id="clip-'+p.id+'" clipPathUnits="userSpaceOnUse"><path d="'+paths[i]+'"/></clipPath>').join('');
 const cells=entries.map(p=>{const [sx,sy,w,h]=p.sourceRect,[ax,ay]=p.atlasRect;return '<g id="layer-'+p.id+'" transform="translate('+(ax-sx)+' '+(ay-sy)+')"><use href="#dragon-art" clip-path="url(#clip-'+p.id+')"/></g>';}).join('');
 const views=entries.map(p=>'<view id="view-'+p.id+'" viewBox="'+p.atlasRect.join(' ')+'"/>').join('');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+atlasW+'" height="'+atlasH+'" viewBox="0 0 '+atlasW+' '+atlasH+'"><defs>'+defs+'</defs>'+views+cells+'</svg>\n';
 return {svg,entries,atlasSize:[atlasW,atlasH],owner,rects};
}
