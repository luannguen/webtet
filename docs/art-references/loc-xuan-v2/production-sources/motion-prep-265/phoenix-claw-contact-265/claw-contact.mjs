// PREP-20E: per-claw diagnostics on the existing baked GLB.
// A relief trace is not a load-bearing roof volume.
import {prepare,audit} from '../phoenix-full-motion-265/full-motion.mjs';
import {camera,reliefPoint,modelToWorld,upperEnvelope} from '../phoenix-roof-registration-265/roof-registration.mjs';
import {RELEASE} from '../phoenix-takeoff-265/takeoff-reference.mjs';
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len=a=>Math.hypot(...a);
const add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>x*s);
const must=(v,m)=>{if(!v)throw Error(m);};
function distance(p,line){
 let best=Infinity;
 for(let i=1;i<line.length;i++){const a=line[i-1],v=sub(line[i],a),d=dot(v,v);
  const t=d?Math.max(0,Math.min(1,dot(sub(p,a),v)/d)):0;
  best=Math.min(best,len(sub(p,add(a,mul(v,t)))));
 }return best;
}
export function clawContact(bytes,rest,c){
 const {g,read}=prepare(bytes,rest),meshNode=g.nodes.find(n=>n.name==='PhoenixLegs_Candidate');
 must(meshNode&&meshNode.mesh!==undefined,'missing leg mesh');
 const mesh=g.meshes[meshNode.mesh],skin=g.skins[meshNode.skin],p=mesh.primitives[1],a=p.attributes;
 must(g.materials[p.material].name==='Phoenix_Talon_DarkHorn','unexpected talon material');
 const J=read(a.JOINTS_0),W=read(a.WEIGHTS_0),ids=[...new Set(read(p.indices).flat())],groups=new Map(),names=['R','L'].flatMap(s=>[1,2,3,4].map(i=>'Toe'+i+'.'+s));
 ids.forEach((id,i)=>{must(W[id][0]===1&&W[id].slice(1).every(w=>w===0),'non-rigid talon vertex');
  const name=g.nodes[skin.joints[J[id][0]]].name;must(names.includes(name),'unexpected talon bone '+name);
  if(!groups.has(name))groups.set(name,[]);groups.get(name).push(i);
 });
 must(groups.size===8&&[...groups.values()].every(v=>v.length===42),'expected eight 42-vertex claws');
 const ridge=c.ridge.map(p=>reliefPoint(c,...p)),presets=['center','left','right','elevated'];
 const views=presets.map(name=>{const project=camera(c,name,1440,900);return {name,project,ridge:ridge.map(project),envelope:c.upperRoofSilhouette.map(p=>project(reliefPoint(c,...p)))};});
 const stats=Object.fromEntries([...groups].map(([name,ix])=>[name,{vertices:ix.length,plantedSamples:0,maxPlantedDriftModel:0,minRidgeDistanceWorld:Infinity,maxPlantedRidgeDistanceWorld:0,plantedNearTraceSamples:0,views:Object.fromEntries(presets.map(n=>[n,{maxPlantedNearestRidgePx:0,plantedNearTraceSamples:0,postReleaseOverlapSamples:0,maxPostReleaseOverlapPx:0,firstPostReleaseOverlapSec:null,lastPostReleaseOverlapSec:null}]))}]));
 const initial=new Map();let samples=0,planted=0,post=0;
 const surface=audit(bytes,rest,{keyStride:1,timeRange:[0,2.1],onPose(t,skinGroups){
  const points=skinGroups.find(g=>g.name===mesh.name+':1')?.points;must(points?.length===ids.length,'talon vertex order/count mismatch');
  samples++;const contact=t<=RELEASE+1e-7;if(contact)planted++;else post++;
  for(const [name,ix] of groups){const m=ix.map(i=>points[i]),world=m.map(p=>modelToWorld(c,p)),s=stats[name];
   if(!initial.has(name))initial.set(name,m.map(p=>p.slice()));
   if(contact){s.plantedSamples++;s.maxPlantedDriftModel=Math.max(s.maxPlantedDriftModel,...m.map((p,i)=>len(sub(p,initial.get(name)[i]))));
    const d=Math.min(...world.map(p=>distance(p,ridge)));s.minRidgeDistanceWorld=Math.min(s.minRidgeDistanceWorld,d);s.maxPlantedRidgeDistanceWorld=Math.max(s.maxPlantedRidgeDistanceWorld,d);if(d<=.01)s.plantedNearTraceSamples++;
   }
   for(const v of views){const r=s.views[v.name],screen=world.map(v.project);
    if(contact){const d=Math.min(...screen.map(p=>distance(p,v.ridge)));r.maxPlantedNearestRidgePx=Math.max(r.maxPlantedNearestRidgePx,d);if(d<=2)r.plantedNearTraceSamples++;}
    else {let below=0;for(const [x,y] of screen){const top=upperEnvelope(v.envelope,x);if(top!==null)below=Math.max(below,y-top);}
     r.maxPostReleaseOverlapPx=Math.max(r.maxPostReleaseOverlapPx,below);
     if(below>2){r.postReleaseOverlapSamples++;r.firstPostReleaseOverlapSec??=t;r.lastPostReleaseOverlapSec=t;}
    }
   }
  }
 }});
 must(samples===505&&planted===349&&post===156&&surface.surfaceSamples===samples,'sampling coverage '+[samples,planted,post]);
 const claws=Object.values(stats);
 const maxPlantedDriftModel=Math.max(...claws.map(s=>s.maxPlantedDriftModel));
 must(maxPlantedDriftModel<.0003,'planted claw drift regression');
 return {status:'CLAW_CONTACT_DIAGNOSTICS_PHYSICAL_SUPPORT_OPEN',samples,plantedSamples:planted,postReleaseSamples:post,sampleHz:240,claws:stats,maxPlantedDriftModel,proxyRoofHitSamples:surface.roofHitSamples,thresholds:{traceWorld:.01,tracePx:2,postReleaseOverlapPx:2,postReleaseGraceSec:0},physicalSupport:'UNVERIFIED_NO_CLOSED_ROOF_SURFACE',scope:'Decoded indexed rigid talon vertices; nearest point to manually traced relief ridge; all four camera views at 1440x900; no grace after release. Distance is unsigned, vertex sampling is not triangle intersection, and projected silhouette is not a physical roof. Counts are diagnostics, not contact acceptance.'};
}
