// ART-09A: shallow single-view relief; no invented back or underside.
export const REGION_NAMES=['head','mane','fore-left','fore-right','hind-left','hind-right','body','tail'];
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function reliefDepth(v){
 const head=clamp(v[5]),mane=clamp(v[6]),limbs=v.slice(7,11).reduce((a,b)=>a+b,0);
 return .055*clamp(.72*clamp(v[11])+.28*head)*(1-.65*smooth((v[3]-.76)/.24))*(1-.5*clamp(limbs+.5*mane));
}
export function reliefYaw(t,phase,amplitude){return (.075*Math.sin(2*Math.PI*(phase-.12))+.045*Math.sin(t*.56))*clamp(amplitude/.16);}
export function regionPartition(rig){
 const groups=Object.fromEntries(REGION_NAMES.map(n=>[n,[]]));
 for(let j=0;j<rig.indices.length;j+=3){
  const ids=rig.indices.slice(j,j+3),s=Array(8).fill(0);
  for(const i of ids){
   const v=rig.verts.slice(i*12,i*12+12),a=v.slice(5,11),r=Math.max(0,1-a.reduce((x,y)=>x+y,0)),q=smooth((v[3]-.74)/.18);
   [...a,r*(1-q),r*q].forEach((x,k)=>s[k]+=x);
  }
  groups[REGION_NAMES[s.indexOf(Math.max(...s))]].push(...ids);
 }
 return groups;
}
export function regionSvg(rig,groups){
 const colors=['#e5b94d','#d96042','#66b3ba','#927bd0','#84b76d','#d67cbd','#cfa16a','#7196db'];
 const xy=i=>[+(rig.verts[i*12]*1200).toFixed(4),+(rig.verts[i*12+1]*645).toFixed(4)].join(' ');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 645">\n'+REGION_NAMES.map((n,k)=>{
 const ids=groups[n],d=[];for(let i=0;i<ids.length;i+=3)d.push('M'+xy(ids[i])+'L'+xy(ids[i+1])+'L'+xy(ids[i+2])+'Z');
 return '<g id="'+n+'" fill="'+colors[k]+'"><path d="'+d.join(' ')+'"/></g>';
 }).join('\n')+'\n</svg>\n';
}
