import {readFileSync,statSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../../../../../../',import.meta.url));
const inv=JSON.parse(readFileSync(new URL('./inventory.json',import.meta.url),'utf8'));
const errors=[];
for(const p of new Set(inv.importEdges.map(e=>e.path)))if(!existsSync(path.join(root,p)))errors.push('missing '+p);
for(const e of inv.binary){
 const p=path.join(root,e.path);if(!existsSync(p))continue;
 const buf=readFileSync(p),sha=createHash('sha1').update('blob '+buf.length+'\0').update(buf).digest('hex');
 if(statSync(p).size!==e.bytes||sha!==e.gitBlob)errors.push('blob drift '+e.path);
}
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
else console.log('ART-14 inventory PASS: '+inv.binary.length+' pinned binary resources; visual and build gates remain separate.');
