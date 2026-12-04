import {readFileSync,writeFileSync} from 'node:fs';
import {anticipate} from './anticipate.mjs';
const input=readFileSync(new URL('../phoenix-folded-perch-266/phoenix-folded-perch-266.glb',import.meta.url));
const a=anticipate(input),b=anticipate(input);
if(!Buffer.from(a.bytes).equals(Buffer.from(b.bytes)))throw Error('nondeterministic output');
writeFileSync(new URL('./phoenix-anticipation-266.glb',import.meta.url),a.bytes);
console.log(JSON.stringify(a.report,null,2));
