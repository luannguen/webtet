import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {solveGrip,bakeGrip} from './grip-fit.mjs';
import {regression} from './regression.mjs';
import {measureClaws} from '../phoenix-claw-solid-266/claw-solid.mjs';
const read=p=>fs.readFileSync(new URL(p,import.meta.url));
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const e=JSON.parse(read('./grip-test.json')),r=JSON.parse(read('./regression-test.json'));
for(const [p,sha] of Object.entries(e.inputBlobs))if(hash(read('../'+p))!==sha)throw Error('input drift '+p);
for(const [p,sha] of [['./grip-fit.mjs',r.solverBlob],['./grip-test.json',r.fitReportBlob],['../phoenix-ankle-clearance-265/phoenix-ankle-clearance.glb',r.baselineBlob]])if(hash(read(p))!==sha)throw Error('baseline drift '+p);
const input=read('../phoenix-ik-265/phoenix-takeoff-legs.glb'),rest=JSON.parse(read('../phoenix-legs-265/rest-joints.json')),fit=JSON.parse(read('../phoenix-ankle-clearance-265/fit.json'));
function compare(a,b,p){if(typeof a==='number'){if(typeof b!=='number'||Math.abs(a-b)>1e-7)throw Error('numeric drift '+p);return;}if(a&&typeof a==='object'){if(!b||Object.keys(a).length!==Object.keys(b).length)throw Error('shape drift '+p);for(const k of Object.keys(a))compare(a[k],b[k],p+'.'+k);return;}if(a!==b)throw Error('value drift '+p);}
const grips=solveGrip(input,rest,fit);compare(grips,e.grips,'grips');
const c=bakeGrip(input,rest,fit,grips,e.releaseLift);compare({...c.stats,fittedMinReachMargin:c.fittedMinReachMargin},e.bake,'bake');
const contact=measureClaws(c.bytes,rest,fit);compare(contact,e.contact,'contact');
const reg=regression(read('../phoenix-ankle-clearance-265/phoenix-ankle-clearance.glb'),c.bytes,rest,fit);for(const k of Object.keys(reg))compare(reg[k],r[k],k);
if(process.argv.length>3)throw Error('usage: node build.mjs [OUTPUT.glb]');
if(process.argv[2])fs.writeFileSync(process.argv[2],c.bytes,{flag:'wx'});
console.log(JSON.stringify({contact:contact.summary,fit:c.fittedMinReachMargin,changed:reg.changed,outputBlob:hash(c.bytes),gate:'HOLD'},null,2));
