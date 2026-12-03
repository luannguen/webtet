// Reproduce ART-08B using exact pinned inputs. No production writes.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {selfTest,selfCollisionAudit} from './self-collision.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url));
const json=p=>JSON.parse(read(p).toString('utf8'));
const expected=json('./self-collision-test.json');
for(const [p,sha] of Object.entries(expected.inputBlobs)){
 const b=read('../'+p),actual=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 if(actual!==sha)throw Error('input blob drift: '+p);
}
const b=read('../phoenix-prune-266/phoenix-pruned-266.glb'),rest=json('../phoenix-legs-265/rest-joints.json');
const result={synthetic:selfTest(),coarse:selfCollisionAudit(b,rest,{keyStride:80}),release:selfCollisionAudit(b,rest,{keyStride:12,timeRange:[1.35,2.1]})};
// Floating point implementations may differ in last bits; compare recursively.
function same(a,b,k='root'){
 if(typeof a==='number'&&typeof b==='number'){if(!Number.isFinite(a)||Math.abs(a-b)>1e-9*Math.max(1,Math.abs(b)))throw Error('numeric drift '+k);return;}
 if(a&&b&&typeof a==='object'&&typeof b==='object'){if(JSON.stringify(Object.keys(a))!==JSON.stringify(Object.keys(b)))throw Error('keys drift '+k);for(const p of Object.keys(a))same(a[p],b[p],k+'.'+p);return;}
 if(a!==b)throw Error('value drift '+k);
}
for(const k of Object.keys(result))same(result[k],expected[k],k);
const report={...result,gate:'HOLD',sourceComplete:false,execution:'Node reproduction'};
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report,null,2));
