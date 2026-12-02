// Native RGBA ornamental cloud relief; procedural art, not a crop or upscale.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const hash=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
const lobes=[[105,255,100,69,35],[183,212,130,94,62],[264,172,120,112,85],[356,240,135,91,68],[430,275,124,66,45],[520,254,116,76,48],[598,219,118,94,75],[688,273,140,71,52],[760,290,107,52,30],[912,280,123,66,45],[997,245,132,86,65],[1080,185,137,115,88],[1188,150,128,123,95],[1300,224,145,105,77],[1400,270,120,72,48],[1516,245,125,91,69],[1604,188,121,106,83],[1710,239,133,90,66],[1822,268,94,65,36]];
const scrolls=[[264,172,78,68,1],[420,252,53,44,-1],[598,219,66,58,1],[1080,204,67,60,-1],[1188,150,85,74,1],[1390,259,53,44,-1],[1604,188,77,66,-1],[1760,263,50,43,1]];
const paths=scrolls.map(([cx,cy,rx,ry,sign])=>{const pts=[];for(let i=0;i<=72;i++){const t=i/72,a=sign*(.56+2*Math.PI*1.46*t),r=.98*(1-t)+.10;pts.push([cx+rx*r*Math.cos(a),cy+ry*r*Math.sin(a)]);}return {cx,cy,rx,ry,pts};});
function field(x,y){
 let sd=-1e6,h=0;
 for(const [cx,cy,rx,ry,z] of lobes){const dx=(x-cx)/rx,dy=(y-cy)/ry;if(Math.abs(dx)>1.08||Math.abs(dy)>1.08)continue;const r=Math.hypot(dx,dy),d=(1-r)*Math.min(rx,ry);sd=Math.max(sd,d);if(r<1){const v=z*Math.pow(Math.max(0,1-r*r),.54);h=Math.max(h,v)+Math.min(h,v)*.05;}}
 let ridge=0;
 if(sd>1)for(const p of paths){if(Math.abs(x-p.cx)>p.rx+20||Math.abs(y-p.cy)>p.ry+20)continue;let best=1e6;for(let i=1;i<p.pts.length;i++){const a=p.pts[i-1],b=p.pts[i],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy));const d=Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t);best=Math.min(best,d);}ridge=Math.max(ridge,13*Math.exp(-Math.pow(best/7,2)));}
 return {h:h+ridge,sd,ridge};
}
export function raster(w=1920,h=360){
 const a=new Float32Array(w*h),height=new Float32Array(w*h),ridge=new Float32Array(w*h),out=new Uint8Array(w*h*4);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=i*1920/w,y=j*360/h,f=field(x,y),k=j*w+i;const fade=smooth(0,28,x)*(1-smooth(1892,1920,x))*smooth(0,14,y)*(1-smooth(324,360,y));a[k]=smooth(-1.7,2.8,f.sd)*fade;height[k]=f.h;ridge[k]=f.ridge;}
 const sx=1920/w,sy=360/h,light=[-.46,-.53,.71];
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=j*w+i,o=k*4,dx=(height[j*w+Math.min(w-1,i+1)]-height[j*w+Math.max(0,i-1)])/(2*sx),dy=(height[Math.min(h-1,j+1)*w+i]-height[Math.max(0,j-1)*w+i])/(2*sy),l=Math.hypot(dx,dy,1),nd=clamp((-dx*light[0]-dy*light[1]+light[2])/l);
 const shadow=[179,99,43],mid=[239,174,104],highlight=[255,242,203],t=clamp(nd*.82+.18),gold=clamp(ridge[k]/13)*.14;
 const n=(hash(i,j)-.5)*2.8;
 for(let c=0;c<3;c++){const b=t<.52?mix(shadow[c],mid[c],t/.52):mix(mid[c],highlight[c],(t-.52)/.48);out[o+c]=Math.round(clamp(b+gold*(highlight[c]-b)+n,0,255));}
 out[o+3]=(i===0||i===w-1||j===0||j===h-1)?0:Math.round(a[k]*255);
 if(!out[o+3])out[o]=out[o+1]=out[o+2]=0;
 }
 return out;
}
const concat=parts=>{const b=new Uint8Array(parts.reduce((s,p)=>s+p.length,0));let i=0;for(const p of parts){b.set(p,i);i+=p.length;}return b;};
const be=n=>Uint8Array.of(n>>>24,n>>>16,n>>>8,n);
const table=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc(b){let c=0xffffffff;for(const x of b)c=table[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function chunk(name,data){const b=concat([Uint8Array.from(name,c=>c.charCodeAt(0)),data]);return concat([be(data.length),b,be(crc(b))]);}
function zlibStored(b){const blocks=[Uint8Array.of(0x78,0x01)];let a=1,c=0;for(let i=0;i<b.length;i+=65535){const p=b.subarray(i,i+65535),n=p.length,m=(~n)&65535;blocks.push(Uint8Array.of(i+n===b.length?1:0,n&255,n>>>8,m&255,m>>>8),p);for(const x of p){a=(a+x)%65521;c=(c+a)%65521;}}blocks.push(be((c<<16)|a));return concat(blocks);}
export function png(w,h,p){const rows=new Uint8Array((4*w+1)*h);for(let j=0;j<h;j++)rows.set(p.subarray(j*4*w,(j+1)*4*w),j*(4*w+1)+1);return concat([Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',concat([be(w),be(h),Uint8Array.of(8,6,0,0,0)])),chunk('IDAT',zlibStored(rows)),chunk('IEND',new Uint8Array())]);}
export function inspect(w,h,p){let edge=0,n=0,opaque=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=p[(y*w+x)*4+3];if(a)n++;if(a===255)opaque++;if(x===0||x===w-1||y===0||y===h-1)edge=Math.max(edge,a);}if(edge||!opaque||n===w*h)throw Error('alpha coverage');return {edgeAlpha:edge,nonzeroPixels:n,opaquePixels:opaque};}
