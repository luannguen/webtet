import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {layers} from './generate-landscape.mjs';
const m=JSON.parse(fs.readFileSync(new URL('./manifest.json',import.meta.url),'utf8'));
for(const [name,s] of Object.entries(layers())){const b=Buffer.from(s),p=new URL('./'+name,import.meta.url),hash=x=>createHash('sha1').update('blob '+x.length+String.fromCharCode(0)).update(x).digest('hex'),r=m.assets.find(x=>x.name===name);if(!r||r.gitBlob!==hash(b)||r.bytes!==b.length||hash(fs.readFileSync(p))!==r.gitBlob)throw Error('asset drift '+name);console.log(name,'PASS');}
