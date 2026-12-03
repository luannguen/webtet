// ART-03B: measured eight-claw contact against the trace-registered solid.
// Candidate geometry only; do not infer load bearing from a silhouette.
import {prepare,audit} from '../phoenix-full-motion-265/full-motion.mjs';
import {modelToWorld,camera,reliefPoint,upperEnvelope} from '../phoenix-roof-registration-265/roof-registration.mjs';
import {buildRidgeSolid} from '../phoenix-roof-solid-266/ridge-solid.mjs';
import {RELEASE} from '../phoenix-takeoff-265/takeoff-reference.mjs';
const must=(v,m)=>{if(!v)throw Error(m);};
export const CONTACT_TOLERANCE=.005; // world units, provisional numerical threshold
export function measureClaws(bytes,rest,fit,dimensions){
 const solid=buildRidgeSolid(fit,dimensions),{g,read}=prepare(bytes,rest);
 const node=g.nodes.find(n=>n.name==='PhoenixLegs_Candidate');
 must(node&&node.mesh!==undefined,'missing legs');
 const mesh=g.meshes[node.mesh],skin=g.skins[node.skin],p=mesh.primitives[1],a=p.attributes;
 must(g.materials[p.material].name==='Phoenix_Talon_DarkHorn','unexpected talon primitive');
 const J=read(a.JOINTS_0),W=read(a.WEIGHTS_0),ids=[...new Set(read(p.indices).flat())],groups=new Map();
 const names=['R','L'].flatMap(s=>[1,2,3,4].map(i=>'Toe'+i+'.'+s));
 ids.forEach((id,i)=>{must(W[id][0]===1&&W[id].slice(1).every(w=>w===0),'not rigid');const name=g.nodes[skin.joints[J[id][0]]].name;must(names.includes(name),'unknown claw');if(!groups.has(name))groups.set(name,[]);groups.get(name).push(i);});
 must(groups.size===8&&[...groups.values()].every(v=>v.length===42),'expected 8 x 42 indexed vertices');
 const presets=['center','left','right','elevated'],views=presets.map(name=>{const project=camera(fit,name,1440,900);return {name,project,line:fit.upperRoofSilhouette.map(p=>project(reliefPoint(fit,...p)))};});
 const claws=Object.fromEntries(names.map(name=>[name,{plantedSamples:0,plantedNearTopSamples:0,plantedPenetrationSamples:0,plantedOutsideFootprintSamples:0,plantedMinTopClearance:null,plantedMaxTopPenetration:0,plantedMaxDrift:0,postReleaseInsideSamples:0,postReleaseSweptSamples:0,postReleaseMaxTopPenetration:0,firstPostReleaseInside:null,lastPostReleaseInside:null,views:Object.fromEntries(presets.map(n=>[n,{overlapSamples:0,maxBelowPx:0}]))}]));
 const previous=new Map(),initial=new Map();let samples=0,planted=0,post=0;
 const result=audit(bytes,rest,{keyStride:1,timeRange:[0,2.1],onPose(t,skinGroups){
  const points=skinGroups.find(x=>x.name===mesh.name+':1')?.points;
  must(points?.length===ids.length,'decoded vertex order drift');
  const contact=t<=RELEASE+1e-7;samples++;if(contact)planted++;else post++;
  for(const [name,index] of groups){
   const world=index.map(i=>modelToWorld(fit,points[i])),s=claws[name],last=previous.get(name);
   if(!initial.has(name))initial.set(name,world);
   const clearances=world.map(p=>solid.verticalClearance(p)).filter(v=>v!==null);
   const contained=world.filter(p=>solid.contains(p));
   const penetration=Math.max(0,...contained.map(p=>-(solid.verticalClearance(p)??0)));
   if(contact){
    s.plantedSamples++;
    if(!clearances.length)s.plantedOutsideFootprintSamples++;
    else {const gap=Math.min(...clearances);s.plantedMinTopClearance=s.plantedMinTopClearance===null?gap:Math.min(s.plantedMinTopClearance,gap);}
    if(clearances.some(v=>Math.abs(v)<=CONTACT_TOLERANCE))s.plantedNearTopSamples++;
    if(penetration>CONTACT_TOLERANCE)s.plantedPenetrationSamples++;
    s.plantedMaxTopPenetration=Math.max(s.plantedMaxTopPenetration,penetration);
    s.plantedMaxDrift=Math.max(s.plantedMaxDrift,...world.map((p,i)=>Math.hypot(...p.map((v,k)=>v-initial.get(name)[i][k]))));
   }else{
    if(contained.length){s.postReleaseInsideSamples++;s.firstPostReleaseInside??=t;s.lastPostReleaseInside=t;}
    s.postReleaseMaxTopPenetration=Math.max(s.postReleaseMaxTopPenetration,penetration);
    if(last&&world.some((p,i)=>solid.intersectSegment(last[i],p).length>0))s.postReleaseSweptSamples++;
    for(const v of views){let below=0;for(const point of world){const [x,y]=v.project(point),top=upperEnvelope(v.line,x);if(top!==null)below=Math.max(below,y-top);}const q=s.views[v.name];q.maxBelowPx=Math.max(q.maxBelowPx,below);if(below>2)q.overlapSamples++;}
   }
   previous.set(name,world);
  }
 }});
 must(samples===505&&planted===349&&post===156&&result.surfaceSamples===505,'sample coverage drift');
 return {status:'MEASURED_CLAW_CONTACT_PROXY_VISUAL_HOLD',samples,planted,post,sampleHz:240,dimensions:solid.dimensions,contactTolerance:CONTACT_TOLERANCE,claws,summary:{plantedClawsNearTop:names.filter(n=>claws[n].plantedNearTopSamples===planted),plantedClawsPenetrating:names.filter(n=>claws[n].plantedPenetrationSamples>0),postReleaseClawsInside:names.filter(n=>claws[n].postReleaseInsideSamples>0),postReleaseClawsSwept:names.filter(n=>claws[n].postReleaseSweptSamples>0),maxPlantedDrift:Math.max(...names.map(n=>claws[n].plantedMaxDrift)),maxPostReleasePenetration:Math.max(...names.map(n=>claws[n].postReleaseMaxTopPenetration))},scope:'Actual decoded GLB indexed talon vertices, provisional closed ridge, sampled 240Hz and vertex trajectory chords. Boundary contact counts as inside; first post-release chord includes the previous planted point. Not full triangle CCD, not force/grip or visual acceptance.'};
}
