// Reference-only deterministic motion kernel. Coordinates: normalized art space;
// dx fraction of image width, dy fraction of image height; root x/y CSS pixels.
// u=0 head, u=1 tail; weight=0 protected region. NOT a renderer, rig or auto mask.
// Use existing timeline.normalized, do not introduce a clock. Separate parent parallax.
// Values are starting limits to be verified in browser.
function clamp01(v){return Number.isFinite(v)?Math.min(1,Math.max(0,v)):0}
export function dragonWarpOffset(u,weight,cycle,amplitude=1){
  const s=clamp01(u),w=clamp01(weight),a=clamp01(amplitude);
  const t=Number.isFinite(cycle)?((cycle%1)+1)%1:0;
  const phase=-2*Math.PI*1.2*s;
  const wave=Math.sin(2*Math.PI*5*t+phase)-Math.sin(phase);
  const envelope=(0.18+0.82*Math.sin(s*Math.PI/2))*w*a;
  return {dx:0.004*envelope*wave,dy:0.026*envelope*wave};
}
export function dragonRootPose(cycle,amplitude=1){
  const a=clamp01(amplitude),t=Number.isFinite(cycle)?((cycle%1)+1)%1:0,k=2*Math.PI*t;
  return {x:12*a*Math.sin(k),y:9*a*(Math.cos(k)-1),rotationDeg:1.2*a*Math.sin(k)};
}
