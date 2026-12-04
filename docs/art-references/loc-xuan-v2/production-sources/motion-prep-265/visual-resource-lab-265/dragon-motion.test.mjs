// Run from any cwd: node dragon-motion.test.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseDragonRig} from '../dragon-fitted-reference.mjs';
import {deformDragonWithSecondary} from './dragon-motion.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const mesh=parseDragonRig(read('../../../../../../animation/creatures/dragonRigData.ts'));
const spine=JSON.parse(read('../existing-rig-audit.json')).dragon.spinePx;

function measure(mesh,spine){
 const orig=deformDragonWithSecondary(mesh,spine,0,0).vertices;
 const ar=(v,a,b,c)=>(v[b][0]-v[a][0])*(v[c][1]-v[a][1])-(v[b][1]-v[a][1])*(v[c][0]-v[a][0]);
 const results=[];
 for(const mode of ['baseline','inertial266']){
  let min=Infinity,max=0,flips=0,tail=0,head=0,boneError=0;
  for(let k=0;k<=180;k++){
   const {vertices:v,spine:s}=deformDragonWithSecondary(mesh,spine,k/180,.16,mode);
   for(let i=0;i<mesh.indices.length;i+=3){const [a,b,c]=mesh.indices.slice(i,i+3);const q=ar(v,a,b,c)/ar(orig,a,b,c);min=Math.min(min,q);max=Math.max(max,q);if(q<=0)flips++;}
   tail=Math.max(tail,Math.hypot(s.at(-1)[0]-spine.at(-1)[0],s.at(-1)[1]-spine.at(-1)[1]));
   head=Math.max(head,Math.hypot(s[0][0]-spine[0][0],s[0][1]-spine[0][1]));
   for(let i=1;i<s.length;i++)boneError=Math.max(boneError,Math.abs(Math.hypot(s[i][0]-s[i-1][0],s[i][1]-s[i-1][1])-Math.hypot(spine[i][0]-spine[i-1][0],spine[i][1]-spine[i-1][1])));
  }
  const a=deformDragonWithSecondary(mesh,spine,0,.16,mode).vertices,b=deformDragonWithSecondary(mesh,spine,1,.16,mode).vertices;
  const seam=Math.max(...a.map((p,i)=>Math.hypot(p[0]-b[i][0],p[1]-b[i][1])));
  results.push({mode,samples:181,minAreaRatio:min,maxAreaRatio:max,flips,tailExcursionPx:tail,headSpineDriftPx:head,maxBoneErrorPx:boneError,phaseSeamPx:seam});
 }
 return results;
}
const results=measure(mesh,spine);
const m=results[1];
assert.equal(m.flips,0);assert.ok(m.minAreaRatio>=.22);assert.ok(m.maxBoneErrorPx<1e-8);assert.ok(m.phaseSeamPx<1e-8);assert.ok(m.tailExcursionPx>results[0].tailExcursionPx);
console.log(JSON.stringify(results,null,2));
