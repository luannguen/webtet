// ART-09D: continuous-mesh local articulation, not detached rigid cutouts.
// The original 570-vertex mesh and UVs are preserved. The 09B visible contours
// guide soft influence masks; they are not treated as verified anatomical boundaries.
import {deformDragonWithSecondary} from '../visual-resource-lab-265/dragon-motion.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const TAU=2*Math.PI;
const cfg={
 head:{deg:1.3,lag:.08,feather:45,root:22,span:80},
 mane:{deg:3.2,lag:.21,feather:34,root:15,span:90,flex:1.1},
 whiskers:{deg:4.0,lag:.14,feather:27,root:9,span:74,flex:1.7},
 antlers:{deg:.65,lag:.12,feather:28,root:10,span:70},
 'front-near-leg':{deg:3.2,lag:.22,feather:36,root:19,span:94},
 'front-far-leg':{deg:3.0,lag:.52,feather:32,root:14,span:73},
 'hind-near-leg':{deg:3.6,lag:.56,feather:34,root:17,span:85},
 'hind-far-leg':{deg:3.0,lag:.82,feather:28,root:13,span:65},
 'front-near-claw':{deg:4.5,lag:.34,feather:23,root:8,span:48},
 'front-far-claw':{deg:4.5,lag:.64,feather:23,root:8,span:48},
 'hind-near-claw':{deg:4.0,lag:.68,feather:20,root:7,span:38},
 'hind-far-claw':{deg:4.0,lag:.94,feather:20,root:7,span:38},
 tail:{deg:1.8,lag:.70,feather:45,root:25,span:210,flex:1.4}
};
function signedDistance(p,poly){
 let inside=false,dist=Infinity;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[j],b=poly[i],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;
  const t=l?clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l):0;
  dist=Math.min(dist,Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t));
  if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
 }
 return inside?dist:-dist;
}
function pivotBinding(points,indices,p){
 // Interpolate inside a real mesh triangle; otherwise blend nearest four vertices.
 for(let i=0;i<indices.length;i+=3){
  const ids=indices.slice(i,i+3),[a,b,c]=ids.map(k=>points[k]);
  const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-uy*vx;
  if(Math.abs(det)<1e-9)continue;
  const x=p[0]-a[0],y=p[1]-a[1],u=(x*vy-y*vx)/det,v=(ux*y-uy*x)/det;
  if(u>=-1e-9&&v>=-1e-9&&u+v<=1+1e-9)return ids.map((id,k)=>[id,[1-u-v,u,v][k]]);
 }
 const near=points.map((q,i)=>[i,Math.hypot(q[0]-p[0],q[1]-p[1])]).sort((a,b)=>a[1]-b[1]).slice(0,4);
 const w=near.map(([i,d])=>[i,1/Math.max(1,d)**2]),sum=w.reduce((s,a)=>s+a[1],0);
 return w.map(([i,x])=>[i,x/sum]);
}
export function prepareArticulation(rig,contours){
 const points=Array.from({length:rig.verts.length/12},(_,i)=>[rig.verts[i*12]*1200,rig.verts[i*12+1]*645]);
 const parts=contours.parts.filter(p=>cfg[p.id]).map(p=>{
  const c=cfg[p.id],binding=pivotBinding(points,rig.indices,p.pivot);
  const influences=points.map(q=>{
   const d=Math.hypot(q[0]-p.pivot[0],q[1]-p.pivot[1]),mask=smooth((signedDistance(q,p.polygon)+c.feather)/(2*c.feather));
   return {w:mask*smooth((d-c.root)/Math.max(1,c.span*.65)),flex:smooth(d/c.span)};
  });
  return {...p,...c,binding,influences};
 });
 return {points,parts};
}
export function deformArticulated(rig,spine,prepared,phase,amplitude,gain=1){
 const pose=deformDragonWithSecondary(rig,spine,phase,amplitude,'inertial266');
 if(!amplitude||!gain)return pose;
 const a=amplitude/.16*gain,base=pose.vertices,offsets=base.map(()=>[0,0,0]);
 for(const p of prepared.parts){
  const pivot=p.pivot.slice();
  for(const [i,w] of p.binding){pivot[0]+=w*(base[i][0]-prepared.points[i][0]);pivot[1]+=w*(base[i][1]-prepared.points[i][1]);}
  const phase0=phase-p.lag,rad=p.deg*Math.PI/180*a;
  for(let i=0;i<base.length;i++){
   const {w,flex}=p.influences[i];if(w<1e-7)continue;
   const theta=rad*(Math.sin(TAU*(phase0-.18*flex))+(p.flex??0)*.24*flex*Math.sin(2*TAU*(phase0-.24*flex)));
   const c=Math.cos(theta),s=Math.sin(theta),x=base[i][0]-pivot[0],y=base[i][1]-pivot[1];
   offsets[i][0]+=w*(x*c-y*s-x);offsets[i][1]+=w*(x*s+y*c-y);offsets[i][2]+=w;
  }
 }
 return {...pose,vertices:base.map((p,i)=>[p[0]+offsets[i][0]/Math.max(1,offsets[i][2]),p[1]+offsets[i][1]/Math.max(1,offsets[i][2])])};
}
