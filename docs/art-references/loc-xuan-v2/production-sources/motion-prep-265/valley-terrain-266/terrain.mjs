// ART-10A: textured continuous riverbank underlay; use canonical river grid.
import {RIVER,interpolatedRow} from '../river-occlusion-reference.mjs';
export const ROWS=48,COLS=24,SHORE_U=.16,LAND_WIDTH=21;
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function terrainPoint(side,v,s){
 const row=interpolatedRow(v),shore=row.centerX+side*(1-2*SHORE_U)*row.halfWidth;
 const d=LAND_WIDTH*s,x=shore+side*d;
 const ripples=(.22*Math.sin(x*.77+row.z*.31)+.12*Math.cos(row.z*1.42-x*.52))*smooth(d/4);
 const terrace=.18*Math.sin(d*2.1+row.z*.29)*smooth(d/2)*smooth((12-d)/7);
 return [x,RIVER.center[1]-.18+1.24*smooth(d/4)+1.38*smooth((d-4)/11)+ripples+terrace,row.z];
}
const tri=x=>1-Math.abs(((x%2)+2)%2-1);
export function buildTerrain(){
 const meshes=[];
 for(const side of [-1,1])for(const band of ['shore','meadow']){
  const pos=[],uv=[],colors=[],indices=[],first=band==='shore'?0:4,last=band==='shore'?4:COLS,n=last-first+1;
  const crop=band==='shore'?[112,19,102,42]:[298,161,146,12],size=band==='shore'?[353,82]:[985,274];
  for(let i=0;i<=ROWS;i++)for(let j=first;j<=last;j++){
   const v=i/ROWS,s=j/COLS,p=terrainPoint(side,v,s);pos.push(...p);
   const a=tri(j/3+i/4),b=tri(i/5);
   uv.push((crop[0]+.5+a*(crop[2]-1))/size[0],(crop[1]+.5+b*(crop[3]-1))/size[1]);
   const shade=.72+.20*smooth(.5+.5*Math.sin(p[0]*.68+p[2]*.44))+.08*smooth(.5+.5*Math.cos(p[2]*1.27));
   colors.push(shade,shade*(.97+.03*smooth(s)),shade*(.91+.09*smooth(v)));
  }
  for(let i=0;i<ROWS;i++)for(let j=0;j<n-1;j++){
   const a=i*n+j,b=a+1,c=a+n,d=c+1;
   if(side===1)indices.push(a,b,c,b,d,c);else indices.push(a,c,b,b,c,d);
  }
  meshes.push({name:(side<0?'Left':'Right')+'_'+band,band,side,positions:Float32Array.from(pos),uv:Float32Array.from(uv),colors:Float32Array.from(colors),indices:Uint16Array.from(indices),columns:n});
 }
 return meshes;
}
