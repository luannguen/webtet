// PREP-15: offline takeoff reference; x forward, y up, z bird-right.
// Coordinates are a test fixture in model units, NOT calibrated roof or art coordinates.
import {add,sub,mul,dot,len,norm,clamp,smoother,hermite,orbit,phaseIntegral,birdWing} from '../motion-reference.mjs';
export const RELEASE=1.45, TUCK_END=2.0, INTRO_END=8;
const lengths=[.34,.36], span=2.3;
const releaseP=[.10,.68,0], releaseV=[.30,.40,0], climbP=[1.8,2.3,.1], climbV=[.55,.25,0];
const ambient=t=>orbit(t,[1.4,2.4,0],[.6,.3,.15],24,-.7);
const zero=[0,0,0];
export function rootAt(t){
 if(!Number.isFinite(t)||t<0)throw Error('invalid active time');
 if(t<.65)return hermite([0,.62,0],[0,.50,0],zero,zero,.65,t);
 if(t<RELEASE)return hermite([0,.50,0],releaseP,zero,releaseV,RELEASE-.65,t-.65);
 if(t<4.5)return hermite(releaseP,climbP,releaseV,climbV,4.5-RELEASE,t-RELEASE);
 if(t<INTRO_END){const end=ambient(0);return hermite(climbP,end.p,climbV,end.v,INTRO_END-4.5,t-4.5);}
 return ambient(t-INTRO_END);
}
// Solve fixed-length two-link leg; reject unreachable contacts, never stretch bones.
export function solveLeg(hip,foot){
 const d=sub(foot,hip),r=len(d),[a,b]=lengths;
 if(r>=a+b||r<=Math.abs(a-b))throw Error('unreachable leg target '+r);
 const u=mul(d,1/r),pole=[1,0,0],bend=norm(sub(pole,mul(u,dot(pole,u))),[0,0,1]);
 const along=(a*a-b*b+r*r)/(2*r),height=Math.sqrt(Math.max(0,a*a-along*along));
 return {hip,knee:add(hip,add(mul(u,along),mul(bend,height))),foot};
}
export function takeoffAt(t){
 const root=rootAt(t);
 const fold=1-smoother((t-.32)/(.99-.32));
 const phase=phaseIntegral([[0,.30],[.65,.45],[1.15,1.45],[2.3,1.25],[4.5,.72],[8,.52]],t,.07);
 const wings=[-1,1].map(side=>birdWing(phase,side,span,0,fold));
 const legs=[-1,1].map(side=>{
   const contact=[0,0,side*.12],hip=add(root.p,[0,-.08,side*.12]);
   let foot;
   if(t<=RELEASE)foot=contact;
   else {
     const end=[.20,-.24,side*.12];
     const local=t<TUCK_END?hermite(sub(contact,releaseP),end,mul(releaseV,-1),zero,TUCK_END-RELEASE,t-RELEASE).p:end;
     foot=add(root.p,local);
   }
   return solveLeg(hip,foot);
 });
 return {t,root,phase,fold,wings,legs,contact:t<=RELEASE,stage:t<.65?'crouch':t<RELEASE?'push':t<TUCK_END?'tuck':t<INTRO_END?'climb':'ambient'};
}
