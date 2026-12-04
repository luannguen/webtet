// Hierarchical bounded cutout diagnostic. One absolute timeline, no integration state.
// Transforms use native pixel coordinates, applied parent-first around authored pivots.
const radians=x=>x*Math.PI/180;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export const ID=[1,0,0,1,0,0];
export function multiply(a,b){
 return [a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
}
export function transform(m,p){return [m[0]*p[0]+m[2]*p[1]+m[4],m[1]*p[0]+m[3]*p[1]+m[5]];}
export function rotateAt(p,deg){const a=radians(deg),c=Math.cos(a),s=Math.sin(a),[x,y]=p;return [c,s,-s,c,x-c*x+s*y,y-s*x-c*y];}
export function jointPose(layers,parents,{selected='',angle=0,phase=0,animated=false}={}){
 const byId=new Map(layers.map(p=>[p.id,p])),matrices={},angles={};
 const limits={head:4,mane:5,antlers:2,whiskers:2,tail:4,'front-near-leg':6,'front-far-leg':5,'hind-near-leg':6,'hind-far-leg':5,'front-near-claw':8,'front-far-claw':8,'hind-near-claw':8,'hind-far-claw':8,body:0};
 const lag={head:.10,mane:.20,antlers:.14,whiskers:.18,tail:.63,'front-near-leg':.22,'front-far-leg':.50,'hind-near-leg':.55,'hind-far-leg':.80,'front-near-claw':.31,'front-far-claw':.60,'hind-near-claw':.64,'hind-far-claw':.89};
 for(const p of layers){
  const cap=limits[p.id]??0;
  const base=animated?cap*Math.sin(2*Math.PI*(phase-(lag[p.id]??0))):0;
  angles[p.id]=clamp(base+(p.id===selected?angle:0),-cap,cap);
 }
 const visit=id=>{
  if(matrices[id])return matrices[id];
  const p=byId.get(id);if(!p)throw Error('unknown layer '+id);
  const parent=parents[id],m=parent?visit(parent):ID;
  return matrices[id]=multiply(m,rotateAt(p.pivotSource,angles[id]));
 };
 layers.forEach(p=>visit(p.id));
 return {matrices,angles};
}
export function patchStrength(angle,maxDeg){return smooth(Math.abs(angle)/Math.max(.01,maxDeg)*2.2);}
