// ART-03C: bounded release profile, reusing the canonical IK and grip fit.
import {add,sub,dot,norm,smoother} from '../motion-reference.mjs';
import {RELEASE} from '../phoenix-takeoff-265/takeoff-reference.mjs';
import {pose,bake} from '../phoenix-ik-265/bake-leg-clip.mjs';
import {prepare,addUpper} from '../phoenix-full-motion-265/full-motion.mjs';
import {applyGrip} from '../phoenix-grip-fit-266/grip-fit.mjs';
import {modelToWorld,camera,reliefPoint,upperEnvelope} from '../phoenix-roof-registration-265/roof-registration.mjs';
import {buildRidgeSolid} from '../phoenix-roof-solid-266/ridge-solid.mjs';
const must=(v,m)=>{if(!v)throw Error(m);};
const duration=.31;
function envelope(u,rise){return smoother(u/rise)*(1-smoother((u-rise)/(duration-rise)));}
export function releaseLiftAt(t,p){
 must(Number.isFinite(p.amplitude)&&p.amplitude>=0&&p.amplitude<=.20&&Number.isFinite(p.rise)&&p.rise>=.055&&p.rise<=.14,'profile bounds');
 return p.amplitude*envelope(t-RELEASE,p.rise);
}
// The grip solver already applies the canonical .09/.22 envelope to its scalar.
// Reparameterize that scalar rather than forking the IK implementation.
function gripAmplitude(t,p){
 const u=t-RELEASE;
 if(u<=0||u>=duration)return 0;
 if(p.rise===.09)return p.amplitude;
 const old=envelope(u,.09);
 return old>1e-12?releaseLiftAt(t,p)/old:0;
}
export function bakeRelease(bytes,rest,fit,grips,p){
 releaseLiftAt(RELEASE,p);
 const ctx=prepare(bytes,rest),opts=fit.motionOptions;let margin=Infinity;
 const r=bake(bytes,rest,{...opts,name:'Phoenix_Takeoff_Full_Candidate',extra:(_g,rig,t,q)=>{
  addUpper(ctx,t,q,opts);margin=Math.min(margin,applyGrip(rig,t,q,opts,grips,gripAmplitude(t,p)));
 }});
 return {...r,fittedMinReachMargin:margin};
}
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))];
const rot=(q,p)=>qm(qm(q,[...p,0]),inv(q)).slice(0,3);
export const PROFILES=Object.freeze([{amplitude:.10,rise:.09},{amplitude:.07,rise:.065},{amplitude:.10,rise:.065},{amplitude:.13,rise:.09},{amplitude:.15,rise:.11},{amplitude:.13,rise:.075},{amplitude:.08,rise:.11}].map(Object.freeze));
// Fast search only: evaluates the actual indexed rigid talon vertices from the
// unbaked FK transforms. The winning profile must be checked against decoded GLB.
export function sweepRelease(bytes,rest,fit,grips){
 const {g,read,rig,bind,parents}=prepare(bytes,rest),opts=fit.motionOptions,solid=buildRidgeSolid(fit);
 const node=g.nodes.find(n=>n.name==='PhoenixLegs_Candidate'),mesh=g.meshes[node.mesh],skin=g.skins[node.skin],p=mesh.primitives[1],a=p.attributes;
 const P=read(a.POSITION),J=read(a.JOINTS_0),W=read(a.WEIGHTS_0),groups=new Map();
 for(const i of new Set(read(p.indices).flat())){
  must(W[i][0]===1&&W[i].slice(1).every(w=>w===0),'rigid claw');
  const id=skin.joints[J[i][0]];if(!groups.has(id))groups.set(id,[]);groups.get(id).push(P[i]);
 }
 must(groups.size===8&&[...groups.values()].every(v=>v.length===42),'claw count');
 const views=['center','left','right','elevated'].map(name=>{const project=camera(fit,name,1440,900);return {project,line:fit.upperRoofSilhouette.map(p=>project(reliefPoint(fit,...p)))};});
 const trials=[];let base,selected;
 for(const profile of PROFILES){
  try{
   let overlapEvents=0,maxBelowPx=0,insideSamples=0,margin=Infinity,maxAngleStep=0,lastQ,lastOverlapSec=null;const frames=[];
   for(let i=348;i<=504;i++){
    const t=Math.fround(i/240),q=pose(rig,t,opts).q;
    margin=Math.min(margin,applyGrip(rig,t,q,opts,grips,gripAmplitude(t,profile)));
    const cache=new Map();function fk(id){if(cache.has(id))return cache.get(id);const n=g.nodes[id],parent=parents.get(id),a=parent===undefined?{p:[0,0,0],q:[0,0,0,1]}:fk(parent),v=q.get(id),p=v?.translation??n.translation??[0,0,0],r=norm(v?.rotation??n.rotation??[0,0,0,1]),out={p:add(a.p,rot(a.q,p)),q:qm(a.q,r)};cache.set(id,out);return out;}
    if(lastQ)for(const [id,v] of q){if(v.rotation&&lastQ.get(id)?.rotation)maxAngleStep=Math.max(maxAngleStep,2*Math.acos(Math.min(1,Math.abs(dot(norm(v.rotation),norm(lastQ.get(id).rotation))))));}lastQ=q;
    let frameHits=0,frameInside=false;
    for(const [id,vertices] of groups){
     const f=fk(id),b=bind.get(id),q=qm(f.q,inv(b.q)),world=vertices.map(v=>modelToWorld(fit,add(f.p,rot(q,sub(v,b.p)))));
     if(world.some(v=>solid.contains(v)))frameInside=true;
     if(i>348)for(const v of views){let below=0;for(const point of world){const [x,y]=v.project(point),top=upperEnvelope(v.line,x);if(top!==null)below=Math.max(below,y-top);}maxBelowPx=Math.max(maxBelowPx,below);if(below>2)frameHits++;}
    }
    if(i>348){overlapEvents+=frameHits;if(frameHits)lastOverlapSec=t;if(frameInside)insideSamples++;}
   }
   const item={profile,overlapEvents,maxBelowPx,insideSamples,margin,maxAngleStep,lastOverlapSec};
   if(!base)base=item;
   item.eligible=insideSamples===0&&margin>=.006&&maxAngleStep<=.12&&maxBelowPx<=base.maxBelowPx+.02;
   trials.push(item);
   if(item.eligible&&(!selected||item.overlapEvents<selected.overlapEvents||item.overlapEvents===selected.overlapEvents&&item.maxAngleStep<selected.maxAngleStep))selected=item;
  }catch(e){trials.push({profile,eligible:false,error:String(e)});}
 }
 must(base&&selected,'no eligible profile');
 return {trials,selected,scope:'157 FK samples (release key and 156 post-release keys), rigid actual claw vertices, 4 camera projections. No swept or full skin collision in search.'};
}
