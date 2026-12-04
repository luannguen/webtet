import {downstrokeEvents,activeWingWakes} from './wing-wake.mjs';
function verify(){
 const assert=(x,msg)=>{if(!x)throw Error(msg);};
 const samples=Array.from({length:181},(_,i)=>{const t=1+i/60;return {t,root:[t,t,0],tip:[t,t+Math.cos(2*Math.PI*t),0]};});
 const ev=downstrokeEvents(samples,"L"),both=[...ev,...downstrokeEvents(samples,"R")];
 assert(ev.length===3&&ev.every((e,i)=>Math.abs(e.t-(1.25+i))<.02),"peak timing");
 assert(downstrokeEvents(samples.map(s=>({...s,tip:[s.t,s.t+1,0]})),"L").length===0,"translation");
 const t=ev[0].t+.2,live=activeWingWakes(both,t);
 assert(live.length===2&&live.every(w=>w.opacity>0&&w.p[1]<ev[0].origin[1]),"drift");
 assert(activeWingWakes(both,t,{mobile:true}).length===1,"mobile");
 assert(activeWingWakes(both,t,{reducedMotion:true}).length===0,"reduced motion");
 assert(activeWingWakes(both,ev[0].t).length===0&&activeWingWakes(both,ev[0].t+.47).length===0,"lifespan");
 assert(JSON.stringify(live)===JSON.stringify(activeWingWakes(both,t)),"seek");
 return ev.map(e=>e.t);
}
console.log('ART-08C3 synthetic scheduler PASS',verify());
