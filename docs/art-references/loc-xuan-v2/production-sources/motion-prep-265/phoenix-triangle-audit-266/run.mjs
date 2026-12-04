// Reproduce ART-08A without touching production assets.
// node <path>/run.mjs [optional-output.json]
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {selfTest,triangleAudit} from './triangle-audit.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url));
const json=p=>JSON.parse(read(p).toString('utf8'));
const expected=json('./triangle-test.json');
for(const [p,sha] of Object.entries(expected.inputBlobs)){
 const b=read('../'+p),actual=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 if(actual!==sha)throw Error('input blob drift: '+p);
}
const b=read('../phoenix-prune-266/phoenix-pruned-266.glb'),rest=json('../phoenix-legs-265/rest-joints.json'),fit=json('../phoenix-ankle-clearance-265/fit.json');
const result={synthetic:selfTest(),coarse:triangleAudit(b,rest,fit,{keyStride:8}),release:triangleAudit(b,rest,fit,{keyStride:2,timeRange:[1.35,2.1]})};
for(const k of Object.keys(result))if(JSON.stringify(result[k])!==JSON.stringify(expected[k]))throw Error('report mismatch: '+k);
const report={...result,sourceComplete:false,gate:'HOLD',execution:'Node reproduction of sampled proxy triangle audit'};
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report,null,2));
