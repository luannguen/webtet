import {readFileSync} from 'node:fs';
import {jointPose,transform,patchStrength} from './joint-motion.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
function check(layers,parents,entries){
 const fail=x=>{throw Error(x)};
 const zero=jointPose(layers,parents),id=[1,0,0,1,0,0];
 for(const mat of Object.values(zero.matrices))if(mat.some((x,i)=>Math.abs(x-id[i])>1e-10))fail('rest identity');
 if(entries.some(p=>patchStrength(zero.angles[p.child],p.maxDeg)!==0))fail('rest patch');
 const summary={poses:0,maxPivotErrorPx:0,maxJointAngleDeg:0,maxPatchStrength:0};
 for(let k=0;k<=240;k++){
  const pose=jointPose(layers,parents,{phase:k/240,animated:true});
  for(const p of layers){
   const parent=parents[p.id],p0=parent?transform(pose.matrices[parent],p.pivotSource):p.pivotSource,p1=transform(pose.matrices[p.id],p.pivotSource);
   summary.maxPivotErrorPx=Math.max(summary.maxPivotErrorPx,Math.hypot(p0[0]-p1[0],p0[1]-p1[1]));
   summary.maxJointAngleDeg=Math.max(summary.maxJointAngleDeg,Math.abs(pose.angles[p.id]));
  }
  for(const p of entries)summary.maxPatchStrength=Math.max(summary.maxPatchStrength,patchStrength(pose.angles[p.child],p.maxDeg));
  summary.poses++;
 }
 if(summary.maxPivotErrorPx>1e-8||summary.maxJointAngleDeg>8||summary.maxPatchStrength>1)fail('motion bounds');
 const a=jointPose(layers,parents,{phase:0,animated:true}),b=jointPose(layers,parents,{phase:1,animated:true});
 for(const p of layers)if(a.matrices[p.id].some((x,i)=>Math.abs(x-b.matrices[p.id][i])>1e-8))fail('phase seam');
 return summary;
}
console.log(JSON.stringify(check(read('./manifest.json').layers,read('./underpaint-manifest.json').parents,read('./underpaint-manifest.json').patches),null,2));
