// ART-08A: static indexed triangle vs closed ridge cells; offline only.
// Clipping the entire triangle catches intersections with all vertices outside.
// Does not establish continuous collision detection or final art approval.
import {prepare,audit} from '../phoenix-full-motion-265/full-motion.mjs';
import {buildRidgeSolid} from '../phoenix-roof-solid-266/ridge-solid.mjs';
import {modelToWorld} from '../phoenix-roof-registration-265/roof-registration.mjs';
import {RELEASE} from '../phoenix-takeoff-265/takeoff-reference.mjs';
const EPS=1e-9;
const must=(v,m)=>{if(!v)throw Error(m);};
export function clipPolygon(poly,planes,eps=EPS){
 for(const f of planes){
  const next=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],fa=f(a)+eps,fb=f(b)+eps;
   if(fa>=0)next.push(a);
   if((fa>=0)!==(fb>=0)){const u=fa/(fa-fb);next.push(a.map((x,j)=>x+u*(b[j]-x)));}
  }
  poly=next;if(!poly.length)break;
 }
 return poly;
}
export function ridgeCells(solid){
 const {halfDepth:w,eaveDrop:d,thickness:h}=solid.dimensions;
 return solid.crest.slice(0,-1).map((a,i)=>{
  const b=solid.crest[i+1],dx=b[0]-a[0],y=p=>a[1]+(b[1]-a[1])*(p[0]-a[0])/dx,z=p=>p[2]-(a[2]+(b[2]-a[2])*(p[0]-a[0])/dx);
  return {lo:[a[0],Math.min(a[1],b[1])-d-h,Math.min(a[2],b[2])-w],hi:[b[0],Math.max(a[1],b[1]),Math.max(a[2],b[2])+w],planes:[p=>p[0]-a[0],p=>b[0]-p[0],p=>w-z(p),p=>w+z(p),p=>p[1]-y(p)+d+h,p=>y(p)-p[1]-d*z(p)/w,p=>y(p)-p[1]+d*z(p)/w]};
 });
}
export function triangleHits(tri,cells){
 const lo=[0,1,2].map(k=>Math.min(tri[0][k],tri[1][k],tri[2][k])),hi=[0,1,2].map(k=>Math.max(tri[0][k],tri[1][k],tri[2][k]));
 return cells.some(c=>lo.every((x,k)=>x<=c.hi[k]+EPS&&hi[k]>=c.lo[k]-EPS)&&clipPolygon(tri,c.planes).length>0);
}
export function selfTest(){
 const solid={crest:[[0,0,0],[1,0,0]],dimensions:{halfDepth:1,eaveDrop:1,thickness:1}},cells=ridgeCells(solid);
 const checks={
 inside:triangleHits([[.3,-1,0],[.4,-1,0],[.3,-1,.2]],cells),
 crossingAllVerticesOutside:triangleHits([[-2,-1,0],[2,-1,-2],[2,-1,2]],cells),
 enclosesSection:triangleHits([[-3,-1,-4],[4,-1,-4],[.5,-1,5]],cells),
 boundary:triangleHits([[.2,0,0],[.8,0,0],[.5,.3,0]],cells),
 above:!triangleHits([[.2,.01,0],[.8,.01,0],[.5,.1,0]],cells),
 aabbFalsePositive:!triangleHits([[.2,-.1,.8],[.8,-.1,.8],[.5,-.2,.7]],cells),
 outsideEnd:!triangleHits([[2,-1,0],[3,-1,0],[2,-1,.2]],cells)
 };must(Object.values(checks).every(Boolean),'synthetic regression '+JSON.stringify(checks));return checks;
}
export function triangleAudit(bytes,rest,fit,options={}){
 const {g,read}=prepare(bytes,rest),solid=buildRidgeSolid(fit),cells=ridgeCells(solid),topology=new Map();
 for(const n of g.nodes){if(n.mesh===undefined||n.skin===undefined)continue;const mesh=g.meshes[n.mesh];for(const [i,p] of mesh.primitives.entries()){
  must((p.mode??4)===4&&p.indices!==undefined,'indexed triangles required');
  const idx=read(p.indices).flat(),unique=[...new Set(idx)],map=new Map(unique.map((v,k)=>[v,k])),name=mesh.name+':'+i;
  must(idx.length%3===0&&!topology.has(name),'invalid topology '+name);
  const tris=[];for(let j=0;j<idx.length;j+=3)tris.push(idx.slice(j,j+3).map(v=>map.get(v)));
  topology.set(name,{tris,vertices:unique.length,material:g.materials[p.material]?.name});
 }}
 const groups=Object.fromEntries([...topology].map(([name,v])=>[name,{triangles:v.tris.length,vertices:v.vertices,material:v.material,plantedHitSamples:0,postReleaseHitSamples:0,maxHitTriangles:0,firstPostReleaseHit:null,lastPostReleaseHit:null,vertexOnlyMissSamples:0}]));
 let count=0;const a=audit(bytes,rest,{...options,onPose(t,poses){
  count++;for(const pose of poses){const top=topology.get(pose.name),r=groups[pose.name];must(top&&pose.points.length===top.vertices,'vertex order/count mismatch');
   const points=pose.points.map(p=>modelToWorld(fit,p));let hits=0;
   for(const ids of top.tris)if(triangleHits(ids.map(i=>points[i]),cells))hits++;
   if(!hits)continue;r.maxHitTriangles=Math.max(r.maxHitTriangles,hits);
   if(!points.some(p=>solid.contains(p)))r.vertexOnlyMissSamples++;
   if(t<=RELEASE+1e-7)r.plantedHitSamples++;else{r.postReleaseHitSamples++;r.firstPostReleaseHit??=t;r.lastPostReleaseHit=t;}
  }
 }});
 must(count===a.surfaceSamples,'coverage mismatch');
 return {samples:count,keyStride:a.keyStride,substeps:a.substeps,timeRange:options.timeRange??null,dimensions:solid.dimensions,groups,postReleaseHitGroups:Object.keys(groups).filter(k=>groups[k].postReleaseHitSamples>0),scope:'Static triangle vs provisional ridge at sampled poses, rigid FK from existing audit. Contact counts as hit; no triangle CCD, self-collision, real roof or visual QA.'};
}
