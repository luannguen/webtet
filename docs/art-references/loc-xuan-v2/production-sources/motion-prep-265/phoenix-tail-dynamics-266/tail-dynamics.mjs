import {phaseIntegral,smoother} from '../motion-reference.mjs';
// ART-08C4: additive phase-lagged local bends on existing tail rotation tracks only.
function tailOffset(t,segment,side){
 const phase=phaseIntegral([[0,.30],[.65,.45],[1.15,1.45],[2.3,1.25],[4.5,.72],[8,.52]],t,.07);
 // Preserve roof departure and initial tucked-leg clearance; C2 onset from 2.0 s.
 const gain=smoother((t-2)/1.15);
 const p=2*Math.PI*(phase-.13*(segment+1)-.065*side);
 const bend=gain*[.035,.090,.145][segment]*(Math.sin(p)+.18*Math.sin(2*p-.4));
 const sway=gain*[.018,.043,.070][segment]*Math.sin(p-1.1);
 // Bone-local X/Z rotations bend the +Y bone direction; not a twist about its longitudinal axis.
 const x=[Math.sin(bend/2),0,0,Math.cos(bend/2)],z=[0,0,Math.sin(sway/2),Math.cos(sway/2)];
 return [x[0]*z[3],-x[0]*z[2],x[3]*z[2],x[3]*z[3]];
}

export function patchTail(input){
 const must=(x,m)=>{if(!x)throw Error(m);},out=new Uint8Array(input),dv=new DataView(out.buffer),jl=dv.getUint32(12,true),bin=28+jl;
 must(dv.getUint32(0,true)===0x46546c67&&dv.getUint32(4,true)===2&&dv.getUint32(8,true)===out.length&&dv.getUint32(16,true)===0x4e4f534a&&dv.getUint32(24+jl,true)===0x004e4942&&bin+dv.getUint32(20+jl,true)===out.length,"GLB layout");
 const g=JSON.parse(String.fromCharCode(...out.subarray(20,20+jl))),clip=g.animations.find(a=>a.name==="Phoenix_Takeoff_Full_Candidate");
 must(clip?.channels.length===34,"clip");
 const ranges=[],stats=[],dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),angle=(a,b)=>2*Math.acos(Math.min(1,Math.abs(dot(a,b)/(Math.hypot(...a)*Math.hypot(...b)))));
 const quat=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))];
 function accessor(id,type,n){const a=g.accessors[id],v=g.bufferViews[a.bufferView],offset=bin+(v.byteOffset||0)+(a.byteOffset||0);must(a.type===type&&a.componentType===5126&&v.buffer===0&&!a.sparse&&!v.byteStride&&offset+a.count*n*4<=bin+(v.byteOffset||0)+v.byteLength&&offset+a.count*n*4<=out.length,"accessor");return {offset,count:a.count};}
 for(const ch of clip.channels){
  const name=g.nodes[ch.target.node].name,match=/^Tail([LCR])_([012])$/.exec(name);if(!match||ch.target.path!=="rotation")continue;
  const s=clip.samplers[ch.sampler],a=accessor(s.output,"VEC4",4),t=accessor(s.input,"SCALAR",1);
  must(a.count===1921&&a.count===t.count&&s.interpolation==="LINEAR"&&g.animations.flatMap(c=>c.channels.map(h=>c.samplers[h.sampler].output)).filter(i=>i===s.output).length===1,"tail track");
  must(!g.accessors.some((acc,i)=>i!==s.output&&acc.bufferView===g.accessors[s.output].bufferView),"shared view");
  const segment=Number(match[2]),side={L:-1,C:0,R:1}[match[1]];
  let previous=null,keys=0,maxDelta=0,maxStep=0;
  for(let i=0;i<a.count;i++){
   const time=dv.getFloat32(t.offset+4*i,true),at=a.offset+16*i,q=Array.from({length:4},(_,j)=>dv.getFloat32(at+4*j,true));
   let next=q;
   if(time>2){
    next=quat(q,tailOffset(time,segment,side));const n=Math.hypot(...next);next=next.map(v=>v/n);
    if(previous&&dot(previous,next)<0)next=next.map(v=>-v);
    for(let j=0;j<4;j++)dv.setFloat32(at+4*j,next[j],true);
    next=Array.from({length:4},(_,j)=>dv.getFloat32(at+4*j,true));maxDelta=Math.max(maxDelta,angle(q,next));keys++;
   }
   if(previous)maxStep=Math.max(maxStep,angle(previous,next));must(Math.abs(Math.hypot(...next)-1)<1e-6,"quat norm");previous=next;
  }
  let first=0;while(first<t.count&&dv.getFloat32(t.offset+first*4,true)<=2)first++;
  ranges.push([a.offset+first*16,a.offset+a.count*16]);
  must(maxDelta<.20&&maxStep<.20,"rotation bounds");stats.push({bone:name,editedKeys:keys,maxDeltaRad:maxDelta,maxStepRad:maxStep});
 }
 must(stats.length===9&&new Set(stats.map(s=>s.bone)).size===9,"nine tail tracks");
 let changedBytes=0;for(let i=0;i<out.length;i++)if(out[i]!==input[i]){must(ranges.some(([a,b])=>i>=a&&i<b),"protected byte changed");changedBytes++;}
 must(changedBytes>0,"empty patch");
 // Added correction repeats exactly by phase in the ambient wrap interval; existing base track seam is untouched.
 const start=8-2/(.52+Math.sqrt(.52*.52+2*(.20/3.5))); // solve integral back from 8 for one cycle
 let maxOffsetSeam=0;
 for(let j=0;j<3;j++)for(let side=-1;side<=1;side++)maxOffsetSeam=Math.max(maxOffsetSeam,angle(tailOffset(start,j,side),tailOffset(8,j,side)));
 must(maxOffsetSeam<1e-6,"added phase seam");
 return {bytes:out,report:{status:"TAIL_ROTATION_CANDIDATE_BINARY_VERIFIED_BROWSER_PENDING",inputBytes:input.length,outputBytes:out.length,changedBytes,tracks:stats,protectedBytesExact:true,pre2sExact:true,ambientOffsetSeamRad:maxOffsetSeam,gate:"HOLD"}};
}
