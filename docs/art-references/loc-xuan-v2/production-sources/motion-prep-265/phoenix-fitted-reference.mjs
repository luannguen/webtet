// Limited-view candidate on the actual v255 downstroke mesh, not a 3D/perched bird.
import {wingStroke} from './motion-reference.mjs';
const W=887,H=498,PI2=2*Math.PI;
const names=['headNeck','crestRoot','torsoCore','farShoulder','farElbow','farWrist','farTip','nearShoulder','nearElbow','nearWrist','nearTip','tailRoot','tailMid','tailTip'];
export function parsePhoenixRig(text){
 const arr=n=>{const i=text.indexOf(n+' = new '),a=text.indexOf('[',i),b=text.indexOf(']',a);if(i<0||a<0||b<0)throw Error('missing '+n);return text.slice(a+1,b).split(',').map(x=>x.trim()).filter(Boolean).map(Number)};
 const joints=Object.fromEntries(names.map(n=>{const l=text.split('\n').find(x=>x.trim().startsWith(n+': { x:'));if(!l)throw Error(n);return [n,[Number(l.split('x:')[1].split(',')[0])*W,Number(l.split('y:')[1].split('}')[0])*H]]}));
 const verts=arr('PHOENIX_MESH_PACKED_VERTS'),indices=arr('PHOENIX_MESH_INDICES');
 if(verts.length%14||indices.length%3||verts.some(x=>!Number.isFinite(x))||indices.some(i=>!Number.isInteger(i)||i<0||i>=verts.length/14))throw Error('mesh');
 return {verts,indices,joints};
}
const mix=(a,b,t)=>a+(b-a)*t,ad=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function chain(p){const l=[],a=[],u=[0];for(let i=1;i<p.length;i++){const x=p[i][0]-p[i-1][0],y=p[i][1]-p[i-1][1];l.push(Math.hypot(x,y));a.push(Math.atan2(y,x));u.push(u.at(-1)+l.at(-1))}return {p,l,a,u:u.map(x=>x/u.at(-1))}}
function sample(c,u){u=Math.max(0,Math.min(1,u));let i=0;while(i<c.l.length-1&&u>c.u[i+1])i++;const t=(u-c.u[i])/(c.u[i+1]-c.u[i]),a=c.p[i],b=c.p[i+1],lo=i===0?c.a[i]:c.a[i-1]+.5*ad(c.a[i-1],c.a[i]),hi=i===c.l.length-1?c.a[i]:c.a[i]+.5*ad(c.a[i],c.a[i+1]);return {p:[mix(a[0],b[0],t),mix(a[1],b[1],t)],a:lo+ad(lo,hi)*t}}
function move(c,angles){const p=[c.p[0].slice()];for(let i=0;i<c.l.length;i++){const a=c.a[i]+angles[i],q=p.at(-1);p.push([q[0]+c.l[i]*Math.cos(a),q[1]+c.l[i]*Math.sin(a)])}return chain(p)}
function map(q,u,r,m){const a=sample(r,u),b=sample(m,u),d=ad(a.a,b.a),co=Math.cos(d),si=Math.sin(d),x=q[0]-a.p[0],y=q[1]-a.p[1];return [b.p[0]+co*x-si*y,b.p[1]+si*x+co*y]}
export function deformPhoenix(mesh,phase,amp){
 const j=mesh.joints,far=chain(['farShoulder','farElbow','farWrist','farTip'].map(k=>j[k])),near=chain(['nearShoulder','nearElbow','nearWrist','nearTip'].map(k=>j[k])),tail=chain(['tailRoot','tailMid','tailTip'].map(k=>j[k])),crest=chain([j.crestRoot,[332,62],[432,32]]);
 const lift=p=>(wingStroke(p)+1)*.5;
 const angles=(p,a)=>[a*lift(p),a*(lift(p)+.42*lift(p-.065)),a*(lift(p)+.42*lift(p-.065)+.30*lift(p-.12))];
 const fw=move(far,angles(phase,amp)),nw=move(near,angles(phase-.035,-amp*.74)),tw=move(tail,[amp*.25*Math.sin(PI2*(phase-.2)),amp*.46*Math.sin(PI2*(phase-.35))]),cw=move(crest,[amp*.12*Math.sin(PI2*phase),amp*.22*Math.sin(PI2*(phase-.15))]);
 const out=[];
 for(let i=0;i<mesh.verts.length;i+=14){const v=mesh.verts.slice(i,i+14),q=[v[0]*W,v[1]*H],w=v.slice(2,8),den=w.reduce((a,b)=>a+b,0);if(!(den>0))throw Error('weights');const points=[q,map(q,v[11],crest,cw),q,map(q,v[8],far,fw),map(q,v[9],near,nw),map(q,v[10],tail,tw)];out.push([0,1].map(k=>points.reduce((s,p,i)=>s+w[i]*p[k],0)/den))}
 return {vertices:out,far:fw.p,near:nw.p,tail:tw.p};
}
const area=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
export function stressPhoenix(mesh,amp,steps=180){
 const orig=deformPhoenix(mesh,0,0),rest=orig.vertices;
 let minRatio=Infinity,maxRatio=0,flips=0,maxVertexDisplacementPx=0,maxLengthErrorPx=0,farMin=Infinity,farMax=-Infinity,nearMin=Infinity,nearMax=-Infinity;
 for(let s=0;s<=steps;s++){const p=deformPhoenix(mesh,s/steps,amp),v=p.vertices;
 for(let i=0;i<v.length;i++)maxVertexDisplacementPx=Math.max(maxVertexDisplacementPx,Math.hypot(v[i][0]-rest[i][0],v[i][1]-rest[i][1]));
 for(let i=0;i<mesh.indices.length;i+=3){const [a,b,c]=mesh.indices.slice(i,i+3),r=area(v[a],v[b],v[c])/area(rest[a],rest[b],rest[c]);minRatio=Math.min(minRatio,r);maxRatio=Math.max(maxRatio,r);if(r<=0)flips++}
 for(const k of ['far','near','tail'])for(let j=1;j<p[k].length;j++){const a=p[k][j],b=p[k][j-1],c=orig[k][j],d=orig[k][j-1];maxLengthErrorPx=Math.max(maxLengthErrorPx,Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-Math.hypot(c[0]-d[0],c[1]-d[1])))}
 const fy=p.far.at(-1)[1],ny=p.near.at(-1)[1];farMin=Math.min(farMin,fy);farMax=Math.max(farMax,fy);nearMin=Math.min(nearMin,ny);nearMax=Math.max(nearMax,ny)}
 return {amplitudeRad:amp,steps:steps+1,minRatio,maxRatio,flips,maxVertexDisplacementPx,maxLengthErrorPx,farTipYTravelPx:farMax-farMin,nearTipYTravelPx:nearMax-nearMin};
}
