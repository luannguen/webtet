// Re-run ART-08B3a diagnostics against the pinned candidate, no runtime writes.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {deformationSelfTest,deformationAudit,crossingSummary} from './deformation-audit.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url)),json=p=>JSON.parse(read(p).toString('utf8'));
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const e=json('./deformation-test.json');
for(const [p,h] of Object.entries(e.inputBlobs))if(hash(read('../'+p))!==h)throw Error('input drift '+p);
if(hash(read('./deformation-audit.mjs'))!=='5f382aa7d755994370203b547c677e748c5f5e50')throw Error('audit source drift');
const bytes=read('../phoenix-wing-tail-separation-266/phoenix-fold-grip-266.glb'),rest=json('../phoenix-legs-265/rest-joints.json');
const tests=deformationSelfTest(),deformation=deformationAudit(bytes,rest,{keyStride:48}),crossings=crossingSummary(bytes,rest,{keyStride:120});
function compare(a,b,path){
 if(typeof a==='number'&&typeof b==='number'){if(!Number.isFinite(a)||Math.abs(a-b)>1e-9*Math.max(1,Math.abs(b)))throw Error('numeric drift '+path);return;}
 if(a!==null&&b!==null&&typeof a==='object'&&typeof b==='object'){
 const k=Object.keys(a).sort(),l=Object.keys(b).sort();if(JSON.stringify(k)!==JSON.stringify(l))throw Error('keys drift '+path);
 for(const n of k)compare(a[n],b[n],path+'.'+n);return;}
 if(a!==b)throw Error('value drift '+path);
}
compare(tests,e.selfTests,'selfTests');compare(deformation,e.deformation,'deformation');compare(crossings,e.crossings,'crossings');
console.log(JSON.stringify({status:'REPRODUCED_DIAGNOSTICS_NOT_ART_PASS',gate:'HOLD',deformationSamples:deformation.samples,crossingSamples:crossings.samples,baselineBlob:e.baselineBlob},null,2));
