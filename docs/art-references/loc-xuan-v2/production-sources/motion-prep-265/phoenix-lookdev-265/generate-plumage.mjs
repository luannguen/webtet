// Native procedural PBR lookdev candidate for the existing Phoenix UV layout.
// V=0 in image is golden feather tip; V=1 is red base. No reference-image upscaling.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t,blend=(a,b,t)=>a.map((x,i)=>mix(x,b[i],clamp(t)));
const wrap=(x,n)=>((x%n)+n)%n;
function hash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041)|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function noise(u,v,nx,ny,seed){const x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y),a=smooth(0,1,x-i),b=smooth(0,1,y-j);return mix(mix(hash(wrap(i,nx),j,seed),hash(wrap(i+1,nx),j,seed),a),mix(hash(wrap(i,nx),j+1,seed),hash(wrap(i+1,nx),j+1,seed),a),b);}
const fb=(u,v,s)=>.57*noise(u,v,12,12,s)+.28*noise(u,v,39,37,s+1)+.15*noise(u,v,121,117,s+2);
const gold=[250,187,78],orange=[201,66,17],red=[115,20,16],deep=[62,13,12];
function feather(u,v,tail=false){
 const x=(u-.5)*2,wobble=.028*Math.sin(v*13)+.025*(noise(u,v,3,9,7)-.5),d=Math.abs(x-wobble),n=fb(u,v,31);
 // Curved, irregular barbs bend toward tip; interleaved fine barbules and subtle vane splits.
 const curve=v+.19*d+.11*d*d+.009*Math.sin(11*v+4*d)+.013*(noise(u,v,7,15,18)-.5);
 const phase=curve*112,barb=.5+.5*Math.sin(2*Math.PI*phase);
 const fine=.5+.5*Math.sin(2*Math.PI*(curve*231+d*4.2));
 const breaks=smooth(.72,.94,noise(u,v,31,19,77))*smooth(.36,.98,d);
 const shaft=Math.exp(-Math.pow((x-wobble)/(.018+.019*v),2));
 let c=blend(blend(gold,orange,smooth(.13,.62,v)),red,smooth(.49,1,v));
 c=blend(c,deep,smooth(.72,1,d)*(.22+.15*n));
 if(tail){
  const ex=(u-.50)/.32,ey=(v-.215)/.18,r=Math.hypot(ex,ey)+.025*Math.sin(Math.atan2(ey,ex)*9)+.055*(n-.5);
  let eye=blend([9,36,36],[17,102,104],smooth(.15,.48,r));
  eye=blend(eye,[40,159,138],smooth(.40,.61,r));
  eye=blend(eye,[237,169,60],smooth(.65,.76,r));
  eye=blend(eye,[142,38,18],smooth(.81,.91,r));
  c=blend(c,eye,(1-smooth(.94,1.14,r))*.96);
 }
 c=blend(c,[255,216,131],shaft*(tail?smooth(.35,.49,v):1)*.58);
 const l=.82+.19*barb+.055*fine+.16*(n-.5)-.16*breaks;
 c=c.map(x=>clamp(x*l,0,255));
 const h=.38+.18*shaft+.065*barb+.019*fine+.09*n-.075*breaks;
 return {c,h,r:.61-.11*shaft+.11*(1-barb)+.05*(n-.5)};
}
function body(u,v){
 // Staggered overlapping elongated contour feathers; choose nearest upper-layer tip.
 const rows=23,cols=15,ry=v*rows,baseRow=Math.floor(ry),n=fb(u,v,57);
 let best=null;
 for(let row=baseRow-2;row<=baseRow+1;row++){
  const shift=(row&1)*.5,xx=u*cols-shift,center=Math.round(xx);
  for(let col=center-1;col<=center+1;col++){
   const seed=hash(wrap(col,cols),row,9),x=xx-col-.12*(seed-.5),y=(ry-row+.18)/1.58;
   if(y<0||y>1)continue;
   const width=(.54-.31*Math.pow(y,2.2))*(.95+.10*seed),d=Math.abs(x)/width;
   if(d>1)continue;
   const order=row+.3*(1-d);
   if(!best||order>best.order)best={x,y,d,order,seed};
  }
 }
 if(!best)return {c:[90,19,14],h:.20,r:.73};
 const {x,y,d,seed}=best,tip=smooth(.53,1,y),edge=smooth(.79,1,d),shaft=Math.exp(-Math.pow(x/.037,2))*(1-y),barb=.5+.5*Math.sin(2*Math.PI*(y*23+Math.abs(x)*6.5+.08*Math.sin(y*9)));
 let c=blend([107,22,16],[210,63,18],smooth(.05,.68,y));
 c=blend(c,[246,174,59],tip*.8);c=blend(c,[63,12,12],edge*.72+(1-smooth(0,.14,y))*.23);c=blend(c,[248,165,53],shaft*.36);
 c=c.map(x=>clamp(x*(.86+.17*barb+.14*(n-.5)+.12*(seed-.5)),0,255));
 return {c,h:.28+.21*(1-d)*Math.sin(Math.PI*y*.88)+.075*barb-.10*edge+.05*n,r:.65+.09*edge-.07*tip};
}
export const specs=['wing','tail','body'].flatMap(part=>[{part,kind:'albedo',size:768},{part,kind:'normal',size:384},{part,kind:'orm',size:384}]);
function surface(part,u,v){return part==='body'?body(u,v):feather(u,v,part==='tail');}
export function raster(s){
 const n=s.size,out=new Uint8Array(n*n*3),hs=s.kind==='normal'?new Float32Array(n*n):null;
 if(hs)for(let j=0;j<n;j++)for(let i=0;i<n;i++)hs[j*n+i]=surface(s.part,i/(n-1),j/(n-1)).h;
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const at=(j*n+i)*3;let c;
  if(hs){const dx=(hs[j*n+Math.min(n-1,i+1)]-hs[j*n+Math.max(0,i-1)])*.85,dy=(hs[Math.min(n-1,j+1)*n+i]-hs[Math.max(0,j-1)*n+i])*.85,l=Math.hypot(dx,dy,1);c=[127.5*(1-dx/l),127.5*(1+dy/l),127.5*(1+1/l)];}
  else {const r=surface(s.part,i/(n-1),j/(n-1));c=s.kind==='albedo'?r.c:[255,255*clamp(r.r),s.part==='body'?26:34];}
  for(let k=0;k<3;k++)out[at+k]=Math.round(clamp(c[k],0,255));
 }
 return out;
}
const concat=parts=>{const b=new Uint8Array(parts.reduce((s,p)=>s+p.length,0));let i=0;for(const p of parts){b.set(p,i);i+=p.length;}return b;};
const be=n=>Uint8Array.of(n>>>24,n>>>16,n>>>8,n);
const table=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc(b){let c=0xffffffff;for(const x of b)c=table[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function chunk(name,data){const b=concat([Uint8Array.from(name,c=>c.charCodeAt(0)),data]);return concat([be(data.length),b,be(crc(b))]);}
function zlibStored(b){const blocks=[Uint8Array.of(0x78,0x01)];let a=1,c=0;for(let i=0;i<b.length;i+=65535){const p=b.subarray(i,i+65535),n=p.length,m=(~n)&65535;blocks.push(Uint8Array.of(i+n===b.length?1:0,n&255,n>>>8,m&255,m>>>8),p);for(const x of p){a=(a+x)%65521;c=(c+a)%65521;}}blocks.push(be((c<<16)|a));return concat(blocks);}
export function encode(s,p){const n=s.size,rows=new Uint8Array((3*n+1)*n);for(let j=0;j<n;j++)rows.set(p.subarray(j*3*n,(j+1)*3*n),j*(3*n+1)+1);
 return concat([Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',concat([be(n),be(n),Uint8Array.of(8,2,0,0,0)])),chunk('IDAT',zlibStored(rows)),chunk('IEND',new Uint8Array())]);}
export function inspect(s,p){let min=[255,255,255],max=[0,0,0];for(let i=0;i<p.length;i++){const k=i%3;min[k]=Math.min(min[k],p[i]);max[k]=Math.max(max[k],p[i]);}
 if(p.length!==s.size*s.size*3||s.kind==='albedo'&&max[0]-min[0]<60||s.kind==='normal'&&min[2]<225||s.kind==='orm'&&(min[0]!==255||min[1]<100))throw Error('invalid map '+s.part+'/'+s.kind);
 return {min,max};}
