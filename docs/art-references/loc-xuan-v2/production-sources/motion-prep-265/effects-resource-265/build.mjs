import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {specs,raster,png,inspect} from './generate-textures.mjs';
const manifest=JSON.parse(fs.readFileSync(new URL('./manifest.json',import.meta.url),'utf8'));
const write=process.argv.includes('--write-missing');
for(const s of specs){
 const pixels=raster(s),data=png(s,pixels),r=manifest.resources.find(x=>x.name===s.name);
 inspect(s,pixels);
 const hash=b=>createHash('sha1').update('blob '+b.length+String.fromCharCode(0)).update(b).digest('hex');
 if(!r||hash(data)!==r.gitBlob||data.length!==r.bytes)throw Error('generator drift '+s.name);
 const target=new URL('./'+s.name,import.meta.url);
 if(!fs.existsSync(target)){if(!write)throw Error('missing '+s.name);fs.writeFileSync(target,data,{flag:'wx'});}
 if(hash(fs.readFileSync(target))!==r.gitBlob)throw Error('asset drift '+s.name);
 console.log(s.name,r.gitBlob,'PASS');
}
