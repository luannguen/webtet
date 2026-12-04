// ART-08B4e: reproducible local export, no canonical overwrite.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {patchFlightCurl} from './flight-curl.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const e=JSON.parse(read('./publication-test.json'));
const input=read('../phoenix-junction-correction-266/phoenix-junction-corrected-266.glb');
const rest=JSON.parse(read('../phoenix-legs-265/rest-joints.json'));
if(blob(input)!==e.inputBlob)throw Error('input drift');
const candidate=patchFlightCurl(input,rest,e.parameters);
if(blob(candidate.bytes)!==e.outputBlob)throw Error('output drift');
const path=new URL('./phoenix-flight-curl-bilateral-266.glb',import.meta.url);
if(existsSync(path)){
 if(blob(readFileSync(path))!==e.outputBlob)throw Error('existing output drift; refusing overwrite');
}else writeFileSync(path,candidate.bytes,{flag:'wx'});
console.log(JSON.stringify({checkpoint:'ART-08B4e',verified:true,outputBlob:e.outputBlob,gate:'HOLD'}));
