// ART-03A: depth-bearing ridge collision candidate, NOT an approved roof asset.
import {reliefPoint,modelToWorld} from '../phoenix-roof-registration-265/roof-registration.mjs';
const EPS=1e-9;
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const assert=(v,m)=>{if(!v)throw Error(m);};
const lerp=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Explicit unapproved world-unit dimensions, not inferred from the relief image.
export const CANDIDATE_DIMENSIONS=Object.freeze({halfDepth:.24,eaveDrop:.16,thickness:.08});
export function buildRidgeSolid(config,dimensions=CANDIDATE_DIMENSIONS){
 const {halfDepth:w,eaveDrop:d,thickness:h}=dimensions;
 assert([w,d,h].every(v=>Number.isFinite(v)&&v>0),'invalid ridge dimensions');
 // Include the exact registered perch as a section; do not extrapolate across the source art.
 const pixels=[...config.ridge.map(p=>p.slice()),config.perchPixel.slice()].sort((a,b)=>a[0]-b[0]);
 assert(pixels.length>=3&&pixels.every((p,i)=>i===0||p[0]>pixels[i-1][0]),'ridge samples must increase in x');
 const crest=pixels.map(p=>reliefPoint(config,...p));
 assert(crest.every(finite)&&crest.every((p,i)=>i===0||p[0]>crest[i-1][0]),'invalid world ridge');
 const vertices=crest.flatMap(([x,y,z])=>[[x,y,z],[x,y-d,z+w],[x,y-d-h,z+w],[x,y-d-h,z-w],[x,y-d,z-w]]);
 const triangles=[];
 for(let i=0;i<crest.length-1;i++)for(let j=0;j<5;j++){
  const a=5*i+j,b=5*i+(j+1)%5,c=b+5,e=a+5;
  triangles.push([a,b,c],[a,c,e]);
 }
 const last=5*(crest.length-1);
 for(let j=1;j<4;j++)triangles.push([0,j+1,j],[last,last+j,last+j+1]);
 // Analytic convex cells reproduce the same mesh surface; use inequalities f(p)>=0.
 const cells=crest.slice(0,-1).map((a,i)=>{
  const b=crest[i+1],dx=b[0]-a[0];
  const evaluate=p=>{
   const u=(p[0]-a[0])/dx,y=lerp(a[1],b[1],u),z=lerp(a[2],b[2],u),q=p[2]-z;
   return [p[0]-a[0],b[0]-p[0],w-q,w+q,p[1]-(y-d-h),y-p[1]-d*q/w,y-p[1]+d*q/w];
  };
  return {evaluate};
 });
 function contains(p,tolerance=EPS){
  assert(finite(p)&&Number.isFinite(tolerance)&&tolerance>=0,'bad point/tolerance');
  return cells.some(c=>c.evaluate(p).every(x=>x>=-tolerance));
 }
 function verticalClearance(p){
  assert(finite(p),'bad point');
  const i=crest.findIndex((v,j)=>j<crest.length-1&&p[0]>=v[0]-EPS&&p[0]<=crest[j+1][0]+EPS);
  if(i<0)return null;
  const a=crest[i],b=crest[i+1],u=(p[0]-a[0])/(b[0]-a[0]),z=lerp(a[2],b[2],u),y=lerp(a[1],b[1],u);
  if(Math.abs(p[2]-z)>w+EPS)return null;
  return p[1]-(y-d*Math.abs(p[2]-z)/w);
 }
 // Exact line segment clipping against each linear cell, not sampled point detection.
 // Closed boundary contact counts as intersection. This is NOT full mesh CCD.
 function intersectSegment(a,b){
  assert(finite(a)&&finite(b),'bad segment');
  const intervals=[];
  for(const c of cells){
   const f=c.evaluate(a),g=c.evaluate(b);let lo=0,hi=1;
   for(let k=0;k<f.length;k++){
    const slope=g[k]-f[k];
    if(Math.abs(slope)<=EPS){if(f[k]<-EPS){lo=1;hi=0;break;}continue;}
    const t=-f[k]/slope;
    if(slope>0)lo=Math.max(lo,t);else hi=Math.min(hi,t);
    if(lo>hi+EPS)break;
   }
   if(lo<=hi+EPS&&hi>=0&&lo<=1)intervals.push([Math.max(0,Math.min(1,lo)),Math.max(0,Math.min(1,hi))]);
  }
  intervals.sort((a,b)=>a[0]-b[0]);const merged=[];
  for(const i of intervals){const last=merged.at(-1);if(last&&i[0]<=last[1]+EPS)last[1]=Math.max(last[1],i[1]);else merged.push(i.slice());}
  return merged;
 }
 return {vertices,triangles,crest,pixels,dimensions:{...dimensions},contains,verticalClearance,intersectSegment};
}
export function auditSolid(solid){
 const {vertices:v,triangles:t}=solid,edges=new Map(),origin=v[0];let volume=0,minArea=Infinity;
 for(const [a,b,c] of t){
  const p=sub(v[a],origin),q=sub(v[b],origin),r=sub(v[c],origin);
  minArea=Math.min(minArea,Math.hypot(...cross(sub(q,p),sub(r,p)))/2);
  volume+=dot(p,cross(q,r))/6;
  for(const [i,j] of [[a,b],[b,c],[c,a]]){const key=i<j?i+':'+j:j+':'+i,e=edges.get(key)??[0,0];e[0]++;e[1]+=i<j?1:-1;edges.set(key,e);}
 }
 const badEdges=[...edges.values()].filter(([n,w])=>n!==2||w!==0).length;
 const {halfDepth:w,eaveDrop:d,thickness:h}=solid.dimensions;
 const expectedVolume=w*(d+2*h)*(solid.crest.at(-1)[0]-solid.crest[0][0]);
 assert(badEdges===0&&minArea>EPS&&volume>0&&Math.abs(volume-expectedVolume)<1e-8,'solid topology/volume regression');
 assert(v.length-edges.size+t.length===2,'non-spherical topology');
 return {vertices:v.length,triangles:t.length,edges:edges.size,badEdges,euler:v.length-edges.size+t.length,minArea,volume,expectedVolume};
}
// Adapter for the actual decoded skin audit callback. Keep physical and projected results separate.
// A vertex trajectory chord hit is diagnostic, not proof of triangle-level continuous collision.
export function createRidgeAudit(config,solid){
 const prior=new Map(),groups={};let samples=0,previousTime=-Infinity;
 return {groups,get samples(){return samples;},visit(t,skinGroups){
  assert(Number.isFinite(t)&&t>previousTime,'nonmonotonic pose time');previousTime=t;samples++;
  for(const group of skinGroups){
   const points=group.points.map(p=>modelToWorld(config,p)),last=prior.get(group.name);
   assert(!last||last.length===points.length,'skin vertex count changed');
   const r=groups[group.name]??={insideVertexSamples:0,sweptChordHitSamples:0,maxVerticalPenetration:0};
   let inside=false,swept=false;
   for(let i=0;i<points.length;i++){
    const p=points[i];if(solid.contains(p)){inside=true;r.maxVerticalPenetration=Math.max(r.maxVerticalPenetration,-(solid.verticalClearance(p)??0));}
    if(last&&solid.intersectSegment(last[i],p).length)swept=true;
   }
   if(inside)r.insideVertexSamples++;if(swept)r.sweptChordHitSamples++;
   prior.set(group.name,points);
  }
 }};
}
export function testRidge(config){
 const s=buildRidgeSolid(config),top=auditSolid(s),p=reliefPoint(config,...config.perchPixel),{halfDepth:w,eaveDrop:d,thickness:h}=s.dimensions;
 const delta=(x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
 const checks={
  perchOnCrest:s.contains(p)&&Math.abs(s.verticalClearance(p))<EPS,
  aboveOutside:!s.contains(delta(0,.02,0)),
  belowInside:s.contains(delta(0,-d*.5,0)),
  undersideOutside:!s.contains(delta(0,-d-h-.02,0)),
  lateralOutside:!s.contains(delta(0,-d,w+.02)),
  eaveSurface:s.contains(delta(0,-d,w)),
  endOutside:!s.contains([s.crest[0][0]-.01,p[1],p[2]]),
  verticalCrossing:false,lateralCrossing:false,miss:false,zeroLengthInside:false
 };
 const a=s.intersectSegment(delta(0,.10,0),delta(0,-d-h-.10,0));
 checks.verticalCrossing=a.length===1&&Math.abs(a[0][0]-.10/(d+h+.20))<EPS&&Math.abs(a[0][1]-(.10+d+h)/(d+h+.20))<EPS;
 const b=s.intersectSegment(delta(0,-d-h*.5,-2*w),delta(0,-d-h*.5,2*w));
 checks.lateralCrossing=b.length===1&&Math.abs(b[0][0]-.25)<EPS&&Math.abs(b[0][1]-.75)<EPS;
 checks.miss=s.intersectSegment(delta(0,.10,-2*w),delta(0,.10,2*w)).length===0;
 checks.zeroLengthInside=s.intersectSegment(delta(0,-d*.5,0),delta(0,-d*.5,0)).length===1;
 assert(Object.values(checks).every(Boolean),'ridge regression: '+JSON.stringify(checks));
 return {status:'CLOSED_RIDGE_PROXY_NUMERIC_PASS_VISUAL_HOLD',topology:top,checks,perchWorld:p,dimensions:s.dimensions,scope:'Trace-registered closed ridge candidate; depth and cross-section require art calibration. No GLB pose audit, triangle-level creature collision, load-bearing grip or browser approval.'};
}
