// Deterministic, dependency-free RGBA-equivalent indexed PNG effects. No external art.
// Horizontal cloud/mist tiling uses an exactly repeated first/last column.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const wrap=(x,n)=>((x%n)+n)%n;
function hash(x,y,seed){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041)|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function noise(u,v,nx,ny,seed){const x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y),a=smooth(0,1,x-i),b=smooth(0,1,y-j);return mix(mix(hash(wrap(i,nx),j,seed),hash(wrap(i+1,nx),j,seed),a),mix(hash(wrap(i,nx),j+1,seed),hash(wrap(i+1,nx),j+1,seed),a),b);}
function fbm(u,v,seed){return .53*noise(u,v,8,3,seed)+.26*noise(u,v,16,6,seed+1)+.14*noise(u,v,32,12,seed+2)+.07*noise(u,v,64,24,seed+3);}
export const specs=[
 {name:'foreground-cloud-1920x320.png',width:1920,height:320,kind:'cloud',rgb:[244,226,184],maxAlpha:230,tileX:true},
 {name:'valley-mist-1024x192.png',width:1024,height:192,kind:'mist',rgb:[220,230,213],maxAlpha:180,tileX:true},
 {name:'contact-shadow-256.png',width:256,height:256,kind:'shadow',rgb:[35,25,18],maxAlpha:175,tileX:false},
 {name:'golden-mote-128.png',width:128,height:128,kind:'mote',rgb:[255,220,140],maxAlpha:245,tileX:false},
 {name:'wing-wake-512x128.png',width:512,height:128,kind:'wake',rgb:[247,235,203],maxAlpha:130,tileX:false}
];
export function raster(s){const {width:w,height:h}=s,out=new Uint8Array(w*h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=s.tileX&&i===w-1?0:i/(w-1),v=j/(h-1),edge=smooth(0,.10,v)*(1-smooth(.80,1,v));let a=0;
  if(s.kind==='cloud'){
   // Broad connected bank with varying crown height, billowing lobes and translucent fine detail.
   const n=fbm(u,v,19),large=noise(u,.37,7,2,71),crown=.24+.21*large+.085*Math.sin(u*Math.PI*10);
   const density=smooth(crown-.11,crown+.12,v)*(.66+.34*smooth(.24,.72,n));
   const detail=.78+.22*smooth(.22,.72,noise(u,v,29,8,83));
   a=edge*density*detail*(.76+.24*noise(u,v,12,4,6));
  }else if(s.kind==='mist'){
   const n=fbm(u,v,107),center=.51+.13*Math.sin(u*Math.PI*6)+.12*(noise(u,.3,7,2,112)-.5);
   a=edge*Math.exp(-Math.pow((v-center)/(.18+.08*n),2))*smooth(.18,.78,n)*.86;
  }else{
   const x=2*u-1,y=2*v-1,r=Math.hypot(x,y),rim=1-smooth(.78,1,r);
   if(s.kind==='shadow')a=rim*Math.exp(-4.6*r*r);
   if(s.kind==='mote')a=rim*(.67*Math.exp(-13*r*r)+.33*Math.exp(-115*r*r));
   if(s.kind==='wake'){const envelope=smooth(0,.16,u)*(1-smooth(.48,1,u)),center=.50+.13*Math.sin(Math.PI*u),width=.06+.15*u;
    a=envelope*Math.exp(-Math.pow((v-center)/width,2))*(.47+.53*fbm(u,v,91))*edge*(1-smooth(.82,1,r));
   }
  }
  out[j*w+i]=Math.round(255*clamp(a));
 }
 return out;
}
const concat=parts=>{const b=new Uint8Array(parts.reduce((s,p)=>s+p.length,0));let i=0;for(const p of parts){b.set(p,i);i+=p.length;}return b;};
const be=n=>Uint8Array.of(n>>>24,n>>>16,n>>>8,n);
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc(b){let c=0xffffffff;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function chunk(name,data){const b=concat([Uint8Array.from(name,c=>c.charCodeAt(0)),data]);return concat([be(data.length),b,be(crc(b))]);}
function zlibStored(b){const blocks=[Uint8Array.of(0x78,0x01)];let a=1,c=0;
 for(let i=0;i<b.length;i+=65535){const p=b.subarray(i,i+65535),n=p.length,m=(~n)&65535;blocks.push(Uint8Array.of(i+n===b.length?1:0,n&255,n>>>8,m&255,m>>>8),p);for(const x of p){a=(a+x)%65521;c=(c+a)%65521;}}
 blocks.push(be((c<<16)|a));return concat(blocks);
}
export function png(s,pixels){const {width:w,height:h}=s;const rows=new Uint8Array((w+1)*h);
 for(let y=0;y<h;y++)rows.set(pixels.subarray(y*w,(y+1)*w),y*(w+1)+1);
 const palette=new Uint8Array(768),alpha=new Uint8Array(256);
 for(let i=0;i<256;i++){const tone=s.kind==='cloud'?(.79+.21*i/255):1;for(let c=0;c<3;c++)palette[i*3+c]=Math.round(s.rgb[c]*tone);alpha[i]=Math.round(i*s.maxAlpha/255);}
 return concat([Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',concat([be(w),be(h),Uint8Array.of(8,3,0,0,0)])),chunk('PLTE',palette),chunk('tRNS',alpha),chunk('IDAT',zlibStored(rows)),chunk('IEND',new Uint8Array())]);
}
export function inspect(s,p){const {width:w,height:h}=s;let min=255,max=0,nonzero=0,seam=0,edge=0,sum=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=p[y*w+x];min=Math.min(min,v);max=Math.max(max,v);sum+=v;if(v)nonzero++;if(y===0||y===h-1||!s.tileX&&(x===0||x===w-1))edge=Math.max(edge,v);}
 for(let y=0;y<h;y++)seam=Math.max(seam,Math.abs(p[y*w]-p[y*w+w-1]));
 if(min!==0||max<60||edge!==0||s.tileX&&seam!==0||nonzero===p.length||!nonzero)throw Error('invalid texture '+s.name);
 return {minIndex:min,maxIndex:max,nonzeroPixels:nonzero,coverage:nonzero/p.length,meanAlpha:sum/p.length*s.maxAlpha/255,edgeAlpha:edge,tileSeamIndexError:s.tileX?seam:null};
}
