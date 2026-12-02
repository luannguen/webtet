// PREP-17: model-calibrated two-link IK; separate candidate clip, not final takeoff.
import {rootAt,RELEASE,TUCK_END,INTRO_END} from '../phoenix-takeoff-265/takeoff-reference.mjs';
import {hermite,smoother,add,sub,mul,dot,len,norm,cross} from '../motion-reference.mjs';
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))];
const rot=(q,p)=>qm(qm(q,[...p,0]),inv(q)).slice(0,3);
const zq=a=>[0,0,Math.sin(a/2),Math.cos(a/2)];
function fromTo(a,b){a=norm(a);b=norm(b);const d=dot(a,b);if(d<-.999999)return [...norm(cross(a,Math.abs(a[2])<.9?[0,0,1]:[0,1,0])),0];return norm([...cross(a,b),1+d]);}
export function setup(g,rest){
 const map=new Map(rest.joints.map(j=>[j.name,j])),body=g.nodes.findIndex(n=>n.name==='Body'),root=g.nodes.findIndex(n=>n.name==='Root'),first=map.get('LegUpper.R');
 if(body<0||root<0||g.nodes[root].rotation||g.nodes[root].scale)throw Error('unexpected rig');
 const bodyQ=inv(norm(g.nodes[first.node].rotation)),bodyP=sub(first.p,rot(bodyQ,g.nodes[first.node].translation));
 const legs=['R','L'].map(tag=>{const [h,k,f]=['LegUpper','LegLower','Foot'].map(n=>map.get(n+'.'+tag)),a=sub(k.p,h.p),b=sub(f.p,k.p);return {h,k,f,a,b,A:len(a),B:len(b),toes:[1,2,3,4].map(i=>map.get('Toe'+i+'.'+tag))};});
 return {body,root,bodyQ,bodyP,legs};
}
function rootModel(t){const r=rootAt(t);return {p:[-r.p[0],r.p[1]-.655,-r.p[2]],v:[-r.v[0],r.v[1],-r.v[2]]};}
export function pose(rig,t,options={}){
 const root=rootModel(t),rel=rootModel(RELEASE),q=new Map(),expected=[];
 // PREP-20B: post-release lift only; zero offset and derivative at foot release.
 const departureLift=options.departureLift??0;
 if(!Number.isFinite(departureLift)||departureLift<0||departureLift>.85)throw Error('departureLift range');
 const liftRamp=options.liftRamp??.65;
 if(!Number.isFinite(liftRamp)||liftRamp<.20||liftRamp>.8)throw Error('liftRamp range');
 root.p[1]+=departureLift*smoother((t-RELEASE)/liftRamp)*(1-smoother((t-3.4)/1.1));
 q.set(rig.root,{translation:root.p});q.set(rig.body,{rotation:rig.bodyQ,translation:rig.bodyP});
 for(const l of rig.legs){
  const {h,k,f,a,b,A,B,toes}=l,hip=add(h.p,root.p),end=add(h.p,[.18,-.26,0]);
  const tuckEnd=options.tuckEnd??TUCK_END;
  if(!Number.isFinite(tuckEnd)||tuckEnd<RELEASE+.25||tuckEnd>TUCK_END)throw Error('tuckEnd range');
  const local=t<=RELEASE?sub(f.p,root.p):t<tuckEnd?hermite(sub(f.p,rel.p),end,mul(rel.v,-1),[0,0,0],tuckEnd-RELEASE,t-RELEASE).p:end.slice();
  // PREP-20D: transient ankle lift with zero velocity and acceleration at both ends.
  const clearance=options.ankleLift??0,ramp=options.ankleRamp??.15;
  if(!Number.isFinite(clearance)||clearance<0||clearance>.25||!Number.isFinite(ramp)||ramp<.10||ramp>.25)throw Error('ankle clearance range');
  local[1]+=clearance*smoother((t-RELEASE)/ramp)*(1-smoother((t-RELEASE-ramp)/.25));
  const foot=add(root.p,local),delta=sub(foot,hip),r=len(delta),u=norm(delta);
  if(r>=A+B||r<=Math.abs(A-B))throw Error('unreachable '+t+' '+r);
  const pole=[-1,0,0],bend=norm(sub(pole,mul(u,dot(pole,u)))),along=(A*A-B*B+r*r)/(2*r);
  const knee=add(hip,add(mul(u,along),mul(bend,Math.sqrt(A*A-along*along))));
  const hq=fromTo(a,sub(knee,hip)),kq=fromTo(b,sub(foot,knee)),fold=smoother((t-RELEASE)/(tuckEnd-RELEASE)),fq=zq(.65*fold);
  q.set(h.node,{rotation:qm(inv(rig.bodyQ),hq)});q.set(k.node,{rotation:qm(inv(hq),kq)});q.set(f.node,{rotation:qm(inv(kq),fq)});
  toes.forEach((toe,i)=>q.set(toe.node,{rotation:zq((i===3?-1:1)*.46*fold)}));
  expected.push({hip,knee,foot,fq,margin:A+B-r});
 }return {q,expected};
}
export function bake(bytes,rest,options={}){
 const fps=options.fps??120;
 if(![120,240].includes(fps))throw Error('bake fps');
 const {g,bin}=readGLB(bytes),rig=setup(g,rest),frames=INTRO_END*fps+1,times=Float32Array.from({length:frames},(_,i)=>i/fps),tracks=new Map();
 let minimumReachMargin=Infinity;
 for(const t of times){const p=pose(rig,t,options);if(options.extra)options.extra(g,rig,t,p.q);for(const e of p.expected)minimumReachMargin=Math.min(minimumReachMargin,e.margin);
  for(const [node,props] of p.q)for(const [path,value] of Object.entries(props)){const key=node+':'+path;if(!tracks.has(key))tracks.set(key,{node,path,data:[]});const tr=tracks.get(key);let v=value;if(path==='rotation'&&tr.data.length&&dot(tr.data.slice(-4),v)<0)v=mul(v,-1);tr.data.push(...v);}
 }
 const chunks=[bin];let offset=bin.length;
 function acc(data,type,extra={}){const pad=(-offset)&3;if(pad){chunks.push(new Uint8Array(pad));offset+=pad;}const raw=new Uint8Array(data.buffer,data.byteOffset,data.byteLength),view=g.bufferViews.push({buffer:0,byteOffset:offset,byteLength:raw.length})-1;chunks.push(raw);offset+=raw.length;return g.accessors.push({bufferView:view,componentType:5126,count:data.length/({SCALAR:1,VEC3:3,VEC4:4}[type]),type,...extra})-1;}
 const input=acc(times,'SCALAR',{min:[0],max:[INTRO_END]}),clip={name:options.name||'Phoenix_Takeoff_Legs_Candidate',samplers:[],channels:[]};
 for(const tr of tracks.values()){const output=acc(Float32Array.from(tr.data),tr.path==='rotation'?'VEC4':'VEC3'),sampler=clip.samplers.push({input,output,interpolation:'LINEAR'})-1;clip.channels.push({sampler,target:{node:tr.node,path:tr.path}});}
 g.animations.push(clip);const full=new Uint8Array(offset);let o=0;for(const c of chunks){full.set(c,o);o+=c.length;}g.buffers[0].byteLength=full.length;
 return {bytes:writeGLB(g,full),stats:{fps,frames,channels:clip.channels.length,minimumReachMargin}};
}
export function verify(original,output,rest,options={}){
 const a=readGLB(original),b=readGLB(output),g=b.g,rig=setup(g,rest),clip=g.animations.at(-1),ok=(v,s)=>{if(!v)throw Error(s);};
 ok(a.bin.every((v,i)=>v===b.bin[i]),'original binary changed');for(const k of ['nodes','meshes','skins','materials','images','textures'])ok(JSON.stringify(a.g[k])===JSON.stringify(g[k]),k+' changed');ok(JSON.stringify(a.g.animations)===JSON.stringify(g.animations.slice(0,-1)),'original clip changed');
 const dv=new DataView(b.bin.buffer,b.bin.byteOffset,b.bin.byteLength),rows=i=>{const x=g.accessors[i],v=g.bufferViews[x.bufferView],n={SCALAR:1,VEC3:3,VEC4:4}[x.type],o=(v.byteOffset||0)+(x.byteOffset||0);ok(x.componentType===5126&&o+x.count*n*4<=b.bin.length,'accessor');return Array.from({length:x.count},(_,j)=>Array.from({length:n},(_,k)=>dv.getFloat32(o+(j*n+k)*4,true)));};
 const timeline=rows(clip.samplers[0].input).flat(),tracks=new Map();
 for(const ch of clip.channels){const s=clip.samplers[ch.sampler],data=rows(s.output);ok(s.input===clip.samplers[0].input&&data.length===timeline.length&&data.flat().every(Number.isFinite),'track');tracks.set(ch.target.node+':'+ch.target.path,data);}
 const slerp=(a,b,u)=>{a=norm(a);b=norm(b);let d=dot(a,b);if(d<0){b=mul(b,-1);d=-d;}d=Math.min(1,d);if(d>.9995)return norm(add(a,mul(sub(b,a),u)));const th=Math.acos(d),s=Math.sin(th);return add(mul(a,Math.sin((1-u)*th)/s),mul(b,Math.sin(u*th)/s));};
 let maxContactDrift=0,maxFootError=0,maxKneeError=0,maxHipError=0,maxQuaternionNormError=0,maxFootOrientationError=0,samples=0;
 for(const [key,data] of tracks)if(key.endsWith(':rotation'))for(const q of data)maxQuaternionNormError=Math.max(maxQuaternionNormError,Math.abs(len(q)-1));
 for(let i=0;i<timeline.length;i++)for(const u of (i===timeline.length-1?[0]:[0,.5])){
  const t=timeline[i]+(u?(timeline[i+1]-timeline[i])*u:0),expected=pose(rig,t,options).expected;
  function value(id,path,fallback){const a=tracks.get(id+':'+path);if(!a)return fallback;if(!u)return a[i];return path==='rotation'?slerp(a[i],a[i+1],u):add(a[i],mul(sub(a[i+1],a[i]),u));}
  function fk(id,parent){const n=g.nodes[id],p=value(id,'translation',n.translation||[0,0,0]),q=norm(value(id,'rotation',n.rotation||[0,0,0,1]));return {p:add(parent.p,rot(parent.q,p)),q:qm(parent.q,q)};}
  const root=fk(rig.root,{p:[0,0,0],q:[0,0,0,1]}),body=fk(rig.body,root);
  for(let j=0;j<rig.legs.length;j++){const l=rig.legs[j],h=fk(l.h.node,body),k=fk(l.k.node,h),f=fk(l.f.node,k),e=expected[j];
   maxHipError=Math.max(maxHipError,len(sub(h.p,e.hip)));maxKneeError=Math.max(maxKneeError,len(sub(k.p,e.knee)));maxFootError=Math.max(maxFootError,len(sub(f.p,e.foot)));maxFootOrientationError=Math.max(maxFootOrientationError,1-Math.min(1,Math.abs(dot(f.q,e.fq))));if(t<=RELEASE+1e-7)maxContactDrift=Math.max(maxContactDrift,len(sub(f.p,l.f.p)));
  }samples++;
 }
 ok(maxContactDrift<.0003&&maxFootError<.0003&&maxKneeError<.0003&&maxHipError<.0003&&maxQuaternionNormError<1e-6&&maxFootOrientationError<1e-5,'FK tolerance');
 return {status:'DECODED_TRACK_FK_PASS',samples,keyframes:timeline.length,channels:clip.channels.length,maxContactDrift,maxFootError,maxKneeError,maxHipError,maxQuaternionNormError,maxFootOrientationError,originalAnimationPreserved:true,scope:'Decoded keys and interpolated midpoints; ankle contact only, no roof/tail collision or rendering proof.'};
}
