import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fullBake,audit} from '../phoenix-full-motion-265/full-motion.mjs';
import {verify} from '../phoenix-ik-265/bake-leg-clip.mjs';
import {makeSilhouetteAudit} from '../phoenix-roof-registration-265/roof-registration.mjs';
const [input,output]=process.argv.slice(2);if(!input||!output||input===output)throw Error('Usage: node build.mjs INPUT OUTPUT');
const c=JSON.parse(fs.readFileSync(new URL('./fit.json',import.meta.url),'utf8')),rest=JSON.parse(fs.readFileSync(new URL('../phoenix-legs-265/rest-joints.json',import.meta.url),'utf8')),b=fs.readFileSync(input);
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(hash(b)!==c.source.input)throw Error('input drift');
const r=fullBake(b,rest,c.motionOptions),fk=verify(b,r.bytes,rest,c.motionOptions);
function check(settings,limit,count){const views=['center','left','right','elevated'].map(p=>makeSilhouetteAudit(c,1440,900,p));const surface=audit(r.bytes,rest,{...settings,onPose:(t,g)=>views.forEach(v=>v.visit(t,g))});if(surface.roofHitSamples||surface.surfaceSamples!==count||views.some(v=>v.stats.samples!==count||v.stats.nonLegOverlapSamples||v.stats.legOverlapAfterReleaseSamples>limit))throw Error('clearance regression');return {surface,views:views.map(v=>v.stats)};}
const global=check({keyStride:8},0,241),dense=check({keyStride:2,timeRange:[1.45,2.1]},2,79);
if(hash(r.bytes)!==c.source.clip)throw Error('output drift');fs.writeFileSync(output,r.bytes,{flag:'wx'});console.log(JSON.stringify({fk,global,dense,outputBlob:hash(r.bytes)},null,2));
