// Candidate world-space lab choreography; no production controller or second clock.
import {flightPath,phaseIntegral,swallowPose,smoother,wrap} from '../motion-reference.mjs';
const xyz=a=>[a.x,a.y,a.z];
export function dragonAt(t,launch){
 if(!Number.isFinite(t)||t<0)throw Error('active time');
 const p=flightPath(t,xyz(launch),[0,.35,0],[-4.3,6.1,-17],[1.0,.60,.8],24,8,-.65);
 return {...p,phase:phaseIntegral([[0,.35],[1,.65],[3,.85],[8,.42]],t),amplitude:.16*smoother(t/1.4),opacity:smoother(t/.9),width:4.6};
}
export function flockAt(t,index){
 if(!Number.isFinite(t)||t<0||!Number.isInteger(index)||index<0||index>3)throw Error('flock input');
 const p=swallowPose(t,index,[.72,.32,0]);
 // Atlas is a single-view art asset; no abrupt flip or fake full yaw.
 // A baked full-stroke atlas cannot reduce amplitude without a phase discontinuity.
 // Preserve the unwrapped phase. True glide needs a separate fitted pose/deformer.
 const phase=wrap(p.flap),frame=Math.floor(phase*32)%32;
 return {p:[3.2+(p.p[0]-.72)*18,6.0+(p.p[1]-.32)*11-index*.24,-29+p.p[2]*10],frame,bank:p.bank*.45,opacity:smoother((t-.25-index*.18)/.9),width:.62+index*.045};
}
