import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {sweepRelease,bakeRelease} from './release-profile.mjs';
import {bakeGrip} from '../phoenix-grip-fit-266/grip-fit.mjs';
import {measureClaws} from '../phoenix-claw-solid-266/claw-solid.mjs';
import {regression} from '../phoenix-grip-fit-266/regression.mjs';
const read=p=>fs.readFileSync(new URL(p,import.meta.url));
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const e=JSON.parse(read('./release-test.json')),r=JSON.parse(read('./regression-test.json'));
for(const report of [e,r])for(const [p,sha] of Object.entries(report.inputBlobs))if(hash(read('../'+p))!==sha)throw Error('input drift '+p);
const input=read('../phoenix-ik-265/phoenix-takeoff-legs.glb'),rest=JSON.parse(read('../phoenix-legs-265/rest-joints.json')),fit=JSON.parse(read('../phoenix-ankle-clearance-265/fit.json')),grips=JSON.parse(read('../phoenix-grip-fit-266/grip-test.json')).grips;
function compare(a,b,p){if(typeof a==='number'){if(typeof b!=='number'||Math.abs(a-b)>1e-7)throw Error('numeric drift '+p);return;}if(a&&typeof a==='object'){if(!b||Object.keys(a).length!==Object.keys(b).length)throw Error('shape drift '+p);for(const k of Object.keys(a))compare(a[k],b[k],p+'.'+k);return;}if(a!==b)throw Error('value drift '+p);}
const s=sweepRelease(input,rest,fit,grips);compare(s.trials,e.trials,'trials');compare(s.selected,e.selected,'selected');
const c=bakeRelease(input,rest,fit,grips,s.selected.profile),contact=measureClaws(c.bytes,rest,fit);compare(contact,e.decoded.contact,'contact');compare(c.fittedMinReachMargin,e.decoded.fittedMinReachMargin,'margin');
const proof=regression(bakeGrip(input,rest,fit,grips,.10).bytes,c.bytes,rest,fit);for(const k of Object.keys(proof))compare(proof[k],r[k],k);
if(process.argv.length>3)throw Error('usage: node build.mjs [OUTPUT.glb]');if(process.argv[2])fs.writeFileSync(process.argv[2],c.bytes,{flag:'wx'});
console.log(JSON.stringify({selected:s.selected,outputBlob:hash(c.bytes),gate:'HOLD'},null,2));
