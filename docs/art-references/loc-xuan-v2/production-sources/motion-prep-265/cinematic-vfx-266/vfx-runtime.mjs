import * as THREE from 'three';
import {trailAt,buildSunLook,buildSkyLook} from './vfx-math.mjs';
// Two persistent strips, world-space vertices; no history buffer or additional animation clock.
export function createCinematicVfx(scene){
 const matches=scene.children.filter(o=>o.material?.isShaderMaterial&&o.material.fragmentShader.includes('float coreDisc = smoothstep(0.165, 0.105, r);'));
 if(matches.length!==1)throw Error('Sun disc signature changed');
 const sun=matches[0].material,base=sun.fragmentShader,candidate=buildSunLook(base);
 const skies=scene.children.filter(o=>o.material?.isShaderMaterial&&o.material.fragmentShader.includes('float sunDisc = smoothstep(0.00058, 0.00018, distSq);'));
 if(skies.length!==1)throw Error('Sky signature changed');
 const sky=skies[0].material,skyBase=sky.fragmentShader,skyCandidate=buildSkyLook(skyBase);
 const mat=new THREE.ShaderMaterial({vertexShader:`
 attribute float aOpacity;
 varying vec2 vUv;
 varying float vAlpha;
 void main(){vUv=uv;vAlpha=aOpacity;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
 `,fragmentShader:`
 varying vec2 vUv;
 varying float vAlpha;
 void main(){float crossFade=1.0-smoothstep(0.05,0.5,abs(vUv.y-0.5));float a=vAlpha*crossFade;if(a<0.002)discard;gl_FragColor=vec4(1.0,0.81,0.50,a);}
 `,transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,toneMapped:false,blending:THREE.NormalBlending});
 const count=13,meshes=Array.from({length:2},()=>{
  const g=new THREE.BufferGeometry(),pos=new Float32Array(count*6),alpha=new Float32Array(count*2),uv=new Float32Array(count*4),idx=[];
  for(let i=0;i<count;i++){uv.set([i/(count-1),0,i/(count-1),1],i*4);if(i<count-1){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
  g.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aOpacity',new THREE.BufferAttribute(alpha,1).setUsage(THREE.DynamicDrawUsage));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(idx);
  const mesh=new THREE.Mesh(g,mat);mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=7;scene.add(mesh);return mesh;
 });
 let mode='baseline';const p=new THREE.Vector3(),prev=new THREE.Vector3(),next=new THREE.Vector3(),tangent=new THREE.Vector3(),eye=new THREE.Vector3(),side=new THREE.Vector3(),camPos=new THREE.Vector3();
 return {get mode(){return mode;},update({enabled,t,model,camera,samples,mobile,reduced,release}){
  const desired=enabled?'cinematic266':'baseline';
  if(desired!==mode){sun.fragmentShader=enabled?candidate:base;sun.needsUpdate=true;sky.fragmentShader=enabled?skyCandidate:skyBase;sky.needsUpdate=true;mode=desired;}
  let visible=0;camera.getWorldPosition(camPos);
  meshes.forEach((mesh,k)=>{
   const points=enabled?trailAt(samples[k]??[],t,{mobile,reduced,release}):[];
   mesh.visible=false;if(points.length!==count)return;
   const g=mesh.geometry,a=g.attributes.position,b=g.attributes.aOpacity;
   for(let i=0;i<count;i++){
    p.fromArray(points[i].p).applyMatrix4(model.matrixWorld);
    prev.fromArray(points[Math.max(0,i-1)].p).applyMatrix4(model.matrixWorld);
    next.fromArray(points[Math.min(count-1,i+1)].p).applyMatrix4(model.matrixWorld);
    tangent.subVectors(next,prev);eye.subVectors(camPos,p);side.crossVectors(tangent,eye);
    if(side.lengthSq()<1e-10)side.set(0,1,0);else side.normalize();
    side.multiplyScalar(points[i].width*.5);
    a.setXYZ(2*i,p.x-side.x,p.y-side.y,p.z-side.z);a.setXYZ(2*i+1,p.x+side.x,p.y+side.y,p.z+side.z);
    b.setX(2*i,points[i].alpha);b.setX(2*i+1,points[i].alpha);
   }
   a.needsUpdate=true;b.needsUpdate=true;mesh.visible=true;visible++;
  });
  return visible;
 },dispose(){sun.fragmentShader=base;sun.needsUpdate=true;sky.fragmentShader=skyBase;sky.needsUpdate=true;for(const m of meshes){m.removeFromParent();m.geometry.dispose()}mat.dispose();}};
}
