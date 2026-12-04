// ART-09C: build self-contained near-joint underpaint atlas.
// Reuse visible painted scales and gradients; no generated hidden anatomy.
export function buildUnderpaint(cfg,base64){
 const cell=96,cols=4,rows=Math.ceil(cfg.patches.length/cols),W=cell*cols,H=cell*rows;
 const [sw,sh]=cfg.sourceSize;
 const entries=cfg.patches.map((p,i)=>{
  const [rx,ry]=p.radius,w=2*rx,h=2*ry,x=i%cols*cell+(cell-w)/2,y=Math.floor(i/cols)*cell+(cell-h)/2;
  if(w>cell-4||h>cell-4)throw Error('patch too large '+p.id);
  return {...p,atlasRect:[x,y,w,h],sourceRect:[p.center[0]-rx,p.center[1]-ry,w,h]};
 });
 const defs=['<image id="source" width="'+sw+'" height="'+sh+'" href="data:image/webp;base64,'+base64.replace(/\s/g,'')+'"/>','<radialGradient id="feather"><stop offset="0" stop-color="white"/><stop offset=".60" stop-color="white"/><stop offset="1" stop-color="black"/></radialGradient>'];
 const cells=[];
 for(const p of entries){
  const [x,y,w,h]=p.atlasRect,[sx,sy,dw,dh]=p.donor;
  if(sx<0||sy<0||sx+dw>sw||sy+dh>sh||dw<=0||dh<=0)throw Error('donor outside '+p.id);
  defs.push('<clipPath id="c-'+p.id+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/></clipPath>');
  defs.push('<mask id="m-'+p.id+'" maskUnits="userSpaceOnUse" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"><ellipse cx="'+(x+w/2)+'" cy="'+(y+h/2)+'" rx="'+w/2+'" ry="'+h/2+'" fill="url(#feather)"/></mask>');
  const a=w/dw,d=h/dh;
  cells.push('<g id="patch-'+p.id+'" clip-path="url(#c-'+p.id+')" mask="url(#m-'+p.id+')"><use href="#source" transform="matrix('+a+' 0 0 '+d+' '+(x-sx*a)+' '+(y-sy*d)+')"/></g>');
 }
 return {svg:'<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'"><defs>'+defs.join('')+'</defs>'+cells.join('')+'</svg>\n',entries,atlasSize:[W,H]};
}
