// Rebuild committed candidate from pinned upstream GLB, never overwrite runtime.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {patchLegTracks} from '../phoenix-bilateral-grip-266/bilateral-grip.mjs';
import {patchFold,verifyFold,summarize,roofCheck} from './fold-separation.mjs';
import {measureClaws} from '../phoenix-claw-solid-266/claw-solid.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url)),json=p=>JSON.parse(read(p).toString('utf8')),hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const e=json('./fold-test.json'),g=json('../phoenix-bilateral-grip-266/bilateral-test.json');
for(const [p,h] of Object.entries(e.inputBlobs))if(hash(read('../'+p))!==h)throw Error('input drift '+p);
const raw=read('../phoenix-prune-266/phoenix-pruned-266.glb'),rest=json('../phoenix-legs-265/rest-joints.json'),fit=json('../phoenix-ankle-clearance-265/fit.json');
const b=patchLegTracks(raw,rest,fit,g.search.grips,g.profile).bytes,c=patchFold(b,rest,e.p),reg=verifyFold(b,c,rest);
const expected='8f03bf557dd39019b961c7c95a491db77f39da7d';
if(hash(c)!==expected||hash(read('./phoenix-fold-grip-266.glb'))!==expected)throw Error('candidate blob drift');
const s=summarize(c,rest,{keyStride:12,timeRange:[0,2.1]}),roof=roofCheck(c,rest,fit,{keyStride:2,timeRange:[0,2.1]}),contact=measureClaws(c,rest,fit).summary;
if(s.peak||s.legPeak||roof.plantedHitGroups.length||roof.postReleaseHitGroups.length||roof.nonLegOverlap.some(v=>v.samples)||contact.plantedClawsNearTop.length!==8||contact.plantedClawsPenetrating.length||contact.postReleaseClawsInside.length||contact.postReleaseClawsSwept.length)throw Error('sampled regression');
if(process.argv.length>3)throw Error('usage: node build.mjs [OUTPUT.glb]');
if(process.argv[2])writeFileSync(process.argv[2],c,{flag:'wx'});
console.log(JSON.stringify({blob:expected,reg,roof,contact,gate:'HOLD'},null,2));
