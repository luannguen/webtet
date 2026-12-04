// ART-04B: deterministic UV-space technical texture candidates, no external dependencies.
// Pixel colors are sRGB for albedo, linear bytes for normal and metallic/roughness.
export const WIDTH=128,HEIGHT=256;
const clamp=x=>Math.max(0,Math.min(1,x)),byte=x=>Math.round(255*clamp(x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const hash=(x,y)=>{let n=Math.imul(x+31,374761393)^Math.imul(y+71,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
function field(u,v){
 const x=u*2-1,r=Math.abs(x),rib=Math.exp(-r*r*310);
 const stripe=.5+.5*Math.sin(2*Math.PI*(v*34-r*6+.22*Math.sin(v*13+r*3)));
 const fine=.5+.5*Math.sin(2*Math.PI*(v*77-r*10));
 const grain=hash(Math.floor(u*WIDTH),Math.floor(v*HEIGHT));
 const edge=smooth((r-.68)/.32);
 return {rib,stripe,fine,grain,edge,r,height:.55*rib+.12*stripe*(1-r*.55)+.045*fine+.025*grain};
}
const palettes={
 'wing-albedo':[[.43,.105,.035],[.94,.56,.16],[1,.83,.40]],
 'underside-albedo':[[.49,.13,.055],[.97,.60,.24],[1,.88,.57]],
 'tail-albedo':[[.36,.075,.025],[.89,.42,.11],[1,.76,.29]],
 'body-albedo':[[.38,.09,.035],[.82,.38,.10],[.96,.68,.28]]
};
export const MAPS=Object.freeze([...Object.keys(palettes),'feather-normal','feather-metalrough']);
export function pixels(name){
 if(!MAPS.includes(name))throw Error('unknown map '+name);
 const out=new Uint8Array(WIDTH*HEIGHT*3);
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
  const u=(x+.5)/WIDTH,v=(y+.5)/HEIGHT,f=field(u,v);let c;
  if(name==='feather-normal'){
   // Central finite differences on the same height field, in UV space.
   const dx=(field(Math.min(1,u+1/WIDTH),v).height-field(Math.max(0,u-1/WIDTH),v).height)*.65;
   const dy=(field(u,Math.min(1,v+1/HEIGHT)).height-field(u,Math.max(0,v-1/HEIGHT)).height)*.65;
   const n=[-dx,-dy,1],L=Math.hypot(...n);c=n.map(a=>a/L*.5+.5);
  }else if(name==='feather-metalrough'){
   // R unused/white, G roughness, B metallic. No gamma encoding.
   c=[1,.70+.16*f.edge-.085*f.rib+.035*(f.grain-.5),.12+.11*f.rib+.025*f.stripe];
  }else{
   const [dark,mid,light]=palettes[name],band=.52+.22*Math.sin(Math.PI*v)-.18*f.edge+.10*f.stripe;
   c=mix(dark,mid,clamp(band));
   c=mix(c,light,clamp(.33*f.rib+.12*f.stripe+.06*f.fine));
   c=c.map(z=>z+(.045*(f.grain-.5))*(1-f.rib));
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
