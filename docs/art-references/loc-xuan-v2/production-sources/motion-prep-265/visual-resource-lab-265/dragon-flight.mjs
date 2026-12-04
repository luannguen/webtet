// ART-09E: selected dragon path; provisional world reveal plane, not surveyed terrain.
import {orbit,phaseIntegral,smoother,clamp} from '../motion-reference.mjs';
import {RIVER,interpolatedRow,uvAtWorld,shorelineMask} from '../river-occlusion-reference.mjs';
const zero=[0,0,0],T=8,center=[-3.9,5.55,-17],radii=[1.15,.52,.72];
const ambient=t=>orbit(t,center,radii,24,-.65);
export const DRAGON_WIDTH=7.6,SELECTED_DRAGON='articulated266';
export function quintic(a,b,d,t){
 const u=clamp(t/d),p=[],v=[],acc=[];
 for(let i=0;i<3;i++){
  const c0=a.p[i],c1=a.v[i]*d,c2=.5*a.a[i]*d*d;
  const P=b.p[i]-c0-c1-c2,V=b.v[i]*d-c1-2*c2,A=b.a[i]*d*d-2*c2;
  const c3=10*P-4*V+.5*A,c4=-15*P+7*V-A,c5=6*P-3*V+.5*A;
  p.push(c0+u*(c1+u*(c2+u*(c3+u*(c4+u*c5)))));
  v.push((c1+u*(2*c2+u*(3*c3+u*(4*c4+u*5*c5))))/d);
  acc.push((2*c2+u*(6*c3+u*(12*c4+u*20*c5)))/(d*d));
 }
 return {p,v,a:acc};
}
export function bankRegistration(launch){
 const z=launch.z-6.2,v=.5-(z-RIVER.center[2])/RIVER.length,row=interpolatedRow(v);
 const x=Math.min(launch.x-4.2,row.centerX-row.halfWidth-.65);
 const ground=[x,launch.y+2.05,z],uv=uvAtWorld(x,z);
 return {ground,waterMask:uv?shorelineMask(...uv):0};
}
export function canonicalDragonAt(t,launch){
 if(!Number.isFinite(t)||t<0)throw Error('invalid dragon time');
 const {ground,waterMask}=bankRegistration(launch),start={p:[ground[0],ground[1]-2.6,ground[2]],v:zero,a:zero};
 const mid={p:[ground[0]+2.05,ground[1]+3.5,ground[2]+.22],v:[.90,1.8,.10],a:[0,-.45,0]};
 const q=t<3.1?quintic(start,mid,3.1,t):t<T?quintic(mid,ambient(0),T-3.1,t-3.1):ambient(t-T);
 const pitch=.24*Math.tanh(Math.atan2(q.v[1],Math.hypot(q.v[0],q.v[2])+1.8)/.46);
 return {...q,width:DRAGON_WIDTH,emergenceOrigin:ground,waterMask,worldRevealY:ground[1],emergenceProgress:smoother(t/3.1),emergenceAura:smoother(t/.75)*(1-smoother((t-2.15)/1.25)),headingPitch:pitch,phase:phaseIntegral([[0,.42],[1.2,.72],[3.2,.88],[8,.46]],t),amplitude:.06+.10*smoother(t/1.55),opacity:smoother(t/.32)};
}
