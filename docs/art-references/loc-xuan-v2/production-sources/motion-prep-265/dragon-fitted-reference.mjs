// Fitted 2D reference, existing calibrated 22-node spine, native art pixel coordinates.
export function parseDragonRig(text){
 const arr=n=>{const i=text.indexOf(n+' = new '),a=text.indexOf('[',i),b=text.indexOf(']',a);if(i<0||a<0||b<0)throw Error('missing '+n);return text.slice(a+1,b).split(',').map(x=>x.trim()).filter(Boolean).map(x=>{const n=Number(x);if(!Number.isFinite(n))throw Error('nonfinite');return n})};
 const names=['headCore','rearManeSoft','frontLeftLimb','frontRightLimb','hindLeftLimb','hindRightLimb'];
 const anchors=names.map(n=>{const line=text.split('\n').find(l=>l.trim().startsWith(n+': { x:'));if(!line)throw Error('missing '+n);const v=line.match(/[0-9]+(?:\.[0-9]+)?/g).map(Number);return {x:v[0]*1200,y:v[1]*645,u:v[2]}});
 const verts=arr('DRAGON_MESH_PACKED_VERTS'),indices=arr('DRAGON_MESH_INDICES');if(verts.length%12||indices.length%3||indices.some(i=>!Number.isInteger(i)||i<0||i>=verts.length/12))throw Error('mesh shape');return {verts,indices,anchors};
}
const TAU=2*Math.PI,lerp=(a,b,t)=>a+(b-a)*t;
const angleDiff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function chain(points){
 const lengths=[],angles=[],arc=[0];
 for(let i=1;i<points.length;i++){const dx=points[i][0]-points[i-1][0],dy=points[i][1]-points[i-1][1];lengths.push(Math.hypot(dx,dy));angles.push(Math.atan2(dy,dx));arc.push(arc.at(-1)+lengths.at(-1));}
 const total=arc.at(-1);return {points,lengths,angles,arc:arc.map(v=>v/total)};
}
function sample(c,u){
 u=Math.max(0,Math.min(1,u));let j=0;while(j<c.lengths.length-1&&u>c.arc[j+1])j++;
 const s=(u-c.arc[j])/(c.arc[j+1]-c.arc[j]),a=c.points[j],b=c.points[j+1];
 const left=j===0?c.angles[j]:c.angles[j-1]+.5*angleDiff(c.angles[j-1],c.angles[j]);
 const right=j===c.angles.length-1?c.angles[j]:c.angles[j]+.5*angleDiff(c.angles[j],c.angles[j+1]);
 return {p:[lerp(a[0],b[0],s),lerp(a[1],b[1],s)],angle:left+angleDiff(left,right)*s};
}
export function solveRestSpine(rest,phase,amplitudeRad,wave=null){
 const c=chain(rest),pts=[rest[0].slice()];
 for(let i=0;i<c.lengths.length;i++){
  const u=(c.arc[i]+c.arc[i+1])*.5,delta=wave?wave(u,phase,amplitudeRad):amplitudeRad*(.22+.78*u)*Math.sin(TAU*(phase-1.35*u));
  const a=c.angles[i]+delta,p=pts.at(-1);pts.push([p[0]+c.lengths[i]*Math.cos(a),p[1]+c.lengths[i]*Math.sin(a)]);
 }
 return {rest:c,moved:chain(pts)};
}
function transform(q,a,b){const d=angleDiff(a.angle,b.angle),co=Math.cos(d),si=Math.sin(d),x=q[0]-a.p[0],y=q[1]-a.p[1];return [b.p[0]+x*co-y*si,b.p[1]+x*si+y*co]}
export function deformDragon(mesh,spine,phase,amplitudeRad){
 const {rest,moved}=solveRestSpine(spine,phase,amplitudeRad);
 const rigid=mesh.anchors.map(a=>{const r=sample(rest,a.u),m=sample(moved,a.u),pivot=[a.x,a.y];return {r:{p:pivot,angle:r.angle},m:{p:transform(pivot,r,m),angle:m.angle}}});
 const out=[];
 for(let i=0;i<mesh.verts.length;i+=12){
  const v=mesh.verts.slice(i,i+12),q=[v[0]*1200,v[1]*645],ws=v.slice(5,11),sum=ws.reduce((a,b)=>a+b,0),wsp=Math.max(0,1-sum),den=wsp+sum;
  const sp=transform(q,sample(rest,v[3]),sample(moved,v[3]));let x=wsp*sp[0],y=wsp*sp[1];
  ws.forEach((w,j)=>{if(w){const z=transform(q,rigid[j].r,rigid[j].m);x+=w*z[0];y+=w*z[1]}});
  out.push([x/den,y/den]);
 }
 return {vertices:out,spine:moved.points};
}
function area(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])}
export function stress(mesh,spine,amp,steps=180){
 const orig=deformDragon(mesh,spine,0,0).vertices;
 let minRatio=Infinity,maxRatio=0,flips=0,maxDisplacementPx=0,maxBoneError=0;
 for(let s=0;s<=steps;s++){
  const pose=deformDragon(mesh,spine,s/steps,amp),v=pose.vertices;
  for(let i=0;i<v.length;i++)maxDisplacementPx=Math.max(maxDisplacementPx,Math.hypot(v[i][0]-orig[i][0],v[i][1]-orig[i][1]));
  for(let i=0;i<mesh.indices.length;i+=3){const [a,b,c]=mesh.indices.slice(i,i+3),ratio=area(v[a],v[b],v[c])/area(orig[a],orig[b],orig[c]);minRatio=Math.min(minRatio,ratio);maxRatio=Math.max(maxRatio,ratio);if(ratio<=0)flips++}
  for(let i=1;i<spine.length;i++){const a=pose.spine[i-1],b=pose.spine[i],c=spine[i-1],d=spine[i];maxBoneError=Math.max(maxBoneError,Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-Math.hypot(c[0]-d[0],c[1]-d[1])))}
 }
 return {amplitudeRad:amp,steps:steps+1,minRatio,maxRatio,flips,maxDisplacementPx,maxBoneError};
}
