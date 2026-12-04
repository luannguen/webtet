// ART-08C6: shared-clock choreography for real existing mist, wake and mote artwork.
// World units, Y-up. This is directed FX, not a fluid simulation.
import {dragonAt} from './combined-motion.mjs';
import {SELECTED_DRAGON} from './dragon-flight.mjs';
import {RELEASE} from '../phoenix-takeoff-265/takeoff-reference.mjs';
import {smoother,clamp} from '../motion-reference.mjs';

const add=(a,b)=>a.map((x,i)=>x+b[i]);
const mul=(a,s)=>a.map(x=>x*s);
const envelope=(u,attack=.18,decay=.40)=>smoother(u/attack)*(1-smoother((u-decay)/(1-decay)));
const wind=[.48,.08,-.16];

// Precompute emitter origins at emission time, not at the currently rendered creature pose.
// GLB wing event origins have already been sampled from the selected animation in model units.
export function buildSceneFx({launch,dragonVariant='inertial266',wingEvents=[],roof,modelOrigin,scale}){
 const events=[];
 for(let i=0;i<7;i++){
  const t=(dragonVariant===SELECTED_DRAGON ? .70 : .12)+i*.23,d=dragonAt(t,launch,dragonVariant);
  const speed=Math.hypot(...d.v);
  const origin=dragonVariant===SELECTED_DRAGON?[d.emergenceOrigin[0]+.30*(d.p[0]-d.emergenceOrigin[0]),d.emergenceOrigin[1]+.08,d.emergenceOrigin[2]]:[d.p[0]-.38*d.width,d.emergenceOrigin[1]-.30+.16*(d.p[1]-d.emergenceOrigin[1]),d.p[2]];
  events.push({id:'bank-'+i,kind:'bank',t,origin,velocity:add(wind,[-.32*d.v[0],.08,-.24*d.v[2]]),life:1.05+.09*(i%3),strength:clamp(speed/2.4)*(.78-.05*i),width:2.0+.18*(i%3)});
 }
 // On the ridge, only strokes within the first ascent and near the actual contact height
 // can stir a small lateral wake. Never use dense smoke on claws.
 for(const [i,e] of wingEvents.entries()){
  if(e.t<RELEASE-.15||e.t>RELEASE+1.15)continue;
  const p=add(modelOrigin,mul(e.origin,scale)),dy=p[1]-roof[1];
  const distance=Math.hypot(p[0]-roof[0],p[2]-roof[2]);
  const reach=(1-smoother((Math.max(0,dy)-.35)/1.15))*(1-smoother((distance-.7)/2.2));
  const strength=clamp(e.strength)*reach;
  if(strength<.035)continue;
  const side=e.side==='L'?-1:1;
  const dx=p[0]-roof[0],dz=p[2]-roof[2],r=Math.hypot(dx,dz);
  const outward=r>.05?[dx/r,0,dz/r]:[side,0,0];
  events.push({id:'roof-'+i,kind:'roof',t:e.t+.06,origin:add(roof,[outward[0]*.40,.12,outward[2]*.40]),velocity:add(mul(outward,.85),[.22,.10,-.05]),life:.68,strength,width:.80});
 }
 return events.sort((a,b)=>a.t-b.t||a.id.localeCompare(b.id));
}

// Bounded deterministic frame function; pause, seek and replay require no particle state.
export function sceneFxAt(events,t,{mobile=false,reducedMotion=false,dragonVisible=true}={}){
 if(!Number.isFinite(t)||t<0)throw Error('invalid active time');
 if(reducedMotion)return {wisps:[],bankActivity:0,roofActivity:0};
 const active=[];
 for(const e of events){
  if(!dragonVisible&&e.kind==='bank')continue;
  const age=t-e.t,u=age/e.life;
  if(u<=0||u>=1)continue;
  const energy=e.strength*envelope(u);
  const opacity=(e.kind==='bank'?.29:.19)*energy;
  if(opacity<=.002)continue;
  const pos=add(e.origin,mul(e.velocity,age));
  pos[1]+=(e.kind==='bank'?.16:.06)*age*age;
  active.push({id:e.id,kind:e.kind,p:pos,dir:e.velocity,width:e.width*(1+.54*u),opacity,energy});
 }
 const bank=active.filter(x=>x.kind==='bank'),roof=active.filter(x=>x.kind==='roof');
 // Stable, oldest-first budget with separate allocation for the two actors.
 const wisps=[...bank.slice(-(mobile?2:5)),...roof.slice(-(mobile?1:4))];
 return {wisps,bankActivity:clamp(bank.reduce((s,x)=>s+x.energy,0)),roofActivity:clamp(roof.reduce((s,x)=>s+x.energy,0))};
}
