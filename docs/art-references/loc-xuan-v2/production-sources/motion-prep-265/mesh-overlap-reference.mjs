// Positive-area triangle overlap via separating-axis theorem; touching boundaries excluded.
export function overlappingPairs(vertices,indices,eps=1e-7){
 const t=[];
 for(let i=0;i<indices.length;i+=3){
  const id=i/3,pts=indices.slice(i,i+3).map(j=>vertices[j]);
  t.push({id,pts,minX:Math.min(...pts.map(p=>p[0])),maxX:Math.max(...pts.map(p=>p[0])),minY:Math.min(...pts.map(p=>p[1])),maxY:Math.max(...pts.map(p=>p[1]))})
 }
 t.sort((a,b)=>a.minX-b.minX||a.id-b.id);
 const pairs=[];
 function separates(a,b){
  for(const tri of [a,b])for(let i=0;i<3;i++){
   const p=tri[i],q=tri[(i+1)%3],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy);
   if(l<=eps)continue;
   const nx=-dy/l,ny=dx/l;
   let loA=Infinity,hiA=-Infinity,loB=Infinity,hiB=-Infinity;
   for(const p of a){const d=p[0]*nx+p[1]*ny;loA=Math.min(loA,d);hiA=Math.max(hiA,d)}
   for(const p of b){const d=p[0]*nx+p[1]*ny;loB=Math.min(loB,d);hiB=Math.max(hiB,d)}
   if(Math.min(hiA,hiB)-Math.max(loA,loB)<=eps)return true;
  }
  return false;
 }
 for(let i=0;i<t.length;i++)for(let j=i+1;j<t.length&&t[j].minX<t[i].maxX-eps;j++){
  const a=t[i],b=t[j];if(Math.min(a.maxY,b.maxY)-Math.max(a.minY,b.minY)<=eps)continue;
  if(!separates(a.pts,b.pts))pairs.push([Math.min(a.id,b.id),Math.max(a.id,b.id)]);
 }
 return pairs;
}
export function overlapStress(mesh,pose,amps,steps=180){
 const rest=overlappingPairs(pose(0,0).vertices,mesh.indices),baseline=new Set(rest.map(p=>p.join(':')));
 return {restOverlapPairs:rest.length,samples:amps.map(amplitude=>{
 let maxPairs=0,maxNewPairs=0,posesWithNewOverlap=0;const uniqueNew=new Set();
 for(let i=0;i<=steps;i++){
 const pairs=overlappingPairs(pose(i/steps,amplitude).vertices,mesh.indices);
 const novel=pairs.filter(p=>!baseline.has(p.join(':')));
 maxPairs=Math.max(maxPairs,pairs.length);maxNewPairs=Math.max(maxNewPairs,novel.length);if(novel.length)posesWithNewOverlap++;novel.forEach(p=>uniqueNew.add(p.join(':')));
 }
 return {amplitude,poses:steps+1,maxPairs,maxNewPairs,posesWithNewOverlap,uniqueNewPairs:uniqueNew.size};
 })};
}
