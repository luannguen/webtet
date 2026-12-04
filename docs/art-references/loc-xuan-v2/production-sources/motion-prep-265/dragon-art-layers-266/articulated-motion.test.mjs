import {readFileSync} from 'node:fs';
import {parseDragonRig} from '../dragon-fitted-reference.mjs';
import {deformDragonWithSecondary} from '../visual-resource-lab-265/dragon-motion.mjs';
import {prepareArticulation,deformArticulated} from './articulated-motion.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const mesh=parseDragonRig(read('../../../../../../animation/creatures/dragonRigData.ts'));
const spine=JSON.parse(read('../existing-rig-audit.json')).dragon.spinePx;
const prepared=prepareArticulation(mesh,JSON.parse(read('./contours.json')));
function verify(mesh,spine,prepared){
 const orig=deformDragonWithSecondary(mesh,spine,0,0).vertices;
 const area=(v,a,b,c)=>(v[b][0]-v[a][0])*(v[c][1]-v[a][1])-(v[b][1]-v[a][1])*(v[c][0]-v[a][0]);
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const results=[];
 for(const amp of [.06,.11,.16]){
  let min=Infinity,max=0,flips=0,extra=0,baseMin=Infinity;
  const partMax=Object.fromEntries(prepared.parts.map(p=>[p.id,0]));
  for(let k=0;k<=360;k++){
   const phase=k/360,b=deformDragonWithSecondary(mesh,spine,phase,amp).vertices,v=deformArticulated(mesh,spine,prepared,phase,amp).vertices;
   for(let i=0;i<mesh.indices.length;i+=3){const [a,c,d]=mesh.indices.slice(i,i+3),ar=area(orig,a,c,d),q=area(v,a,c,d)/ar;min=Math.min(min,q);max=Math.max(max,q);baseMin=Math.min(baseMin,area(b,a,c,d)/ar);if(q<=0)flips++;}
   for(let i=0;i<v.length;i++){const delta=dist(v[i],b[i]);extra=Math.max(extra,delta);for(const p of prepared.parts)if(p.influences[i].w>.4)partMax[p.id]=Math.max(partMax[p.id],delta);}
  }
  const a=deformArticulated(mesh,spine,prepared,0,amp).vertices,b=deformArticulated(mesh,spine,prepared,1,amp).vertices;
  const seam=Math.max(...a.map((p,i)=>dist(p,b[i])));
  if(flips||min<.22||seam>1e-8)throw Error('deformation gate '+amp);
  results.push({amp,samples:361,minAreaRatio:min,baselineMinAreaRatio:baseMin,maxAreaRatio:max,flips,maxAddedMotionPx:extra,phaseSeamPx:seam,regionNetMotionPx:partMax});
 }
 const rest=deformArticulated(mesh,spine,prepared,.42,0).vertices;
 if(rest.some((p,i)=>dist(p,orig[i])>1e-8))throw Error('rest identity');
 return results;
}
console.log(JSON.stringify(verify(mesh,spine,prepared),null,2));
