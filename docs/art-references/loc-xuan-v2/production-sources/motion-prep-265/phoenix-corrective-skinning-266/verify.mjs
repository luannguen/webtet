// Reproduce the selected correction and verify the pinned binary without runtime writes.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {patchSkin,metrics} from './corrective-skinning.mjs';
import {deformationAudit} from '../phoenix-feather-deformation-266/deformation-audit.mjs';
import {roofCheck,summarize} from '../phoenix-wing-tail-separation-266/fold-separation.mjs';
import {measureClaws} from '../phoenix-claw-solid-266/claw-solid.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url)),json=p=>JSON.parse(read(p).toString('utf8')),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const e=json('./corrective-test.json'),r=json('./dense-roof-test.json');
for(const [p,h] of Object.entries({...e.inputBlobs,...r.inputBlobs}))if(hash(read('../'+p))!==h)throw Error('input drift '+p);
const bytes=read('../phoenix-wing-tail-separation-266/phoenix-fold-grip-266.glb'),rest=json('../phoenix-legs-265/rest-joints.json'),fit=json('../phoenix-ankle-clearance-265/fit.json'),c=patchSkin(bytes,rest,e.p);
if(hash(c.bytes)!==e.outputBlob||hash(read('./phoenix-corrected-266.glb'))!==e.outputBlob)throw Error('candidate drift');
const m=metrics(deformationAudit(c.bytes,rest,{keyStride:48})),roof=roofCheck(c.bytes,rest,fit,{keyStride:2,timeRange:[0,2.1]}),fold=summarize(c.bytes,rest,{keyStride:24,timeRange:[0,2.1]}),contact=measureClaws(c.bytes,rest,fit).summary;
for(const [k,v] of Object.entries(e.candidate))if(Math.abs(m[k]-v)>1e-9*Math.max(1,Math.abs(v)))throw Error('metric drift '+k);
if(fold.peak||fold.legPeak||roof.plantedHitGroups.length||roof.postReleaseHitGroups.length||roof.nonLegOverlap.some(v=>v.samples)||contact.plantedClawsNearTop.length!==8||contact.plantedClawsPenetrating.length||contact.postReleaseClawsInside.length||contact.postReleaseClawsSwept.length)throw Error('regression');
if(process.argv.length>3)throw Error('usage: node verify.mjs [new-output.glb]');
if(process.argv[2])writeFileSync(process.argv[2],c.bytes,{flag:'wx'});
console.log(JSON.stringify({gate:'HOLD',blob:e.outputBlob,m,roof,contact},null,2));
