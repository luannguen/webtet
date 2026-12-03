import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {patchLegs} from '../phoenix-leg-correction-266/leg-correction.mjs';
import {deformationAudit} from '../phoenix-feather-deformation-266/deformation-audit.mjs';
import {metrics} from '../phoenix-corrective-skinning-266/corrective-skinning.mjs';
import {roofCheck,summarize} from '../phoenix-wing-tail-separation-266/fold-separation.mjs';
import {measureClaws} from '../phoenix-claw-solid-266/claw-solid.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url)),json=p=>JSON.parse(read(p)),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const e=json('./knee-test.json');
for(const [p,h] of Object.entries(e.inputBlobs))if(hash(read('../'+p))!==h)throw Error('input drift '+p);
const rest=json('../phoenix-legs-265/rest-joints.json'),fit=json('../phoenix-ankle-clearance-265/fit.json'),c=patchLegs(read('../phoenix-tail-correction-266/phoenix-tail-corrected-266.glb'),rest,e.params);
if(hash(c.bytes)!==e.outputBlob||hash(read('./phoenix-knee-refined-266.glb'))!==e.outputBlob||c.modified.length!==e.modified)throw Error('candidate drift');
for(const [stride,expected] of [[48,e.selected],[12,e.denseSelected]]){const m=metrics(deformationAudit(c.bytes,rest,{keyStride:stride}));for(const k of Object.keys(expected))if(Math.abs(m[k]-expected[k])>1e-9*Math.max(1,Math.abs(expected[k])))throw Error('metric drift '+stride+' '+k);}
const roof=roofCheck(c.bytes,rest,fit,{keyStride:2,timeRange:[0,2.1]}),fold=summarize(c.bytes,rest,{keyStride:24,timeRange:[0,2.1]}),contact=measureClaws(c.bytes,rest,fit).summary;
if(fold.peak||fold.legPeak||roof.plantedHitGroups.length||roof.postReleaseHitGroups.length||roof.nonLegOverlap.some(v=>v.samples)||contact.plantedClawsNearTop.length!==8||contact.plantedClawsPenetrating.length||contact.postReleaseClawsInside.length||contact.postReleaseClawsSwept.length)throw Error('regression');
console.log(JSON.stringify({checkpoint:e.checkpoint,gate:'HOLD',verified:true},null,2));
