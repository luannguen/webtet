import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fullBake,audit} from './full-motion.mjs';
import {verify} from '../phoenix-ik-265/bake-leg-clip.mjs';
const [input,output]=process.argv.slice(2);
if(!input||!output||input===output)throw Error('Usage: node build.mjs input.glb output.glb');
const b=fs.readFileSync(input),rest=JSON.parse(fs.readFileSync(new URL('../phoenix-legs-265/rest-joints.json',import.meta.url),'utf8'));
if(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!=='22d6a03d5a4ddd5a9b0ef09180fe1ef8ffda4f9b')throw Error('input blob mismatch');
const r=fullBake(b,rest),fk=verify(b,r.bytes,rest),surface=audit(r.bytes,rest);fs.writeFileSync(output,r.bytes,{flag:'wx'});console.log(JSON.stringify({fk,surface},null,2));
