// Add a model-space clearance correction only during the measured climb window.
// Conjugate through the Body bind orientation; do not confuse local Z with model Z.
import {dot,mul,norm,smoother} from '../motion-reference.mjs';
import {readGLB,writeGLB} from '../phoenix-legs-265/extend-phoenix-legs.mjs';
import {prepare} from '../phoenix-full-motion-265/full-motion.mjs';
import {deformTail} from './dynamic-tail.mjs';
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-dot(a.slice(0,3),b.slice(0,3))];
export const FIT=Object.freeze({lengthGain:.28,spread:.16,widthGain:.74,perchBias:.24,flex:.12});
export function climbClearance(t,amplitude){
 if(!Number.isFinite(amplitude)||amplitude<0||amplitude>.4)throw Error('climb clearance amplitude');
 return amplitude*smoother((t-2.2)/.50)*(1-smoother((t-3.10)/.60));
}
export function fitClimb(bytes,rest,amplitude,options=FIT){
 const c=deformTail(bytes,rest,options),{g,bin}=readGLB(c.bytes),ctx=prepare(c.bytes,rest),clip=g.animations.at(-1),dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);
 let tracks=0;
 for(const ch of clip.channels){
  if(!/^Tail[LCR]_0$/.test(g.nodes[ch.target.node].name))continue;
  const s=clip.samplers[ch.sampler],a=g.accessors[s.output],v=g.bufferViews[a.bufferView],offset=(v.byteOffset||0)+(a.byteOffset||0),times=ctx.read(s.input).flat(),old=ctx.read(s.output);
  if(a.componentType!==5126||a.type!=='VEC4'||v.byteStride)throw Error('track layout');
  let prev;
  for(let i=0;i<times.length;i++){
   const angle=climbClearance(times[i],amplitude),z=[0,0,Math.sin(angle/2),Math.cos(angle/2)],local=qm(qm(inv(ctx.rig.bodyQ),z),ctx.rig.bodyQ);
   const q=norm(qm(local,old[i])),value=prev&&dot(prev,q)<0?mul(q,-1):q;
   value.forEach((x,k)=>dv.setFloat32(offset+(4*i+k)*4,x,true));prev=value;
  }tracks++;
 }
 if(tracks!==3)throw Error('expected three tail roots');
 return {...c,bytes:writeGLB(g,bin)};
}
