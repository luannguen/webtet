import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {bake,verify} from './bake-leg-clip.mjs';
const [input,output]=process.argv.slice(2);
if(!input||!output||input===output)throw Error('Usage: node build.mjs input.glb output.glb');
const b=fs.readFileSync(input),rest=JSON.parse(fs.readFileSync(new URL('../phoenix-legs-265/rest-joints.json',import.meta.url),'utf8'));
if(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!=='469db8d9040989b38b25ba01b53dd3077fe57d83')throw Error('input blob mismatch');
const r=bake(b,rest),report=verify(b,r.bytes,rest);fs.writeFileSync(output,r.bytes,{flag:'wx'});console.log(JSON.stringify(report,null,2));
