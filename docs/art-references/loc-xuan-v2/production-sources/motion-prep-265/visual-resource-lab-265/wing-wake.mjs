// ART-08C3 — deterministic candidate FX from sampled animated wing joints.
export function downstrokeEvents(samples,side){
 const events=[];
 const v=samples.map((s,i)=>{if(i===0||i===samples.length-1)return 0;const a=samples[i-1],b=samples[i+1];return -((b.tip[1]-b.root[1])-(a.tip[1]-a.root[1]))/(b.t-a.t);});
 for(let i=1;i<samples.length-1;i++){
  if(v[i]<0.12||v[i]<v[i-1]||v[i]<=v[i+1])continue;
  const s=samples[i],event={t:s.t,side,origin:s.tip.slice(),strength:Math.max(0.25,Math.min(1,v[i]/2)),speed:v[i]};
  const prev=events.at(-1);
  if(prev&&event.t-prev.t<0.32){if(event.speed>prev.speed)events[events.length-1]=event;}else events.push(event);
 }
 return events;
}

export function activeWingWakes(events,t,{mobile=false,reducedMotion=false}={}){
 if(reducedMotion)return [];
 return events.flatMap(e=>{
  if(mobile&&e.side==="R")return [];
  const age=t-e.t;if(age<=0||age>=0.46)return [];
  const u=age/0.46,smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  const opacity=0.26*e.strength*smooth(u/0.15)*(1-smooth((u-0.30)/0.70));
  const p=[e.origin[0]+0.07*u,e.origin[1]-0.34*u,e.origin[2]+(e.side==="L"?1:-1)*0.12*u];
  return [{side:e.side,emittedAt:e.t,p,end:[p[0]+0.08,p[1]-0.26,p[2]],opacity,width:0.48+0.30*u}];
 });
}
