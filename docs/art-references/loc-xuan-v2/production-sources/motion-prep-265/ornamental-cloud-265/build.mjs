import fs from 'node:fs';import {createHash} from 'node:crypto';import {raster,png,inspect} from './generate-cloud.mjs';
const c=JSON.parse(fs.readFileSync(new URL('./manifest.json',import.meta.url),'utf8')),p=raster(c.width,c.height),b=png(c.width,c.height,p);
const sha=x=>createHash('sha1').update('blob '+x.length+String.fromCharCode(0)).update(x).digest('hex');
inspect(c.width,c.height,p);if(sha(b)!==c.gitBlob)throw Error('generator drift');const u=new URL(c.name,import.meta.url);if(!fs.existsSync(u)&&process.argv.includes('--write-missing'))fs.writeFileSync(u,b,{flag:'wx'});if(sha(fs.readFileSync(u))!==c.gitBlob)throw Error('file drift');console.log('ORNAMENTAL_CLOUD_PASS');
