import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {lacquerCandidate} from './lacquer.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const report=JSON.parse(read('./publication-test.json'));
const input=read('../phoenix-flight-curl-266/phoenix-flight-curl-bilateral-266.glb');
if(blob(input)!==report.inputBlob)throw Error('input drift');
const out=lacquerCandidate(input);
if(blob(out.bytes)!==report.outputBlob)throw Error('output drift');
const path=new URL('./phoenix-lacquer-266.glb',import.meta.url);
if(existsSync(path)){
 if(blob(readFileSync(path))!==report.outputBlob)throw Error('existing output drift');
}else writeFileSync(path,out.bytes,{flag:'wx'});
console.log(JSON.stringify(out.report,null,2));
