// ART-14E4: prelaunch head/neck anticipation on the folded-perch GLB.
// Model forward is -X, up +Y; positive Z pitch dips the forward gaze.
// No root, feet, wings, tail, material, geometry or post-anticipation modifications.
export function anticipate(input){
 const must=(x,m)=>{if(!x)throw Error(m)};
 const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const norm=q=>q.map(x=>x/Math.hypot(...q));
 const inv=q=>[-q[0],-q[1],-q[2],q[3]];
 const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))];
 const pitch=a=>[0,0,Math.sin(a/2),Math.cos(a/2)];
 const angle=(a,b)=>2*Math.acos(Math.min(1,Math.abs(dot(norm(a),norm(b)))));
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(10+x*(-15+6*x))};
 const pulse=(t,a,b,c,d)=>smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)));
 const bytes=new Uint8Array(input),dv=new DataView(bytes.buffer);
 must(dv.getUint32(0,true)===0x46546c67&&dv.getUint32(4,true)===2&&dv.getUint32(8,true)===bytes.length,'GLB header');
 const len=dv.getUint32(12,true),base=28+len;
 must(dv.getUint32(16,true)===0x4e4f534a&&dv.getUint32(base-4,true)===0x004e4942&&base+dv.getUint32(base-8,true)===bytes.length,'chunks');
 let json='';for(let p=20;p<20+len;p+=8192)json+=String.fromCharCode(...bytes.subarray(p,Math.min(p+8192,20+len)));
 const g=JSON.parse(json),clip=g.animations.find(x=>x.name==='Phoenix_Takeoff_Full_Candidate');
 must(clip?.channels.length===34,'clip');
 const names=new Map(g.nodes.map((n,i)=>[n.name,i])),parents=new Map();
 g.nodes.forEach((n,i)=>n.children?.forEach(c=>parents.set(c,i)));
 const tracks=new Map(clip.channels.map(c=>[c.target.node+':'+c.target.path,clip.samplers[c.sampler]]));
 function access(id,type,n){const a=g.accessors[id],b=g.bufferViews[a.bufferView],offset=base+(a.byteOffset??0)+(b.byteOffset??0);must(a.type===type&&a.componentType===5126&&!a.sparse&&!b.byteStride&&b.buffer===0&&offset+a.count*n*4<=base+(b.byteOffset??0)+b.byteLength&&offset+a.count*n*4<=bytes.length,'accessor');return {offset,count:a.count,n};}
 const read=(a,i)=>Array.from({length:a.n},(_,k)=>dv.getFloat32(a.offset+4*(i*a.n+k),true));
 const ids=['Neck','Head'].map(n=>names.get(n));must(parents.get(ids[1])===ids[0],'head chain');
 const selected=ids.map(id=>{const s=tracks.get(id+':rotation'),a=access(s.output,'VEC4',4),t=access(s.input,'SCALAR',1);must(s.interpolation==='LINEAR'&&a.count===1921&&a.count===t.count&&g.animations.flatMap(c=>c.channels.map(h=>c.samplers[h.sampler].output)).filter(x=>x===s.output).length===1&&!g.accessors.some((v,i)=>i!==s.output&&v.bufferView===g.accessors[s.output].bufferView),'shared output');return {a,t};});
 must(tracks.get(ids[0]+':rotation').input===tracks.get(ids[1]+':rotation').input,'shared timeline');
 const local=(id,i)=>{const s=tracks.get(id+':rotation');return norm(s?read(access(s.output,'VEC4',4),i):g.nodes[id].rotation??[0,0,0,1]);};
 const global=(id,i)=>id===undefined?[0,0,0,1]:norm(mul(global(parents.get(id),i),local(id,i)));
 const samples=[],ranges=selected.map(({a})=>[a.offset,a.offset]);
 for(let i=0;i<selected[0].t.count;i++){
  const t=read(selected[0].t,i)[0];if(t>=1.38)break;
  const dip=pulse(t,.06,.38,.44,.76),lift=pulse(t,.59,.94,1.04,1.38);
  const neck=.105*dip-.115*lift,head=.165*dip-.19*lift;
  if(dip===0&&lift===0)continue;
  const parent=global(parents.get(ids[0]),i),old=ids.map(id=>global(id,i));
  const desired=[norm(mul(pitch(neck),old[0])),norm(mul(pitch(head),old[1]))];
  for(let k=0;k<2;k++){const a=selected[k].a,before=read(a,i);let q=norm(mul(inv(k?desired[0]:parent),desired[k]));if(dot(q,before)<0)q=q.map(x=>-x);for(let j=0;j<4;j++)dv.setFloat32(a.offset+16*i+4*j,q[j],true);ranges[k][1]=a.offset+16*(i+1);}
  if([91,228].includes(i))samples.push({t,neckPitchRad:neck,headPitchRad:head});
 }
 const original=new DataView(input.buffer,input.byteOffset,input.byteLength);
 const stats=selected.map(({a},k)=>{let maxStep=0,maxDelta=0,prior=null;for(let i=0;i<a.count;i++){const q=read(a,i),old=Array.from({length:4},(_,j)=>original.getFloat32(a.offset+16*i+4*j,true));must(Math.abs(Math.hypot(...q)-1)<1e-6,'quaternion norm');if(prior)maxStep=Math.max(maxStep,angle(prior,q));maxDelta=Math.max(maxDelta,angle(old,q));prior=q;}must(maxStep<.15&&maxDelta<.21&&maxDelta>.05,'motion limits');return {bone:g.nodes[ids[k]].name,maxStepRad:maxStep,maxLocalDeltaRad:maxDelta};});
 let changedBytes=0;for(let i=0;i<bytes.length;i++)if(bytes[i]!==input[i]){must(ranges.some(([a,b])=>i>=a&&i<b),'protected byte drift');changedBytes++;}
 must(changedBytes>0,'no motion');
 return {bytes,report:{status:'PRELAUNCH_ANTICIPATION_CANDIDATE',changedBytes,bytes:bytes.length,protectedBytesExact:true,unchangedFromSec:1.38,tracks:stats,samples,gate:'HOLD'}};
}
