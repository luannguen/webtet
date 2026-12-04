// ART-03B.2: bounded static grip fit, then smoothly blend to the existing tuck.
// Reuses the original root, upper-body motion and fixed-length leg IK.
import {add,sub,mul,dot,len,norm,cross,smoother} from '../motion-reference.mjs';
import {RELEASE} from '../phoenix-takeoff-265/takeoff-reference.mjs';
import {pose,bake} from '../phoenix-ik-265/bake-leg-clip.mjs';
import {prepare,addUpper} from '../phoenix-full-motion-265/full-motion.mjs';
import {modelToWorld} from '../phoenix-roof-registration-265/roof-registration.mjs';
import {buildRidgeSolid} from '../phoenix-roof-solid-266/ridge-solid.mjs';
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))];
const rot=(q,p)=>qm(qm(q,[...p,0]),inv(q)).slice(0,3);
const Z=a=>[0,0,Math.sin(a/2),Math.cos(a/2)],X=a=>[Math.sin(a/2),0,0,Math.cos(a/2)];
function fromTo(a,b){a=norm(a);b=norm(b);const d=dot(a,b);if(d<-.999999)return [...norm(cross(a,Math.abs(a[2])<.9?[0,0,1]:[0,1,0])),0];return norm([...cross(a,b),1+d]);}
const must=(v,m)=>{if(!v)throw Error(m);};
const bounds=[[-.10,.10],[-.18,.12],[-.12,.12],[-.75,.75],[-.75,.75],...Array.from({length:4},()=>[-1.2,1.2])];
const target=.002;
function footQ(x,w=1,fold=0){return qm(X(x[4]*w),Z(x[3]*w+.65*fold));}
export function solveGrip(bytes,rest,fit){
 const ctx=prepare(bytes,rest),{g,read,rig}=ctx,solid=buildRidgeSolid(fit),node=g.nodes.find(n=>n.name==='PhoenixLegs_Candidate'),mesh=g.meshes[node.mesh],skin=g.skins[node.skin],p=mesh.primitives[1],a=p.attributes;
 const P=read(a.POSITION),J=read(a.JOINTS_0),W=read(a.WEIGHTS_0),ids=[...new Set(read(p.indices).flat())],by=new Map();
 for(const i of ids){must(W[i][0]===1&&W[i].slice(1).every(w=>w===0),'rigid claw expected');const id=skin.joints[J[i][0]];if(!by.has(id))by.set(id,[]);by.get(id).push(P[i]);}
 const opts=fit.motionOptions,hips=Array.from({length:146},(_,i)=>pose(rig,RELEASE*i/145,opts).expected);
 const results=[];
 for(const [side,leg] of rig.legs.entries()){
  const claws=leg.toes.map(toe=>{const v=by.get(toe.node);must(v?.length===42,'claw count');return v;});
  function evaluate(x){
   const foot=add(leg.f.p,x.slice(0,3)),fq=footQ(x),gaps=[],outside=[];
   for(let k=0;k<4;k++){
    const toe=leg.toes[k],q=Z(x[5+k]),v=claws[k].map(p=>modelToWorld(fit,add(foot,rot(fq,add(sub(toe.p,leg.f.p),rot(q,sub(p,toe.p)))))));
    const c=v.map(p=>solid.verticalClearance(p)).filter(y=>y!==null);outside.push(v.length-c.length);gaps.push(c.length?Math.min(...c):.25);
   }
   const margin=Math.min(...hips.map(h=>{const d=len(sub(foot,h[side].hip));return Math.min(leg.A+leg.B-d,d-Math.abs(leg.A-leg.B));}));
   const cost=gaps.reduce((s,g)=>s+(g-target)**2*(g<0?12:1),0)+outside.reduce((s,n)=>s+n*.0003,0)+Math.max(0,.006-margin)**2*100+ x.reduce((s,v,i)=>s+v*v*(i<3?.0008:.000015),0);
   return {cost,gaps,outside,margin};
  }
  const start=Array(9).fill(0);let best=start,b=evaluate(best),count=1;
  // Multiple deterministic seeds + bounded coordinate descent; no global optimum claim.
  for(const pitch of [0,.35,.7]){
   let x=start.slice();x[3]=pitch;x[1]=-.06;let e=evaluate(x);count++;
   for(const scale of [1,.5,.25,.125,.0625,.03125])for(let sweep=0;sweep<12;sweep++){
    let changed=false;
    for(let j=0;j<x.length;j++)for(const sign of [-1,1]){
     const v=x.slice();v[j]=Math.max(bounds[j][0],Math.min(bounds[j][1],v[j]+sign*scale*(j<3?.04:.25)));
     if(v[j]===x[j])continue;const c=evaluate(v);count++;
     if(c.cost<e.cost-1e-12){x=v;e=c;changed=true;}
    }if(!changed)break;
   }
   if(e.cost<b.cost){best=x;b=e;}
  }
  results.push({side:side?'L':'R',parameters:best,baseline:evaluate(start),fit:b,evaluations:count});
 }
 return results;
}
// q contains the unchanged upper-body and root transforms from the canonical bake.
export function applyGrip(rig,t,q,options,grips,releaseLift=.10){
 const base=pose(rig,t,options),end=options.tuckEnd??2,fold=smoother((t-RELEASE)/(end-RELEASE)),weight=1-fold;
 let minMargin=Infinity;
 for(const [i,leg] of rig.legs.entries()){
  const x=grips[i].parameters,old=base.expected[i],{h,k,f,a,b,A,B,toes}=leg;
  const lift=releaseLift*smoother((t-RELEASE)/.09)*(1-smoother((t-RELEASE-.09)/.22));
  const foot=add(old.foot,add(mul(x.slice(0,3),weight),[0,lift,0])),delta=sub(foot,old.hip),r=len(delta),u=norm(delta);
  const margin=Math.min(A+B-r,r-Math.abs(A-B));must(margin>1e-5,'unreachable fitted leg '+t+' '+i);minMargin=Math.min(minMargin,margin);
  const pole=[-1,0,0],bend=norm(sub(pole,mul(u,dot(pole,u)))),along=(A*A-B*B+r*r)/(2*r),knee=add(old.hip,add(mul(u,along),mul(bend,Math.sqrt(Math.max(0,A*A-along*along)))));
  const hq=fromTo(a,sub(knee,old.hip)),kq=fromTo(b,sub(foot,knee)),fq=footQ(x,weight,fold);
  q.set(h.node,{rotation:norm(qm(inv(rig.bodyQ),hq))});q.set(k.node,{rotation:norm(qm(inv(hq),kq))});q.set(f.node,{rotation:norm(qm(inv(kq),fq))});
  toes.forEach((toe,k)=>q.set(toe.node,{rotation:Z(x[5+k]*weight+(k===3?-1:1)*.46*fold)}));
 }
 return minMargin;
}
export function bakeGrip(bytes,rest,fit,grips,releaseLift=.10){
 const ctx=prepare(bytes,rest),opts=fit.motionOptions;let minMargin=Infinity;
 const r=bake(bytes,rest,{...opts,name:'Phoenix_Takeoff_Full_Candidate',extra:(_g,rig,t,q)=>{addUpper(ctx,t,q,opts);minMargin=Math.min(minMargin,applyGrip(rig,t,q,opts,grips,releaseLift));}});
 return {...r,fittedMinReachMargin:minMargin};
}
