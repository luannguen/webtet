// PREP-18: unified takeoff clip using existing skin and PREP-17 leg IK.
// All angles are candidate artistic calibration, not flight physics.
import {add,sub,mul,dot,len,norm,cross,smoother,phaseIntegral,wingStroke} from '../motion-reference.mjs';
import {RELEASE} from '../phoenix-takeoff-265/takeoff-reference.mjs';
import {readGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
import {bake,verify,setup,pose} from '../phoenix-ik-265/bake-leg-clip.mjs';
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))];
const rot=(q,p)=>qm(qm(q,[...p,0]),inv(q)).slice(0,3);
const axis=(a,t)=>[...mul(a,Math.sin(t/2)),Math.cos(t/2)],Z=t=>axis([0,0,1],t),Y=t=>axis([0,1,0],t),X=t=>axis([1,0,0],t);
const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
function fromTo(a,b){a=norm(a);b=norm(b);const d=dot(a,b);if(d<-.999999)return [...norm(cross(a,Math.abs(a[2])<.9?[0,0,1]:[0,1,0])),0];return norm([...cross(a,b),1+d]);}
function quat(m){const a=m[0],b=m[5],c=m[10],tr=a+b+c;let x,y,z,w,s;
 if(tr>0){s=Math.sqrt(tr+1)*2;w=s/4;x=(m[6]-m[9])/s;y=(m[8]-m[2])/s;z=(m[1]-m[4])/s;}
 else if(a>b&&a>c){s=Math.sqrt(1+a-b-c)*2;w=(m[6]-m[9])/s;x=s/4;y=(m[4]+m[1])/s;z=(m[8]+m[2])/s;}
 else if(b>c){s=Math.sqrt(1+b-a-c)*2;w=(m[8]-m[2])/s;x=(m[4]+m[1])/s;y=s/4;z=(m[9]+m[6])/s;}
 else{s=Math.sqrt(1+c-a-b)*2;w=(m[1]-m[4])/s;x=(m[8]+m[2])/s;y=(m[9]+m[6])/s;z=s/4;}return norm([x,y,z,w]);}
function reader(g,bin){
 const dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
 return i=>{const a=g.accessors[i],v=g.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],s={5121:1,5123:2,5125:4,5126:4}[a.componentType],o=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||n*s;
 return Array.from({length:a.count},(_,j)=>Array.from({length:n},(_,k)=>{const p=o+j*stride+k*s;return a.componentType===5126?dv.getFloat32(p,true):a.componentType===5125?dv.getUint32(p,true):a.componentType===5123?dv.getUint16(p,true):dv.getUint8(p);}));};
}
export function prepare(bytes,rest){
 const {g,bin}=readGLB(bytes),read=reader(g,bin),rig=setup(g,rest),bind=new Map(),parents=new Map(),names=new Map(g.nodes.map((n,i)=>[n.name,i]));
 g.nodes.forEach((n,i)=>n.children?.forEach(c=>parents.set(c,i)));
 for(const s of g.skins){const matrices=read(s.inverseBindMatrices);s.joints.forEach((id,i)=>{const m=matrices[i],q=inv(quat(m)),p=mul(rot(q,m.slice(12,15)),-1);bind.set(id,{m,q,p});});}
 const lookup=n=>{const id=names.get(n);if(!bind.has(id))throw Error('missing '+n);return id;};
 const wings=['L','R'].map(tag=>['WingUpper','WingFore','WingTip'].map(n=>lookup(n+'.'+tag)));
 const tails=['TailL','TailC','TailR'].map(n=>[0,1,2].map(i=>lookup(n+'_'+i)));
 const head=[lookup('Neck'),lookup('Head')];
 return {g,bin,read,rig,bind,parents,wings,tails,head};
}
export function addUpper(ctx,t,q,options={}){
 const {rig,bind,wings,tails,head}=ctx;
 const delay=options.wingDelay??0,foldRaise=options.foldRaise??0,perchTail=options.perchTail??0;
 if(![[delay,.65],[foldRaise,.7],[perchTail,.9]].every(([v,max])=>Number.isFinite(v)&&v>=0&&v<=max))throw Error('perch pose range');
 const fold=1-smoother((t-.32-delay)/.67),power=smoother((t-.32-delay)/.85),phase=phaseIntegral([[0,.30],[.65,.45],[1.15,1.45],[2.3,1.25],[4.5,.72],[8,.52]],t,.07);
 const lift=1-smoother((t-RELEASE)/1.7);
 // PREP-19: smooth temporary tail pitch correction, not a scene collision solver.
 const bias=options.tailClearanceRad??0;
 if(!Number.isFinite(bias)||bias<0||bias>.5)throw Error('tail clearance range');
 const clearance=perchTail*(1-smoother((t-RELEASE)/1.3))+bias*smoother((t-1.8)/.65)*(1-smoother((t-3.35)/.95));
 function chain(ids,desired){let parentQ=rig.bodyQ;ids.forEach((id,i)=>{const global=desired(id,i);q.set(id,{rotation:norm(qm(inv(parentQ),global))});parentQ=global;});}
 wings.forEach((ids,j)=>{const side=j===0?1:-1;chain(ids,(id,i)=>{
  const b=bind.get(id),d=rot(b.q,[0,1,0]),p=phase-i*.075-j*.035,stroke=wingStroke(p);
  const flight=rot(qm(X(-side*(.42+.10*i)*power*stroke),Y(side*(.13+.13*i)*power*Math.sin(2*Math.PI*(p-.65)))),d);
  const folded=norm([[.80,-.30+foldRaise,side*.28],[.89,-.33+foldRaise,side*.13],[.91,-.30+foldRaise,side*.08]][i]);
  const target=norm(mix(flight,folded,fold));return norm(qm(fromTo(d,target),b.q));
 });});
 tails.forEach((ids,j)=>chain(ids,(id,i)=>{const b=bind.get(id),angle=(1.12+.08*i)*lift+clearance+power*(1-lift)*(.10+.045*i)*Math.sin(2*Math.PI*(phase-.14*i-.11*j));return norm(qm(Z(angle),qm(Y((j-1)*.045*power*Math.sin(2*Math.PI*(phase-.12*i))),b.q)));}));
 chain(head,(id,i)=>{const b=bind.get(id),angle=.10*(1-smoother((t-.65)/.8))*(i?-.5:1)+power*.045*Math.sin(2*Math.PI*(phase-.12*i));return norm(qm(Z(angle),b.q));});
 return {fold,phase};
}
export function fullBake(bytes,rest,options={}){
 const ctx=prepare(bytes,rest);
 return bake(bytes,rest,{departureLift:options.departureLift,liftRamp:options.liftRamp,tuckEnd:options.tuckEnd,ankleLift:options.ankleLift,ankleRamp:options.ankleRamp,fps:options.fps,name:'Phoenix_Takeoff_Full_Candidate',extra:(_g,_rig,t,q)=>addUpper(ctx,t,q,options)});
}
// Actual skin vertices against a synthetic horizontal roof plane. No triangle-triangle or real scene collision claim.
export function audit(bytes,rest,{keyStride=4,substeps=1,onPose=null,timeRange=null}={}){
 if(!Number.isInteger(keyStride)||keyStride<1||![1,2].includes(substeps)||keyStride>1&&substeps>1)throw Error('audit sampling options');
 const c=prepare(bytes,rest),{g,read,rig,bind,parents}=c,clip=g.animations.at(-1),times=read(clip.samplers[0].input).flat(),tracks=new Map();
 for(const ch of clip.channels){const s=clip.samplers[ch.sampler];tracks.set(ch.target.node+':'+ch.target.path,read(s.output));}
 const ok=(x,s)=>{if(!x)throw Error(s);};
 ok(clip.name==='Phoenix_Takeoff_Full_Candidate','clip name');ok(clip.channels.length===34,'expected 34 tracks');
 let maxQuatNormError=0,maxAngleStep=0;for(const [k,tr] of tracks)if(k.endsWith(':rotation'))for(let i=0;i<tr.length;i++){maxQuatNormError=Math.max(maxQuatNormError,Math.abs(len(tr[i])-1));if(i)maxAngleStep=Math.max(maxAngleStep,2*Math.acos(Math.min(1,Math.abs(dot(norm(tr[i]),norm(tr[i-1]))))));}
 const groups=[];for(const node of g.nodes){if(node.mesh===undefined||node.skin===undefined)continue;const skin=g.skins[node.skin];for(const [i,p] of g.meshes[node.mesh].primitives.entries()){const a=p.attributes,P=read(a.POSITION),J=read(a.JOINTS_0),W=read(a.WEIGHTS_0),idx=[...new Set(read(p.indices).flat())];groups.push({name:g.meshes[node.mesh].name+':'+i,skin,vertices:idx.map(j=>({p:P[j],j:J[j],w:W[j]}))});}}
 function sampleTrack(id,path,i,fallback){const tr=tracks.get(id+':'+path);if(!tr)return fallback;const j=Math.floor(i),u=i-j,a=tr[j];if(!u)return a;let b=tr[j+1];if(path==='rotation'){let d=dot(norm(a),norm(b));if(d<0){b=mul(b,-1);d=-d;}d=Math.min(1,d);if(d>.9995)return norm(mix(a,b,u));const th=Math.acos(d);return add(mul(a,Math.sin((1-u)*th)/Math.sin(th)),mul(b,Math.sin(u*th)/Math.sin(th)));}return mix(a,b,u);}
 function fkAt(i){const cache=new Map();function fk(id){if(cache.has(id))return cache.get(id);const n=g.nodes[id],parent=parents.get(id),a=parent===undefined?{p:[0,0,0],q:[0,0,0,1]}:fk(parent),p=sampleTrack(id,'translation',i,n.translation||[0,0,0]),q=norm(sampleTrack(id,'rotation',i,n.rotation||[0,0,0,1]));const out={p:add(a.p,rot(a.q,p)),q:qm(a.q,q)};cache.set(id,out);return out;}return fk;}
 function skinPoints(i){const fk=fkAt(i);return groups.map(group=>{const xforms=group.skin.joints.map(id=>{const f=fk(id),b=bind.get(id),q=qm(f.q,inv(b.q));return {q,p:sub(f.p,rot(q,b.p))};});return {name:group.name,points:group.vertices.map(v=>{let p=[0,0,0],sum=0;for(let k=0;k<4;k++){const w=v.w[k];if(w===0)continue;const x=xforms[v.j[k]];p=add(p,mul(add(rot(x.q,v.p),x.p),w));sum+=w;}return mul(p,1/sum);})};});}
 if(timeRange!==null&&(!Array.isArray(timeRange)||timeRange.length!==2||!timeRange.every(Number.isFinite)||timeRange[0]<0||timeRange[0]>timeRange[1]||timeRange[1]>times.at(-1)))throw Error('audit time range');
 const initial=skinPoints(0),plane=Math.min(...initial.filter(x=>x.name.startsWith('Phoenix_ProceduralLegs')).flatMap(x=>x.points.map(p=>p[1])));
 if(onPose!==null&&typeof onPose!=='function')throw Error('onPose');
 const byGroup={},samples=[];let maxBelow=0,roofHitSamples=0,fullPlaneHitSamples=0,tailMinClearance=Infinity;
 for(let i=0;i<=times.length-1;i+=keyStride/substeps){const j=Math.floor(i),u=i-j,t=u?times[j]+u*(times[j+1]-times[j]):times[j],groups=(!timeRange||t>=timeRange[0]-1e-7&&t<=timeRange[1]+1e-7)?skinPoints(i):null;if(!groups)continue;if(onPose)onPose(t,groups);let hits=0,planeHits=0,minY=Infinity;
  for(const g of groups){const r=byGroup[g.name]??={minY:Infinity,maxRoofVerticesBelow:0};let n=0;
   for(const p of g.points){if(g.name==='PhoenixMesh:1'&&p[0]>=-.45&&p[0]<=.85&&Math.abs(p[2])<=.45)tailMinClearance=Math.min(tailMinClearance,p[1]-plane);minY=Math.min(minY,p[1]);r.minY=Math.min(r.minY,p[1]);if(p[1]<plane-.003){planeHits++;if(p[0]>=-.45&&p[0]<=.85&&Math.abs(p[2])<=.45){hits++;n++;maxBelow=Math.max(maxBelow,plane-p[1]);}}}r.maxRoofVerticesBelow=Math.max(r.maxRoofVerticesBelow,n);
  }if(hits)roofHitSamples++;if(planeHits)fullPlaneHitSamples++;samples.push({t,hits,planeHits,minY});
 }
 ok(maxQuatNormError<1e-6&&maxAngleStep<.2,'rotation discontinuity');
 return {status:roofHitSamples?'PROXY_ROOF_COLLISION_OPEN':'PROXY_VERTEX_CLEARANCE_PASS',clip:clip.name,channels:clip.channels.length,keyframes:times.length,maxQuatNormError,maxAngleStep,roofProxy:{planeY:plane,x:[-.45,.85],z:[-.45,.45],tolerance:.003},surfaceSamples:samples.length,keyStride,substeps,tailMinClearance:Number.isFinite(tailMinClearance)?tailMinClearance:null,roofHitSamples,fullPlaneHitSamples,maxBelow,byGroup,samples:samples.filter((x,i)=>i%15===0||i===samples.length-1),scope:'Actual indexed skin vertices, rigid quaternion FK and normalized weights, tiny node scale ignored; sampled decoded keys and optional slerp midpoints. Proxy only, not actual pavilion, triangle intersection, self collision or visual approval.'};
}
