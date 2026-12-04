import {prepare,audit} from '../phoenix-full-motion-265/full-motion.mjs';
import {buildRidgeSolid,createRidgeAudit} from '../phoenix-roof-solid-266/ridge-solid.mjs';
import {makeSilhouetteAudit} from '../phoenix-roof-registration-265/roof-registration.mjs';
const must=(v,m)=>{if(!v)throw Error(m);};
export function regression(baseline,candidate,rest,fit){
 const a=prepare(baseline,rest),b=prepare(candidate,rest);
 const tracks=c=>new Map(c.g.animations.at(-1).channels.map(ch=>[c.g.nodes[ch.target.node].name+':'+ch.target.path,c.read(c.g.animations.at(-1).samplers[ch.sampler].output)]));
 const A=tracks(a),B=tracks(b),changed=[],unchanged=[];
 must(A.size===B.size&&A.size===34,'track count');
 for(const [key,values] of A){must(B.has(key),'missing track');(JSON.stringify(values)===JSON.stringify(B.get(key))?unchanged:changed).push(key);}
 must(changed.every(k=>/^(LegUpper|LegLower|Foot|Toe[1-4])\.[LR]:rotation$/.test(k)),'non-leg animation changed');
 function check(bytes){
  const views=['center','left','right','elevated'].map(p=>makeSilhouetteAudit(fit,1440,900,p));
  const roof=createRidgeAudit(fit,buildRidgeSolid(fit));
  const global=audit(bytes,rest,{keyStride:8,onPose:(t,g)=>{for(const v of views)v.visit(t,g);}});
  const dense=audit(bytes,rest,{keyStride:1,timeRange:[0,2.1],onPose:(t,g)=>roof.visit(t,g)});
  return {globalSamples:global.surfaceSamples,denseSamples:dense.surfaceSamples,maxAngleStep:dense.maxAngleStep,roof:roof.groups,views:views.map(v=>({preset:v.stats.preset,nonLegOverlapSamples:v.stats.nonLegOverlapSamples,legOverlapAfterReleaseSamples:v.stats.legOverlapAfterReleaseSamples,maxNonLegOverlapPx:v.stats.maxNonLegOverlapPx}))};
 }
 return {changed,unchanged,baseline:check(baseline),candidate:check(candidate),scope:'Actual decoded tracks, 30Hz full intro projected regression, 240Hz vertex/chord roof audit through 2.1s. Not triangle CCD or browser.'};
}
