import assert from 'node:assert/strict';
import {PROFILES,deformPositions,depthOffset,createValleyDepth} from './valley-depth.mjs';
const eye={x:0,y:2.35,z:18.5};
const meshes=PROFILES.map(p=>{
 const pos=[],uv=[];
 for(let y=0;y<=p.grid[1];y++)for(let x=0;x<=p.grid[0];x++){
  const u=x/p.grid[0],v=y/p.grid[1];pos.push((u-.5)*p.size[0],(v-.5)*p.size[1],0);uv.push(u,v);
 }
 const position={itemSize:3,count:pos.length/3,array:Float32Array.from(pos)},tex={itemSize:2,count:uv.length/2,array:Float32Array.from(uv)};
 const geometry={parameters:{width:p.size[0],height:p.size[1],widthSegments:p.grid[0],heightSegments:p.grid[1]},attributes:{position,uv:tex},computeVertexNormals(){},computeBoundingBox(){},computeBoundingSphere(){}};
 const [x,y,z]=p.position;
 return {isMesh:true,position:{x,y,z},material:{uniforms:{uMap:{value:{}}}},geometry};
});
const originals=meshes.map(m=>m.geometry.attributes.position.array.slice());
const adapter=createValleyDepth({children:meshes},eye);
adapter.apply('relief266');
assert.equal(adapter.layers.length,5);
for(let n=0;n<meshes.length;n++){
 const p=PROFILES[n],g=meshes[n].geometry,base=originals[n],out=g.attributes.position.array,uv=g.attributes.uv.array;
 assert.notDeepEqual(out,base);
 for(let i=0;i<uv.length/2;i++){
  const j=3*i,a=[0,1,2].map(k=>base[j+k]+p.position[k]-[eye.x,eye.y,eye.z][k]),b=[0,1,2].map(k=>out[j+k]+p.position[k]-[eye.x,eye.y,eye.z][k]);
  assert.ok(Math.abs(a[0]/a[2]-b[0]/b[2])<1e-6);
  assert.ok(Math.abs(a[1]/a[2]-b[1]/b[2])<1e-6);
  assert.ok(Math.abs(out[j+2]-base[j+2])<=p.amplitude+1e-5);
  if([0,1].includes(uv[i*2])||[0,1].includes(uv[i*2+1]))assert.equal(depthOffset(p,uv[i*2],uv[i*2+1]),0);
 }
}
adapter.apply('baseline');
meshes.forEach((m,i)=>assert.deepEqual(m.geometry.attributes.position.array,originals[i]));
assert.throws(()=>createValleyDepth({children:meshes.slice(1)},eye));
console.log('ART-10C source test pass; browser visual proof not included');
