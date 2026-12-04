import {buildSceneFx,sceneFxAt} from './scene-fx.mjs';
function run(){
const args={launch:{x:-4.4,y:-3.85,z:-11.4},roof:[12,2,-19],modelOrigin:[12,2.5,-19],scale:.6,wingEvents:[{t:1.55,side:'L',origin:[-.7,.1,0],strength:.8},{t:1.62,side:'R',origin:[.7,.1,0],strength:.9},{t:3.8,side:'R',origin:[1,4,0],strength:1}]};
const events=buildSceneFx(args);
const fail=m=>{throw Error(m)};
if(events.filter(e=>e.kind==='bank').length!==7||events.filter(e=>e.kind==='roof').length!==2)fail('event counts');
const summary={events:events.length,bankEvents:7,roofEvents:2,samples:0,desktopMax:0,mobileMax:0,peakBankAlpha:0,peakRoofAlpha:0};
for(let i=0;i<=720;i++){
 const t=i/60,a=sceneFxAt(events,t),b=sceneFxAt(events,t,{mobile:true});
 if(JSON.stringify(a)!==JSON.stringify(sceneFxAt(events,t)))fail('seek determinism');
 if(a.wisps.length>9||b.wisps.length>3)fail('budget');
 if(sceneFxAt(events,t,{reducedMotion:true}).wisps.length)fail('reduce');
 if(sceneFxAt(events,t,{dragonVisible:false}).wisps.some(w=>w.kind==='bank'))fail('hidden dragon');
 if(t>=4&&a.wisps.length)fail('ambient residue');
 for(const w of a.wisps){
  if(![...w.p,...w.dir,w.width,w.opacity].every(Number.isFinite)||w.opacity<0||w.opacity>.29)fail('finite bounds');
  const k=w.kind==='bank'?'peakBankAlpha':'peakRoofAlpha';summary[k]=Math.max(summary[k],w.opacity);
 }
 summary.samples++;summary.desktopMax=Math.max(summary.desktopMax,a.wisps.length);summary.mobileMax=Math.max(summary.mobileMax,b.wisps.length);
}
if(summary.peakBankAlpha<.08||summary.peakRoofAlpha<.04)fail('no useful signal');
return summary;
}
console.log(JSON.stringify(run(),null,2));
