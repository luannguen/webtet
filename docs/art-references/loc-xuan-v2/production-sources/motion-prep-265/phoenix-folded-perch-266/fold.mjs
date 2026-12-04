// ART-14E3: actual folded wing animation candidate; preserve all post-release motion.
import {readGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
export function foldPerch(input,strength=1){
 const must=(v,m)=>{if(!v)throw Error(m)},dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 must(Number.isFinite(strength)&&strength>0&&strength<=1,'strength');
 const norm=q=>q.map(x=>x/Math.hypot(...q)),inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))];
 const yaw=a=>[0,Math.sin(a/2),0,Math.cos(a/2)],angle=(a,b)=>2*Math.acos(Math.min(1,Math.abs(dot(norm(a),norm(b)))));
 const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*x*(10+x*(-15+6*x))};
 const {g}=readGLB(input),bytes=new Uint8Array(input),dv=new DataView(bytes.buffer),base=28+dv.getUint32(12,true);
 const clip=g.animations.find(a=>a.name==='Phoenix_Takeoff_Full_Candidate'),names=new Map(g.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 must(clip?.channels.length===34,'clip');g.nodes.forEach((n,i)=>n.children?.forEach(c=>parents.set(c,i)));
 const track=new Map(clip.channels.map(c=>[c.target.node+':'+c.target.path,clip.samplers[c.sampler]]));
 function access(id,type,n){const a=g.accessors[id],v=g.bufferViews[a.bufferView],offset=base+(v.byteOffset??0)+(a.byteOffset??0);must(a.type===type&&a.componentType===5126&&v.buffer===0&&!a.sparse&&!v.byteStride&&offset+a.count*n*4<=base+(v.byteOffset??0)+v.byteLength&&offset+a.count*n*4<=bytes.length,'accessor');return {id,offset,count:a.count,n};}
 const read=(a,i)=>Array.from({length:a.n},(_,j)=>dv.getFloat32(a.offset+4*(i*a.n+j),true));
 const tracks=new Map(),ranges=[],stats=[];
 for(const side of ['L','R'])for(const part of ['WingUpper','WingFore','WingTip']){
  const name=part+'.'+side,id=names.get(name),s=track.get(id+':rotation'),a=access(s.output,'VEC4',4),t=access(s.input,'SCALAR',1);
  must(s.interpolation==='LINEAR'&&a.count===1921&&a.count===t.count&&g.animations.flatMap(c=>c.channels.map(h=>c.samplers[h.sampler].output)).filter(x=>x===s.output).length===1&&!g.accessors.some((v,i)=>i!==s.output&&v.bufferView===g.accessors[s.output].bufferView),'shared wing track');
  const firstUnchanged=Array.from({length:t.count},(_,i)=>read(t,i)[0]).findIndex(x=>x>=1.40);
  ranges.push([a.offset,a.offset+16*firstUnchanged]);tracks.set(id,{a,t,name,firstUnchanged});
 }
 function local(id,i){const s=track.get(id+':rotation');return s?norm(read(access(s.output,'VEC4',4),i)):norm(g.nodes[id].rotation??[0,0,0,1]);}
 function oldGlobal(id,i){if(id===undefined)return [0,0,0,1];return norm(mul(oldGlobal(parents.get(id),i),local(id,i)));}
 // Each joint gets a world-oriented yaw target relative to its old global frame.
 // Recover local rotations from the desired parent frame so yaw does not accumulate.
 for(const side of ['L','R']){
  const ids=['WingUpper','WingFore','WingTip'].map(p=>names.get(p+'.'+side)),sign=side==='L'?1:-1;
  for(let i=0;i<tracks.get(ids[0]).firstUnchanged;i++){
   const t=read(tracks.get(ids[0]).t,i)[0],gain=1-smooth((t-.60)/.80);
   const baseParent=oldGlobal(parents.get(ids[0]),i),old=ids.map(id=>oldGlobal(id,i)),desired=old.map((q,j)=>norm(mul(yaw(sign*strength*gain*[.30,.48,.58][j]),q)));
   for(let j=0;j<ids.length;j++){const a=tracks.get(ids[j]).a,q=norm(mul(inv(j?desired[j-1]:baseParent),desired[j])),before=read(a,i);const next=dot(q,before)<0?q.map(x=>-x):q;for(let k=0;k<4;k++)dv.setFloat32(a.offset+16*i+4*k,next[k],true);}
  }
 }
 const inputView=new DataView(input.buffer,input.byteOffset,input.byteLength);
 for(const {name,a,firstUnchanged} of tracks.values()){
  let maxStep=0,maxDelta=0,previous=null;
  for(let i=0;i<a.count;i++){const q=read(a,i),old=Array.from({length:4},(_,j)=>inputView.getFloat32(a.offset+16*i+4*j,true));must(Math.abs(Math.hypot(...q)-1)<1e-6,'quat norm');maxDelta=Math.max(maxDelta,angle(q,old));if(previous)maxStep=Math.max(maxStep,angle(q,previous));previous=q;}
  must(maxStep<.20&&maxDelta<.65,'rotation limits');stats.push({bone:name,modifiedKeyRange:[0,firstUnchanged-1],maxStep,maxDelta});
 }
 let changed=0;for(let i=0;i<bytes.length;i++)if(bytes[i]!==input[i]){must(ranges.some(([a,b])=>i>=a&&i<b),'protected byte drift');changed++;}
 must(changed>0,'no patch');readGLB(bytes);
 return {bytes,report:{status:'FOLDED_PERCH_MOTION_CANDIDATE',strength,tracks:stats,changedBytes:changed,protectedBytesExact:true,unchangedFromSec:1.4,bytes:bytes.length,gate:'HOLD'}};
}
