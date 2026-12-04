// ART-08B: proper noncoplanar self-intersection diagnostics for the actual rig.
// Prep only. Intentional feather layering and attachment intersections need art review.
import {prepare,audit} from '../phoenix-full-motion-265/full-motion.mjs';
const EPS=1e-7;
const must=(v,m)=>{if(!v)throw Error(m);};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const l=Math.hypot(...a);return l>EPS?a.map(x=>x/l):null;};
function interval(tri,ds,axis){
 const values=[];
 for(let i=0;i<3;i++){
  const j=(i+1)%3,a=ds[i],b=ds[j];
  if(Math.abs(a)<=EPS)values.push(dot(tri[i],axis));
  if((a>EPS&&b< -EPS)||(a< -EPS&&b>EPS)){
   const u=a/(a-b);values.push(dot(tri[i],axis)+u*dot(sub(tri[j],tri[i]),axis));
  }
 }
 return values.length?[Math.min(...values),Math.max(...values)]:null;
}
// A proper intersection crosses the interior of both triangle planes and has
// positive segment length. Coplanar/edge-only/tangent contacts are not classified.
export function crossingLength(a,b){
 const na=unit(cross(sub(a[1],a[0]),sub(a[2],a[0]))),nb=unit(cross(sub(b[1],b[0]),sub(b[2],b[0])));
 if(!na||!nb)return 0;
 const da=a.map(p=>dot(sub(p,b[0]),nb)),db=b.map(p=>dot(sub(p,a[0]),na));
 if(Math.min(...da)>=-EPS||Math.max(...da)<=EPS||Math.min(...db)>=-EPS||Math.max(...db)<=EPS)return 0;
 const axis=unit(cross(na,nb));if(!axis)return 0;
 const ia=interval(a,da,axis),ib=interval(b,db,axis);
 if(!ia||!ib)return 0;
 const length=Math.min(ia[1],ib[1])-Math.max(ia[0],ib[0]);
 return length>EPS?length:0;
}
function box(p){return {lo:[0,1,2].map(k=>Math.min(...p.map(v=>v[k]))),hi:[0,1,2].map(k=>Math.max(...p.map(v=>v[k])))};}
function overlap(a,b){return a.lo.every((x,k)=>x<=b.hi[k]+EPS&&b.lo[k]<=a.hi[k]+EPS);}
function tree(items){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const a of items)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],a.lo[k]);hi[k]=Math.max(hi[k],a.hi[k]);}
 if(items.length<=8)return {lo,hi,items};
 const k=[0,1,2].reduce((a,b)=>hi[b]-lo[b]>hi[a]-lo[a]?b:a);
 items.sort((a,b)=>(a.lo[k]+a.hi[k])-(b.lo[k]+b.hi[k])||a.id-b.id);
 const mid=items.length>>1;return {lo,hi,left:tree(items.slice(0,mid)),right:tree(items.slice(mid))};
}
function visit(n,a,fn){
 if(!overlap(n,a))return;
 if(n.items){for(const b of n.items)if(b.id>a.id&&overlap(a,b))fn(b);return;}
 visit(n.left,a,fn);visit(n.right,a,fn);
}
export function selfTest(){
 const a=[[0,0,0],[2,0,0],[0,2,0]],b=[[.5,.5,-1],[.5,.5,1],[.5,1.5,0]];
 const checks={proper:Math.abs(crossingLength(a,b)-1)<EPS,symmetric:Math.abs(crossingLength(a,b)-crossingLength(b,a))<EPS,
  coplanarExcluded:crossingLength(a,a)===0,parallel:crossingLength(a,a.map(p=>[p[0],p[1],1]))===0,
  edgeOnly:crossingLength(a,[[0,0,-1],[0,0,1],[0,2,0]])===0,
  disjoint:crossingLength(a,b.map(p=>[p[0]+3,p[1],p[2]]))===0,
  degenerate:crossingLength(a,[[0,0,0],[0,0,0],[0,0,0]])===0};
 const all=[a,b,[[10,10,10],[11,10,10],[10,11,10]]].map((p,id)=>({id,p,...box(p)})),pairs=[];
 const t=tree(all.slice());for(const x of all)visit(t,x,y=>pairs.push([x.id,y.id]));
 checks.broadphase=JSON.stringify(pairs)==='[[0,1]]';
 must(Object.values(checks).every(Boolean),'self test '+JSON.stringify(checks));return checks;
}
function topology(bytes,rest){
 const {g,read}=prepare(bytes,rest),parts=[],components=new Map(),seen=new Set();let duplicates=0,inputTriangles=0,id=0;
 for(const [ni,n] of g.nodes.entries()){
  if(n.mesh===undefined||n.skin===undefined)continue;
  const mesh=g.meshes[n.mesh],skin=g.skins[n.skin];
  for(const [pi,p] of mesh.primitives.entries()){
   must((p.mode??4)===4&&p.indices!==undefined,'indexed triangles');
   const a=p.attributes,idx=read(p.indices).flat(),unique=[...new Set(idx)],local=new Map(unique.map((v,i)=>[v,i])),key=ni+':'+a.POSITION+':'+a.JOINTS_0+':'+a.WEIGHTS_0;
   let comp=components.get(key);
   if(!comp){const J=read(a.JOINTS_0),W=read(a.WEIGHTS_0);comp={parents:J.map((_,i)=>i),J,W,skin};components.set(key,comp);}
   const root=i=>{while(comp.parents[i]!==i){comp.parents[i]=comp.parents[comp.parents[i]];i=comp.parents[i];}return i;};
   const tris=[];must(idx.length%3===0,'index count');
   for(let j=0;j<idx.length;j+=3){
    const ids=idx.slice(j,j+3);inputTriangles++;
    comp.parents[root(ids[1])]=root(ids[0]);comp.parents[root(ids[2])]=root(ids[0]);
    const face=key+':'+ids.slice().sort((a,b)=>a-b).join(',');
    if(seen.has(face)){duplicates++;continue;}seen.add(face);
    tris.push({id:id++,ids,local:ids.map(v=>local.get(v)),face,primitive:mesh.name+':'+pi});
   }
   parts.push({name:mesh.name+':'+pi,key,comp,root,unique,tris,material:g.materials[p.material]?.name});
  }
 }
 const classes={};
 for(const p of parts){
  const groups=new Map();
  for(const v of p.unique){const k=p.root(v);if(!groups.has(k))groups.set(k,new Set());groups.get(k).add(v);}
  for(const t of p.tris){
   const r=p.root(t.ids[0]);must(t.ids.every(v=>p.root(v)===r),'component mismatch');t.component=p.key+':'+r;t.key=p.key;
   if(!classes[t.component]){
    const weights={};for(const v of groups.get(r))for(let k=0;k<4;k++){
     const w=p.comp.W[v][k];if(!w)continue;const name=g.nodes[p.comp.skin.joints[p.comp.J[v][k]]].name;
     const label=/^Wing.*\.[LR]$/.test(name)?'wing.'+name.at(-1):/^Tail/.test(name)?'tail':/^(Leg|Foot|Toe)/.test(name)?'leg.'+name.at(-1):'body';
     weights[label]=(weights[label]||0)+w;
    }
    const dominant=Object.entries(weights).sort((a,b)=>b[1]-a[1])[0]?.[0]??'unknown';
    classes[t.component]=dominant;
   }
   t.region=classes[t.component];
  }
 }
 return {parts,inputTriangles,duplicates,uniqueTriangles:id,components:Object.keys(classes).length,regions:Object.values(classes).reduce((a,k)=>(a[k]=(a[k]||0)+1,a),{})};
}
export function selfCollisionAudit(bytes,rest,options={}){
 const top=topology(bytes,rest),byRegion={},byPose=[];let firstPairs=new Set(),testedPairs=0,adjacentExcluded=0;
 const a=audit(bytes,rest,{...options,onPose(t,poses){
  const map=new Map(poses.map(p=>[p.name,p.points])),items=[];
  for(const part of top.parts){const points=map.get(part.name);must(points?.length===part.unique.length,'skin vertex order');
   for(const tri of part.tris){const p=tri.local.map(i=>points[i]);items.push({...tri,p,...box(p)});}
  }
  const bvh=tree(items.slice());let hits=0,newPairs=0,maxLength=0;const counts={};
  for(const x of items)visit(bvh,x,y=>{
   if(x.key===y.key&&x.ids.some(v=>y.ids.includes(v))){adjacentExcluded++;return;}
   testedPairs++;const length=crossingLength(x.p,y.p);if(!length)return;
   const pair=x.id+':'+y.id,region=[x.region,y.region].sort().join('|')+(x.component===y.component?' / same-component':' / cross-component');
   if(!byPose.length)firstPairs.add(pair);
   if(!firstPairs.has(pair))newPairs++;
   hits++;maxLength=Math.max(maxLength,length);counts[region]=(counts[region]||0)+1;
   const r=byRegion[region]??={hitSamples:0,totalPairs:0,peakPairs:0,maxLength:0,example:null};
   r.totalPairs++;if(length>r.maxLength){r.maxLength=length;r.example={t,a:x.primitive,b:y.primitive,indicesA:x.ids,indicesB:y.ids,componentA:x.component,componentB:y.component};}
  });
  for(const [k,n] of Object.entries(counts)){byRegion[k].hitSamples++;byRegion[k].peakPairs=Math.max(byRegion[k].peakPairs,n);}
  byPose.push({t,hits,newComparedToFirstPose:newPairs,maxLength,counts});
 }});
 must(byPose.length===a.surfaceSamples,'sample count');
 return {samples:a.surfaceSamples,keyStride:a.keyStride,substeps:a.substeps,timeRange:options.timeRange??null,inputTriangles:top.inputTriangles,duplicateFacesExcluded:top.duplicates,uniqueTriangles:top.uniqueTriangles,components:top.components,regions:top.regions,testedPairs,adjacentExcluded,firstPosePairs:firstPairs.size,hitSamples:byPose.filter(p=>p.hits>0).length,peakPairs:Math.max(...byPose.map(p=>p.hits)),byRegion,byPose,scope:'Proper noncoplanar triangle crossing only. Same-vertex adjacency and exact reversed duplicate faces excluded. Coplanar, tangent, enclosed-volume, CCD and visual interpretation not covered. New pairs relative to first sampled pose are diagnostics, not automatically art defects.'};
}
