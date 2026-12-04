// Candidate world-space lab choreography; no production controller or second clock.
import {flightPath,phaseIntegral,swallowPose,smoother,wrap,clamp} from '../motion-reference.mjs';
import {canonicalDragonAt,SELECTED_DRAGON} from './dragon-flight.mjs';
import {rootAt,INTRO_END} from '../phoenix-takeoff-265/takeoff-reference.mjs';

const xyz=a=>[a.x,a.y,a.z];
const lerp=(a,b,t)=>a+(b-a)*t;

// Exact integral of smoother(x)=6x^5-15x^4+10x^3 on [0,1].
function intSmoother(x){
 if(x<=0)return 0;
 if(x>=1)return 0.5;
 const x2=x*x,x4=x2*x2;
 return x4*(x2-3*x+2.5);
}

// Smooth C2 plateau bump on [0,1]: 0 at endpoints, 1 on [0.25,0.75], integral=0.75.
function glideBump(s){
 if(s<=0||s>=1)return 0;
 if(s<0.25)return smoother(s/0.25);
 if(s<=0.75)return 1;
 return 1-smoother((s-0.75)/0.25);
}

function intGlideBump(s){
 if(s<=0)return 0;
 if(s>=1)return 0.75;
 if(s<0.25)return 0.25*intSmoother(s/0.25);
 if(s<=0.75)return 0.125+(s-0.25);
 const u=(s-0.75)/0.25;
 return 0.625+(s-0.75)-0.25*intSmoother(u);
}

// Frame 24 / 32 (phase = 0.75) in swallow-layered-cycle-32.webp is the level gliding wingspread.
export const SWALLOW_GLIDE_PHASE=0.75;
const SWALLOW_MACROS=[
 {flaps:3,glideSpan:1.55,phaseBias:0.40,center:[1.8,6.2,-25.5],span:[15.5,9.5,7.0],width:1.05},
 {flaps:4,glideSpan:1.85,phaseBias:2.15,center:[3.6,6.8,-27.8],span:[17.0,10.5,8.0],width:0.96},
 {flaps:3,glideSpan:1.45,phaseBias:3.90,center:[5.2,5.3,-26.5],span:[14.5,8.5,6.5],width:0.92},
 {flaps:5,glideSpan:1.70,phaseBias:1.25,center:[0.4,7.1,-31.2],span:[19.0,11.0,8.5],width:0.86},
];

// Deterministic C2 monotonic flap-to-glide phase map (dPhase/dt >= 0.06*rawFreq > 0 everywhere).
export function swallowFlapGlidePhase(rawFlap,index){
 const cfg=SWALLOW_MACROS[index];
 const D=0.94;
 const loss=D*0.75*cfg.glideSpan;
 const period=cfg.flaps+loss;
 const shifted=rawFlap+cfg.phaseBias;
 const k=Math.floor(shifted/period);
 const r=shifted-k*period;
 const glideFrac=r<cfg.glideSpan?r/cfg.glideSpan:1;
 const phi=r-(r<cfg.glideSpan?D*cfg.glideSpan*intGlideBump(glideFrac):loss);
 const glideAmount=r<cfg.glideSpan?glideBump(glideFrac):0;
 // Center the slow plateau directly on SWALLOW_GLIDE_PHASE (frame 24).
 const unwrapped=SWALLOW_GLIDE_PHASE-0.045+k*cfg.flaps+phi;
 return {unwrapped,phase:wrap(unwrapped),glideAmount};
}

export function dragonAt(t,launch,variant='baseline'){
 if(variant===SELECTED_DRAGON)return canonicalDragonAt(t,launch);
 if(!Number.isFinite(t)||t<0)throw Error('active time');
 // Anchor emergence on the left village bank & mist edge (derived from HERO_WORLD_ANCHORS.groundLaunch)
 // rather than rising out of the open river center, ascending into Concept 16 upper-left sky neutral.
 const base=xyz(launch);
 const emergenceOrigin=[base[0]-4.2,base[1]+2.05,base[2]-6.2];
 const launchVelocity=[1.25,2.25,0.18];
 const ambientCenter=[-3.9,5.55,-17.0];
 const ambientRadii=[1.15,0.52,0.72];
 const q=flightPath(t,emergenceOrigin,launchVelocity,ambientCenter,ambientRadii,24,INTRO_END,-0.65);
 const emerge=smoother(t/1.85);
 const speedHoriz=Math.hypot(q.v[0],q.v[2])+2.2;
 // Head-leading pitch follows smooth path tangent (clamped so 2D fitted artwork never inverts).
 const headingPitch=clamp(Math.atan2(q.v[1],speedHoriz)*0.52,-0.16,0.24);
 // Local bank ground-cloud accent only during emergence (0..2.6s), fades cleanly away before mid-sky.
 const emergenceAura=smoother(t/0.45)*(1-smoother((t-1.65)/1.35));
 return {
  ...q,
  emergenceOrigin,
  emergenceProgress:emerge,
  emergenceAura,
  headingPitch,
  phase:phaseIntegral([[0,0.42],[1.2,0.72],[3.2,0.88],[8,0.46]],t),
  amplitude:0.06+0.10*smoother(t/1.55),
  opacity:smoother(t/0.75),
  width:variant!=='baseline'?7.6:lerp(5.8,8.2,smoother(t/4.2)),
 };
}

export function flockAt(t,index){
 if(!Number.isFinite(t)||t<0||!Number.isInteger(index)||index<0||index>3)throw Error('flock input');
 const cfg=SWALLOW_MACROS[index];
 const p=swallowPose(t,index,[0.72,0.32,0]);
 const fg=swallowFlapGlidePhase(p.flap,index);
 const frame=Math.floor(fg.phase*32)%32;
 // Slight vertical buoyancy lift during glide plateau plus smooth curvature bank (never instant flip).
 const glideLift=0.14*fg.glideAmount;
 return {
  p:[
   cfg.center[0]+(p.p[0]-0.72)*cfg.span[0],
   cfg.center[1]+(p.p[1]-0.32)*cfg.span[1]+glideLift,
   cfg.center[2]+p.p[2]*cfg.span[2],
  ],
  frame,
  phase:fg.phase,
  unwrappedPhase:fg.unwrapped,
  glideAmount:fg.glideAmount,
  bank:p.bank*(0.42+0.28*fg.glideAmount),
  opacity:smoother((t-0.2-index*0.16)/0.85),
  width:cfg.width,
 };
}

// Exact C1 continuation of Phoenix_Takeoff_Full_Candidate beyond t=8.0s.
// From t=4.5..8.0s, fold=0, power=1, lift=0, clearance=0, legs are fully tucked, and frequency
// ramps linearly from 0.72 to 0.52 Hz (integral = 2.17 cycles). Wrapping ambient phase (0.52 Hz)
// back into the final full wingbeat [6.246s, 8.0s) preserves 100% of baked wing/tail/head/leg tracks.
const PHOENIX_SLOPE=(0.52-0.72)/3.5;
const PHOENIX_SEG_INT=2.17;

export function phoenixAmbientAt(t){
 if(!Number.isFinite(t)||t<0)throw Error('invalid active time');
 const r=rootAt(t);
 const rootModelPos=[-r.p[0],r.p[1]-0.655,-r.p[2]];
 if(t<=INTRO_END){
  return {isAmbient:false,clipTime:t,rootModelPos,velocity:r.v};
 }
 const dt=t-INTRO_END;
 const rem=wrap(0.52*dt);
 const target=PHOENIX_SEG_INT-1.0+rem;
 const disc=Math.max(0,0.72*0.72+2*PHOENIX_SLOPE*target);
 const x=(-0.72+Math.sqrt(disc))/PHOENIX_SLOPE;
 const clipTime=clamp(4.5+x,4.5,INTRO_END);
 return {isAmbient:true,clipTime,rootModelPos,velocity:r.v};
}
