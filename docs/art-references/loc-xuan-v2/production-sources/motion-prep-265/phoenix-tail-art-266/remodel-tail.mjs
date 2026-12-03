// ART-02A: remodel seven existing UV-connected tail feathers without changing skeleton or baked tracks.
// glTF Y-up, -X forward; +Z corresponds to the left wing side.
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.hypot(...a),norm=a=>{const l=len(a);if(l<1e-12)throw Error('zero vector');return mul(a,1/l);};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const must=(v,m)=>{if(!v)throw Error(m);};
export function remodelTail(bytes,{lengthGain=.38,spread=.18,widthGain=.64,reweight=true}={}){
 const {g,bin}=readGLB(bytes),mesh=g.meshes.find(x=>x.name==='PhoenixMesh'),p=mesh.primitives.find(x=>g.materials[x.material].name==='M_PhoenixTailPlume'),a=p.attributes,skin=g.skins[0],dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
 must(lengthGain>=0&&lengthGain<=.65&&spread>=0&&spread<=.35&&widthGain>=.45&&widthGain<=1,'art parameters');
 function access(i){const a=g.accessors[i],v=g.bufferViews[a.bufferView],k={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],s={5121:1,5123:2,5125:4,5126:4}[a.componentType],offset=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||s*k;
  const ptr=(j,h)=>offset+j*stride+h*s;
  return {a,read:()=>Array.from({length:a.count},(_,j)=>Array.from({length:k},(_,h)=>{const o=ptr(j,h);return a.componentType===5126?dv.getFloat32(o,true):a.componentType===5123?dv.getUint16(o,true):a.componentType===5125?dv.getUint32(o,true):dv.getUint8(o);})),write:(rows)=>rows.forEach((row,j)=>row.forEach((x,h)=>{const o=ptr(j,h);if(a.componentType===5126)dv.setFloat32(o,x,true);else if(a.componentType===5123)dv.setUint16(o,x,true);else if(a.componentType===5125)dv.setUint32(o,x,true);else dv.setUint8(o,x);}))};
 }
 const P=access(a.POSITION),N=access(a.NORMAL),U=access(a.TEXCOORD_0).read(),J=access(a.JOINTS_0),W=access(a.WEIGHTS_0),orig=P.read(),oldN=N.read(),I=access(p.indices).read().flat(),parent=orig.map((_,i)=>i);
 function root(i){while(parent[i]!==i)i=parent[i];return i;}
 for(let i=0;i<I.length;i+=3){parent[root(I[i+1])]=root(I[i]);parent[root(I[i+2])]=root(I[i]);}
 const components=new Map();orig.forEach((_,i)=>{const r=root(i);if(!components.has(r))components.set(r,[]);components.get(r).push(i);});
 must(components.size===7&&[...components.values()].every(x=>x.length===51),'unexpected tail topology');
 const average=ids=>mul(ids.reduce((s,i)=>add(s,orig[i]),[0,0,0]),1/ids.length),end=(ids,v)=>average(ids.filter(i=>Math.abs(U[i][1]-v)<1e-5));
 const feathers=[...components.values()].map(ids=>({ids,base:end(ids,1),tip:end(ids,0)})).sort((a,b)=>a.tip[2]-b.tip[2]);
 const pos=orig.map(p=>p.slice()),weights=W.read(),joints=J.read(),slot=name=>{const i=skin.joints.findIndex(n=>g.nodes[n].name===name);must(i>=0,'missing '+name);return i;},body=slot('Body');
 const metrics=[];
 for(let rank=0;rank<7;rank++){
  const {ids,base,tip}=feathers[rank],fan=(rank-3)/3,tag=rank<=1?'TailR':rank>=5?'TailL':'TailC',chain=[0,1,2].map(i=>slot(tag+'_'+i));
  const rows=new Map();for(const i of ids){const key=Math.round(U[i][1]*16);if(!rows.has(key))rows.set(key,[]);rows.get(key).push(i);}
  must(rows.size===17&&[...rows.values()].every(x=>x.length===3),'unexpected UV grid');
  const raw=Array.from({length:17},(_,k)=>average(rows.get(16-k)));
  const scale=1+lengthGain*(.78+.22*(1-Math.abs(fan)));
  const centers=raw.map((c,k)=>{const t=k/16,f=smooth(t);return add(base,add(mul(sub(c,base),1+(scale-1)*f),[.13*Math.sin(2*Math.PI*t+fan*.8)*Math.sin(Math.PI*t),.06*Math.sin(2*Math.PI*t+rank*.6)*Math.sin(Math.PI*t),fan*spread*f]));});
  const lengths=a=>a.slice(1).reduce((s,p,k)=>s+len(sub(p,a[k])),0);
  for(let k=0;k<=16;k++){
   const t=k/16,idsRow=rows.get(16-k),oldCenter=raw[k],center=centers[k];
   const taper=widthGain*(.84+.16*Math.sin(Math.PI*t))*(1-.22*smooth((t-.88)/.12));
   // Keep the existing cambered blade cross-section and UV direction, narrow the blade,
   // and stagger the tip centerlines. Root shape is blended in over the first 2 rows.
   for(const id of idsRow){const w=1+(taper-1)*smooth(t/.15);pos[id]=add(center,mul(sub(orig[id],oldCenter),w));
    const z=t*2,seg=Math.min(1,Math.floor(z)),f=smooth(z-seg),anchor=1-smooth(t/.22);
    if(reweight){joints[id]=[body,chain[seg],chain[seg+1],0];weights[id]=[anchor,(1-anchor)*(1-f),(1-anchor)*f,0];}
   }
  }
  metrics.push({rank,chain:tag,originalArc:lengths(raw),newArc:lengths(centers),originalTip:tip,newTip:centers.at(-1),rootDrift:len(sub(centers[0],base))});
 }
 // Recompute smooth per-feather normals using indexed triangles; preserve original face orientation.
 const accum=pos.map(()=>[0,0,0]);let minArea=Infinity,maxWeightError=0;
 for(let i=0;i<I.length;i+=3){const [a,b,c]=I.slice(i,i+3),n=cross(sub(pos[b],pos[a]),sub(pos[c],pos[a]));minArea=Math.min(minArea,len(n)/2);for(const j of [a,b,c])accum[j]=add(accum[j],n);}
 const normals=accum.map((v,i)=>len(v)>1e-12?norm(v):oldN[i]);
 for(const w of weights){maxWeightError=Math.max(maxWeightError,Math.abs(w.reduce((s,x)=>s+x,0)-1));must(w.every(x=>x>=0),'negative skin weight');}
 must(minArea>1e-9&&maxWeightError<1e-6&&pos.flat().every(Number.isFinite),'geometry invalid');
 P.write(pos);N.write(normals);J.write(joints);W.write(weights);
 P.a.min=[0,1,2].map(k=>Math.min(...pos.map(v=>Math.fround(v[k]))));P.a.max=[0,1,2].map(k=>Math.max(...pos.map(v=>Math.fround(v[k]))));
 return {bytes:writeGLB(g,bin),metrics:{feathers:7,vertices:pos.length,triangles:I.length/3,minArea,maxWeightError,featherMetrics:metrics,animationCount:g.animations.length}};
}
