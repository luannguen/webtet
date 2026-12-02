import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {clawContact} from './claw-contact.mjs';
const read=p=>JSON.parse(fs.readFileSync(new URL(p,import.meta.url),'utf8'));
const bytes=fs.readFileSync(new URL('../phoenix-ankle-clearance-265/phoenix-ankle-clearance.glb',import.meta.url));
const cfg=read('../phoenix-ankle-clearance-265/fit.json');
const blob=createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex');
if(blob!==cfg.source.clip)throw Error('input drift');
const report=clawContact(bytes,read('../phoenix-legs-265/rest-joints.json'),cfg);
const expected=read('./contact-test.json');
function check(a,b,path='report'){
 if(typeof a==='number'){if(typeof b!=='number'||Math.abs(a-b)>1e-7*Math.max(1,Math.abs(a)))throw Error(path+' mismatch');}
 else if(a!==null&&typeof a==='object'){for(const k of Object.keys(a))check(a[k],b?.[k],path+'.'+k);}
 else if(a!==b)throw Error(path+' mismatch');
}
check(report,expected);console.log(JSON.stringify({...report,inputBlob:blob},null,2));
