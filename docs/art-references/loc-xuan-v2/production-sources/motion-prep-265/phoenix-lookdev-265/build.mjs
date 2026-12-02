import fs from 'node:fs';import {createHash} from 'node:crypto';import {specs,raster,encode,inspect} from './generate-plumage.mjs';
const m=JSON.parse(fs.readFileSync(new URL('./manifest.json',import.meta.url),'utf8'));
const hash=b=>createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex');
for(const s of specs){const name=s.part+'-'+s.kind+'.png',ref=m.maps.find(x=>x.name===name),p=raster(s),b=encode(s,p);inspect(s,p);if(!ref||hash(b)!==ref.gitBlob)throw Error('generator drift '+name);const path=new URL(name,import.meta.url);if(!fs.existsSync(path)&&process.argv.includes('--write-missing'))fs.writeFileSync(path,b,{flag:'wx'});if(hash(fs.readFileSync(path))!==ref.gitBlob)throw Error('asset drift '+name);console.log(name,'PASS');}
