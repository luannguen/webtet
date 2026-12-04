// ART-10C — camera-ray anchored relief, lab only; no added draw calls.
export const PROFILES=[
  {
    "id": "far-ridge",
    "position": [
      2.82,
      5.82,
      -53.5
    ],
    "grid": [
      28,
      4
    ],
    "size": [
      82,
      12.6
    ],
    "amplitude": 2,
    "frequency": 2.3,
    "phase": 0.25
  },
  {
    "id": "karst-mid",
    "position": [
      2.2,
      1.55,
      -35.2
    ],
    "grid": [
      36,
      8
    ],
    "size": [
      58,
      7.4
    ],
    "amplitude": 3.2,
    "frequency": 3,
    "phase": 0.7
  },
  {
    "id": "karst-right",
    "position": [
      16.2,
      1.35,
      -33.4
    ],
    "grid": [
      14,
      4
    ],
    "size": [
      26,
      7.2
    ],
    "amplitude": 1.5,
    "frequency": 2.1,
    "phase": 0.7
  },
  {
    "id": "village-left",
    "position": [
      -4.4,
      -0.22,
      -24.2
    ],
    "grid": [
      22,
      10
    ],
    "size": [
      23,
      6.8
    ],
    "amplitude": 1.25,
    "frequency": 2.4,
    "phase": 0.35
  },
  {
    "id": "village-right",
    "position": [
      14.8,
      -1.68,
      -22.2
    ],
    "grid": [
      12,
      4
    ],
    "size": [
      19.2,
      6.8
    ],
    "amplitude": 0.85,
    "frequency": 1.8,
    "phase": 0.35
  }
];
export function depthOffset(profile,u,v){
 const clamp=x=>Math.max(0,Math.min(1,x));
 const s=x=>{x=clamp(x);return x*x*(3-2*x)};
 // Pin all perimeter vertices. On villages the foot zone is pinned more broadly.
 const edge=s(u/.15)*s((1-u)/.15)*s(v/(profile.id.startsWith('village')?.35:.20))*s((1-v)/.18);
 const folded=.65*Math.sin(2*Math.PI*(u*profile.frequency+profile.phase))+.35*Math.sin(2*Math.PI*(u*1.1+v*.85+profile.phase));
 return profile.amplitude*edge*folded||0;
}
export function deformPositions(original,uv,profile,eye){
 if(original.length%3||uv.length*3!==original.length*2)throw Error('Invalid relief attributes');
 const out=new Float32Array(original.length),p=profile.position;
 for(let i=0;i<original.length/3;i++){
  const j=i*3,x=original[j]+p[0],y=original[j+1]+p[1],z=original[j+2]+p[2];
  const delta=depthOffset(profile,uv[2*i],uv[2*i+1]),denom=eye.z-z;
  if(!Number.isFinite(delta)||denom<=profile.amplitude+1)throw Error('Invalid relief depth');
  const f=1-delta/denom;
  out[j]=eye.x+(x-eye.x)*f-p[0];out[j+1]=eye.y+(y-eye.y)*f-p[1];out[j+2]=eye.z+(z-eye.z)*f-p[2];
 }
 return out;
}
export function createValleyDepth(scene,eye,profiles=PROFILES){
 const near=(a,b)=>Math.abs(a-b)<1e-5;
 const entries=profiles.map(profile=>{
  const matches=scene.children.filter(o=>{
   const p=o.geometry?.parameters,pos=o.position;
   return o.isMesh&&o.material?.uniforms?.uMap&&p&&pos&&profile.position.every((x,i)=>near(x,[pos.x,pos.y,pos.z][i]))&&p.widthSegments===profile.grid[0]&&p.heightSegments===profile.grid[1]&&near(p.width,profile.size[0])&&near(p.height,profile.size[1]);
  });
  if(matches.length!==1)throw Error('Relief signature changed: '+profile.id);
  const mesh=matches[0],geo=mesh.geometry,position=geo.attributes.position,uv=geo.attributes.uv;
  if(!position||!uv||position.itemSize!==3||uv.itemSize!==2||position.count!==uv.count)throw Error('Invalid relief geometry: '+profile.id);
  const original=new Float32Array(position.array);
  return {profile,geo,position,original,candidate:deformPositions(original,uv.array,profile,eye)};
 });
 if(new Set(entries.map(e=>e.geo)).size!==entries.length)throw Error('Shared geometry not supported');
 let mode='baseline';
 return {get mode(){return mode;},get layers(){return entries.map(e=>e.profile.id);},apply(next){
  if(next!=='baseline'&&next!=='relief266')throw Error('Unknown valley depth mode');
  if(next===mode)return;
  for(const e of entries){e.position.array.set(next==='relief266'?e.candidate:e.original);e.position.needsUpdate=true;e.geo.computeVertexNormals();e.geo.computeBoundingBox();e.geo.computeBoundingSphere();}
  mode=next;
 }};
}
