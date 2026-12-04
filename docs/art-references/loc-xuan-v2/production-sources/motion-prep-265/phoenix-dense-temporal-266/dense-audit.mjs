// ART-08B4a: resumable temporal diagnostics for pinned ART-08B3g GLB.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {prepare} from '../phoenix-full-motion-265/full-motion.mjs';
import {deformationAudit,deformationSelfTest} from '../phoenix-feather-deformation-266/deformation-audit.mjs';
import {selfCollisionAudit} from '../phoenix-self-collision-266/self-collision.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const json=p=>JSON.parse(read(p));
const hash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const must=(v,m)=>{if(!v)throw Error(m);};
const input='phoenix-junction-correction-266/phoenix-junction-corrected-266.glb';
const pinned='3555e91150ac94ece0b6d8e888fb2a3d6996a62b';
const e=json('phoenix-junction-correction-266/junction-test.json');
const b=read(input),rest=json('phoenix-legs-265/rest-joints.json');
must(hash(b)===pinned&&e.outputBlob===pinned,'candidate drift');
for(const [p,h] of Object.entries(e.inputBlobs))must(hash(read(p))===h,'dependency drift '+p);
const c=prepare(b,rest),clip=c.g.animations.at(-1),keys=c.read(clip.samplers[0].input).flat();
must(keys.length===1921&&keys[0]===0&&keys.at(-1)===8&&keys.every((t,i)=>!i||t>keys[i-1]),'clip timeline');
const times=Array.from({length:2*keys.length-1},(_,i)=>i%2?(keys[i>>1]+keys[(i>>1)+1])/2:keys[i>>1]);
const mid=(i,j)=>(times[i]+times[j])/2;
const numChunks=32,chunkSize=120;
function strainChunk(n){
 must(Number.isInteger(n)&&n>=0&&n<numChunks,'chunk index');
 const first=n*chunkSize,last=n===numChunks-1?times.length-1:first+chunkSize-1;
 const range=[first===0?0:mid(first-1,first),last===times.length-1?8:mid(last,last+1)];
 const d=deformationAudit(b,rest,{keyStride:1,substeps:2,timeRange:range});
 must(d.samples===last-first+1&&d.poses.every((v,i)=>Math.abs(v.t-times[first+i])<1e-9),'coverage mismatch');
 return {chunk:n,first,last,samples:d.samples,faces:d.uniqueRestFaces,faceSamples:d.faceSamples,
 severe:d.poses.reduce((s,p)=>s+p.severe,0),collapse:d.poses.reduce((s,p)=>s+p.nearCollapse,0),
 minArea:Math.min(...Object.values(d.byPrimitive).map(x=>x.minArea)),maxArea:Math.max(...Object.values(d.byPrimitive).map(x=>x.maxArea)),
 minEdge:Math.min(...Object.values(d.byPrimitive).map(x=>x.minEdge)),maxEdge:Math.max(...Object.values(d.byPrimitive).map(x=>x.maxEdge)),
 worst:Object.entries(d.byPrimitive).sort((a,b)=>b[1].score-a[1].score)[0][1].worst};
}
function collisionWindow(mode){
 const options=mode==='release'?{keyStride:1,substeps:2,timeRange:[1.4,1.5]}:{keyStride:24,substeps:1};
 const r=selfCollisionAudit(b,rest,options);
 must(r.samples===(mode==='release'?49:81),'collision sample coverage');
 return {samples:r.samples,firstPosePairs:r.firstPosePairs,peakPairs:r.peakPairs,testedPairs:r.testedPairs,regions:r.byRegion,poses:r.byPose,scope:r.scope};
}
const arg=process.argv[2]??'all';
const envelope={checkpoint:'ART-08B4a',gate:'HOLD',inputBlob:pinned,sourceComplete:false,artComplete:false,productionReady:false};
if(arg==='all'||arg==='strain'){
 deformationSelfTest();
 const chunks=Array.from({length:numChunks},(_,i)=>strainChunk(i));
 const samples=chunks.reduce((s,x)=>s+x.samples,0),faceSamples=chunks.reduce((s,x)=>s+x.faceSamples,0),severe=chunks.reduce((s,x)=>s+x.severe,0),collapse=chunks.reduce((s,x)=>s+x.collapse,0);
 must(samples===3841&&faceSamples===samples*chunks[0].faces&&chunks.every(x=>x.faces===chunks[0].faces),'total coverage');
 const result={...envelope,strain:{samples,faceSamples,severe,collapse,pass:severe===0&&collapse===0,chunks}};
 if(arg==='all')result.collision={full:collisionWindow('full'),release:collisionWindow('release')};
 console.log(JSON.stringify(result,null,2));
 if(severe||collapse)process.exitCode=1;
}else if(arg==='chunk'){
 const n=Number(process.argv[3]);const result=strainChunk(n);console.log(JSON.stringify({...envelope,strain:result},null,2));if(result.severe||result.collapse)process.exitCode=1;
}else if(arg==='collision'){
 const mode=process.argv[3]??'full';must(['full','release'].includes(mode),'collision mode');console.log(JSON.stringify({...envelope,collision:collisionWindow(mode)},null,2));
}else throw Error('usage: node dense-audit.mjs [all|strain|chunk N|collision full|collision release]');
// Crossing counts are diagnostics, not a pass. No continuous collision detection,
// coplanar/tangent/containment classification, normal inversion or GPU visual approval.
