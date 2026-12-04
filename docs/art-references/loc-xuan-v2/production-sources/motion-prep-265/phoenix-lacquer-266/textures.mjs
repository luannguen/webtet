// ART-08C2: lacquer-feather lookdev candidate. Procedural art, not final painted artwork.
// PNG encoder and verifier inherited from ART-04B, byte layout kept intentionally.
export const WIDTH=128,HEIGHT=256;
const clamp=x=>Math.max(0,Math.min(1,x)),byte=x=>Math.round(255*clamp(x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const rgb=(r,g,b)=>[r/255,g/255,b/255];
const TAU=2*Math.PI;
function field(u,v){
 const x=2*u-1,r=Math.abs(x),sway=.025*Math.sin(TAU*v),d=Math.abs(x-sway);
 const shaft=Math.exp(-Math.pow(d/(.027+.018*(1-v)),2));
 const barbPhase=TAU*(v*27-r*(4.4+2*v)+.24*Math.sin(TAU*(v*2+r*.4)));
 const barb=Math.pow(.5+.5*Math.cos(barbPhase),3);
 const hair=.5+.5*Math.cos(TAU*(v*61-r*10.5+.11*Math.sin(TAU*v*3)));
 const brush=.5*Math.sin(TAU*(u*8+v*3))+.3*Math.sin(TAU*(u*17-v*5))+.2*Math.sin(TAU*(u*31+v*11));
 const edge=smooth((r-.70)/.30);
 const lip=Math.exp(-Math.pow((r-.86)/.045,2));
 return {r,shaft,barb,hair,brush,edge,lip,height:.38*shaft+.08*barb+.023*hair+.024*brush+.035*lip};
}
const palettes={
 'wing-albedo':{root:rgb(106,23,25),mid:rgb(197,62,28),tip:rgb(247,164,55),gold:rgb(255,212,112),edge:rgb(118,32,19)},
 'underside-albedo':{root:rgb(128,42,24),mid:rgb(213,94,36),tip:rgb(255,182,80),gold:rgb(255,224,150),edge:rgb(155,54,25)},
 'tail-albedo':{root:rgb(112,20,24),mid:rgb(181,46,24),tip:rgb(245,148,44),gold:rgb(255,213,113),edge:rgb(99,21,20)}
};
export const MAPS=Object.freeze([...Object.keys(palettes),'body-albedo','feather-normal','feather-metalrough']);
export function pixels(name){
 if(!MAPS.includes(name))throw Error('unknown map '+name);
 const out=new Uint8Array(WIDTH*HEIGHT*3);
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
  const u=(x+.5)/WIDTH,v=(y+.5)/HEIGHT,f=field(u,v);let c;
  if(name==='feather-normal'){
   const dx=(field(Math.min(1,u+1/WIDTH),v).height-field(Math.max(0,u-1/WIDTH),v).height)*.46;
   const dy=(field(u,Math.min(1,v+1/HEIGHT)).height-field(u,Math.max(0,v-1/HEIGHT)).height)*.46;
   const n=[-dx,-dy,1],L=Math.hypot(...n);c=n.map(a=>a/L*.5+.5);
  }else if(name==='feather-metalrough'){
   c=[1,.76+.12*f.edge-.14*f.shaft-.08*f.lip+.025*f.brush,.055+.22*f.shaft+.14*f.lip+.025*f.barb];
  }else if(name==='body-albedo'){
   // Cylindrical body UV: periodic u, unlike individual feather blade UVs.
   const row=v*18,offset=.24*Math.sin(Math.PI*Math.floor(row));
   const scallop=.5+.5*Math.cos(TAU*(u*14+offset+.28*Math.sin(TAU*row)));
   const ridge=Math.pow(.5+.5*Math.cos(TAU*(row+.24*scallop)),6);
   c=mix(rgb(116,25,27),rgb(219,81,37),.4+.35*scallop+.18*Math.sin(Math.PI*v));
   c=mix(c,rgb(249,155,65),.28*ridge);
  }else{
   const p=palettes[name],t=name==='tail-albedo'?1-v:v;
   c=mix(p.root,p.mid,smooth(t/.62));
   c=mix(c,p.tip,smooth((t-.45)/.55));
   c=mix(c,p.edge,.44*f.edge*(1-.45*t));
   c=mix(c,p.gold,clamp(.63*f.shaft+.36*f.lip*smooth((t-.18)/.65)+.11*f.barb));
   c=c.map((z,k)=>z+(.017*f.brush+.009*(f.hair-.5))*(k===2?.65:1));
  }
  c.forEach((z,k)=>out[(y*WIDTH+x)*3+k]=byte(z));
 }
 return out;
}
// PNG RGB8, zlib stored blocks; deterministic and portable, lossless.
// ART-07 may recompress without changing pixels.
const u32=n=>Uint8Array.of(n>>>24,n>>>16&255,n>>>8&255,n&255);
function cat(parts){const b=new Uint8Array(parts.reduce((s,p)=>s+p.length,0));let o=0;for(const p of parts){b.set(p,o);o+=p.length;}return b;}
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc(b){let c=0xffffffff;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function chunk(name,data){const body=cat([Uint8Array.from(name,c=>c.charCodeAt(0)),data]);return cat([u32(data.length),body,u32(crc(body))]);}
function zlib(raw){let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}const parts=[Uint8Array.of(0x78,0x01)];for(let i=0;i<raw.length;i+=65535){const n=Math.min(65535,raw.length-i),m=(~n)&65535;parts.push(Uint8Array.of(i+n===raw.length?1:0,n&255,n>>>8,m&255,m>>>8),raw.subarray(i,i+n));}parts.push(u32((b<<16)|a));return cat(parts);}
export function png(name){
 const data=pixels(name),raw=new Uint8Array(HEIGHT*(1+WIDTH*3));for(let y=0;y<HEIGHT;y++)raw.set(data.subarray(y*WIDTH*3,(y+1)*WIDTH*3),y*(1+WIDTH*3)+1);
 return cat([Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',cat([u32(WIDTH),u32(HEIGHT),Uint8Array.of(8,2,0,0,0)])),chunk('IDAT',zlib(raw)),chunk('IEND',new Uint8Array())]);
}
// Independent parser for the generated stored-block PNG subset; checks CRC,
// dimensions, zlib block length, Adler checksum and decoded pixels.
export function verifyPNG(bytes,name){
 const must=(v,m)=>{if(!v)throw Error(m);},d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 must([137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v),'PNG signature');
 let o=8,idat,header=false,end=false;
 while(o<bytes.length){const n=d.getUint32(o),start=o+4,stop=start+4+n;must(stop+4<=bytes.length,'chunk bounds');const kind=String.fromCharCode(...bytes.subarray(start,start+4));must(crc(bytes.subarray(start,stop))===d.getUint32(stop),'CRC');const data=bytes.subarray(start+4,stop);
 if(kind==='IHDR'){const h=new DataView(data.buffer,data.byteOffset,data.byteLength);must(n===13&&h.getUint32(0)===WIDTH&&h.getUint32(4)===HEIGHT&&data[8]===8&&data[9]===2,'header');header=true;}
 if(kind==='IDAT'){must(!idat,'multiple IDAT');idat=data;}
 if(kind==='IEND'){must(n===0&&stop+4===bytes.length,'IEND');end=true;}o=stop+4;}
 must(header&&idat&&end&&idat[0]===0x78&&idat[1]===1,'PNG format');
 let i=2,last=false;const blocks=[];while(!last){const flag=idat[i++];must(flag===0||flag===1,'deflate block');last=flag===1;const n=idat[i]|idat[i+1]<<8,m=idat[i+2]|idat[i+3]<<8;i+=4;must((n^m)===65535&&i+n<=idat.length-4,'block length');blocks.push(idat.subarray(i,i+n));i+=n;}
 const raw=cat(blocks);must(i===idat.length-4&&raw.length===HEIGHT*(WIDTH*3+1),'raw length');let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521;}must(((b<<16)|a)>>>0===new DataView(idat.buffer,idat.byteOffset+i,4).getUint32(0),'adler');
 const expected=pixels(name),min=[255,255,255],max=[0,0,0];for(let y=0;y<HEIGHT;y++){const start=y*(WIDTH*3+1);must(raw[start]===0,'filter');for(let x=0;x<WIDTH*3;x++){const v=raw[start+1+x];must(v===expected[y*WIDTH*3+x],'pixel mismatch');const k=x%3;min[k]=Math.min(min[k],v);max[k]=Math.max(max[k],v);}}
 return {name,width:WIDTH,height:HEIGHT,bytes:bytes.length,min,max,pixelsExact:true};
}
