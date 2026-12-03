import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {measureClaws} from './claw-solid.mjs';
const read=p=>fs.readFileSync(new URL(p,import.meta.url));
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const expected=JSON.parse(read('./contact-solid-test.json'));
for(const [p,sha] of Object.entries(expected.inputBlobs))if(hash(read('../'+p))!==sha)throw Error('input drift: '+p);
const result=measureClaws(read('../phoenix-ankle-clearance-265/phoenix-ankle-clearance.glb'),JSON.parse(read('../phoenix-legs-265/rest-joints.json')),JSON.parse(read('../phoenix-ankle-clearance-265/fit.json')));
function compare(a,b,path){if(typeof a==='number'){if(typeof b!=='number'||Math.abs(a-b)>1e-8)throw Error('numeric drift: '+path);return;}if(a&&typeof a==='object'){if(!b||Object.keys(a).length!==Object.keys(b).length)throw Error('shape drift: '+path);for(const k of Object.keys(a))compare(a[k],b[k],path+'.'+k);return;}if(a!==b)throw Error('drift: '+path);}
for(const k of Object.keys(result))compare(result[k],expected[k],k);
console.log(JSON.stringify(result,null,2));
