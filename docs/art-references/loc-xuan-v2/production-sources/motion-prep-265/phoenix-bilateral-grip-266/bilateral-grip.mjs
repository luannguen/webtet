// ART-08B1: joint two-foot target optimization; patch only final 14 leg tracks.
import {prepare} from '../phoenix-full-motion-265/full-motion.mjs';
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
import {pose} from '../phoenix-ik-265/bake-leg-clip.mjs';
import {applyGrip} from '../phoenix-grip-fit-266/grip-fit.mjs';
import {releaseLiftAt} from '../phoenix-release-266/release-profile.mjs';
import {buildRidgeSolid} from '../phoenix-roof-solid-266/ridge-solid.mjs';
import {modelToWorld} from '../phoenix-roof-registration-265/roof-registration.mjs';
import {add,sub,mul,dot,len,smoother} from '../motion-reference.mjs';
import {RELEASE} from '../phoenix-takeoff-265/takeoff-reference.mjs';
const must=(v,m)=>{if(!v)throw Error(m);};
const rotateZ=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a),p[2]];
const rotateX=(p,a)=>[p[0],p[1]*Math.cos(a)-p[2]*Math.sin(a),p[1]*Math.sin(a)+p[2]*Math.cos(a)];
const limits=[[-.10,.10],[-.18,.12],[-.12,.12],[-.75,.75],[-.75,.75],...Array.from({length:4},()=>[-1.2,1.2])];
export function optimize(bytes,rest,fit,grips){
 const {g,read,rig}=prepare(bytes,rest),solid=buildRidgeSolid(fit),node=g.nodes.find(n=>n.name==='PhoenixLegs_Candidate'),mesh=g.meshes[node.mesh],skin=g.skins[node.skin],p=mesh.primitives[1],a=p.attributes;
 const P=read(a.POSITION),J=read(a.JOINTS_0),W=read(a.WEIGHTS_0),by=new Map();
 for(const i of new Set(read(p.indices).flat())){must(W[i][0]===1&&W[i].slice(1).every(w=>w===0),'rigid claw');const id=skin.joints[J[i][0]];if(!by.has(id))by.set(id,[]);by.get(id).push(P[i]);}
 const claws=rig.legs.map(l=>l.toes.map(t=>{const ps=by.get(t.node);must(ps?.length===42,'claw count');return ps.map(p=>sub(p,t.p));}));
 const hips=Array.from({length:146},(_,i)=>pose(rig,RELEASE*i/145,fit.motionOptions).expected),origin=modelToWorld(fit,[0,0,0]),s=fit.scale;
 function evaluate(x){
  const sides=[];
  for(const [i,l] of rig.legs.entries()){
   const v=x.slice(i*9,i*9+9),foot=add(l.f.p,v.slice(0,3)),gaps=[],zs=[];let outside=0;
   for(let k=0;k<4;k++){
    let gap=Infinity;for(const p of claws[i][k]){
     const q=add(foot,rotateX(rotateZ(add(sub(l.toes[k].p,l.f.p),rotateZ(p,v[5+k])),v[3]),v[4]));
     zs.push(q[2]);const c=solid.verticalClearance([origin[0]+s*q[0],origin[1]+s*q[1],origin[2]+s*q[2]]);
     if(c===null)outside++;else gap=Math.min(gap,c);
    }gaps.push(Number.isFinite(gap)?gap:.25);
   }
   const margin=Math.min(...hips.map(h=>{const d=len(sub(foot,h[i].hip));return Math.min(l.A+l.B-d,d-Math.abs(l.A-l.B));}));
   sides.push({gaps,outside,margin,minZ:Math.min(...zs),maxZ:Math.max(...zs)});
  }
  const separation=sides[1].minZ-sides[0].maxZ;
  let cost=4*Math.max(0,.012-separation)**2;
  for(const q of sides){cost+=q.gaps.reduce((n,g)=>n+(g-.002)**2*(g<0?40:3),0)+q.outside*.003+100*Math.max(0,.008-q.margin)**2;}
  cost+=x.reduce((n,v,i)=>n+(v-grips[Math.floor(i/9)].parameters[i%9])**2*.00001,0);
  return {cost,separation,sides};
 }
 const initial=grips.flatMap(g=>g.parameters),baseline=evaluate(initial);let best=initial,b=baseline,evaluations=1;
 for(const shift of [0,.025,.05]){
  let x=initial.slice();x[2]=Math.max(-.12,x[2]-shift);x[11]=Math.min(.12,x[11]+shift);let e=evaluate(x);evaluations++;
  for(const scale of [1,.5,.25,.125,.0625,.03125])for(let sweep=0;sweep<18;sweep++){
   let changed=false;
   for(let i=0;i<18;i++)for(const sign of [-1,1]){
    const k=i%9,v=x.slice();v[i]=Math.max(limits[k][0],Math.min(limits[k][1],v[i]+sign*scale*(k<3?.025:.20)));if(v[i]===x[i])continue;
    const c=evaluate(v);evaluations++;if(c.cost<e.cost-1e-13){x=v;e=c;changed=true;}
   }if(!changed)break;
  }
  if(e.cost<b.cost){best=x;b=e;}
 }
 return {baseline,selected:b,grips:grips.map((g,i)=>({side:g.side,parameters:best.slice(i*9,i*9+9)})),evaluations,scope:'Static rigid claw vertices, lateral separating plane and all planted hip reach samples. Full skin checks separate.'};
}
export function patchLegTracks(bytes,rest,fit,grips,profile){
 const {g,bin}=readGLB(bytes),ctx=prepare(bytes,rest),{rig,read}=ctx,clip=g.animations.at(-1),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
 const times=read(clip.samplers[0].input).flat(),tracks=new Map();let minMargin=Infinity;
 for(const ch of clip.channels){const name=g.nodes[ch.target.node].name;if(!/^(LegUpper|LegLower|Foot|Toe[1-4])\.[RL]$/.test(name))continue;
  const sam=clip.samplers[ch.sampler],a=g.accessors[sam.output],v=g.bufferViews[a.bufferView];must(ch.target.path==='rotation'&&a.componentType===5126&&a.type==='VEC4'&&!v.byteStride&&a.count===times.length,'track layout');
  tracks.set(ch.target.node,{offset:(v.byteOffset||0)+(a.byteOffset||0),previous:null});
 }
 must(tracks.size===14,'leg tracks');
 for(const [i,t] of times.entries()){
  const u=t-RELEASE,env=smoother(u/.09)*(1-smoother((u-.09)/.22)),amp=u>0&&u<.31&&env>1e-12?releaseLiftAt(t,profile)/env:0,q=pose(rig,t,fit.motionOptions).q;
  minMargin=Math.min(minMargin,applyGrip(rig,t,q,fit.motionOptions,grips,amp));
  for(const [id,tr] of tracks){let r=q.get(id).rotation;if(tr.previous&&dot(tr.previous,r)<0)r=mul(r,-1);r.forEach((v,k)=>dv.setFloat32(tr.offset+(i*4+k)*4,v,true));tr.previous=r;}
 }
 return {bytes:writeGLB(g,bin),minMargin,changedTrackCount:tracks.size};
}
export function verifyPatch(input,output,rest){
 const a=prepare(input,rest),b=prepare(output,rest),c=a.g.animations.at(-1),changed=[],unchanged=[];
 must(JSON.stringify(a.g)===JSON.stringify(b.g),'GLB JSON changed');
 const allowed=new Uint8Array(a.bin.length);
 for(const ch of c.channels){const n=a.g.nodes[ch.target.node].name,s=c.samplers[ch.sampler],x=a.g.accessors[s.output],v=a.g.bufferViews[x.bufferView],leg=/^(LegUpper|LegLower|Foot|Toe[1-4])\.[RL]$/.test(n);
  const before=a.read(s.output),after=b.read(s.output);const same=JSON.stringify(before)===JSON.stringify(after);
  (same?unchanged:changed).push(n+':'+ch.target.path);must(same||leg,'non-leg track changed');
  if(leg){const o=(v.byteOffset||0)+(x.byteOffset||0);allowed.fill(1,o,o+x.count*16);}
 }
 must(a.bin.length===b.bin.length&&a.bin.every((v,i)=>allowed[i]||v===b.bin[i]),'outside leg track bytes changed');
 return {changed,unchanged,otherBinaryExact:true,jsonExact:true};
}
