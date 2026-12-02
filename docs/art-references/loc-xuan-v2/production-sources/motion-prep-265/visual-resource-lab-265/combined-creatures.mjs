import * as THREE from 'three';
import {parseDragonRig,deformDragon} from '../dragon-fitted-reference.mjs';
import {dragonAt,flockAt} from './combined-motion.mjs';
import audit from '../existing-rig-audit.json';
import rigText from '@animation/creatures/dragonRigData.ts?raw';
import dragonURL from '@asset/seasonal/spring-2027/dragon/dragon-artwork-v243-hero.webp?url';
import atlasURL from '../swallow-motion-265/swallow-layered-cycle-32.webp?url';
import atlasInfo from '../swallow-motion-265/swallow-layered-manifest.json';
import {HERO_WORLD_ANCHORS} from '@animation/environment/HeroSceneAnchors.ts';
export async function createCombinedCreatures(scene){
 const loader=new THREE.TextureLoader(),[dragonTex,atlas]=await Promise.all([loader.loadAsync(dragonURL),loader.loadAsync(atlasURL)]);
 if(dragonTex.image.width!==1200||dragonTex.image.height!==645||atlas.image.width!==3072||atlas.image.height!==1536)throw Error('creature art dimensions mismatch');
 for(const t of [dragonTex,atlas]){t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;}
 const rig=parseDragonRig(rigText),geo=new THREE.BufferGeometry(),n=rig.verts.length/12,positions=new Float32Array(n*3),uv=new Float32Array(n*2);
 for(let i=0;i<n;i++){uv[i*2]=rig.verts[i*12];uv[i*2+1]=1-rig.verts[i*12+1];}
 geo.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.setIndex(rig.indices);
 const material=new THREE.MeshBasicMaterial({map:dragonTex,transparent:true,depthWrite:false,alphaTest:.01,side:THREE.DoubleSide,toneMapped:false});
 const dragon=new THREE.Mesh(geo,material);dragon.frustumCulled=false;dragon.renderOrder=8;scene.add(dragon);
 const birds=[],anchor=atlasInfo.bodyAnchorPx,cell=384;
 for(let i=0;i<4;i++){const g=new THREE.PlaneGeometry(1,1);g.translate(.5-anchor[0]/cell,anchor[1]/cell-.5,0);const m=new THREE.MeshBasicMaterial({map:atlas,transparent:true,depthWrite:false,alphaTest:.01,toneMapped:false});const o=new THREE.Mesh(g,m);o.renderOrder=9;scene.add(o);birds.push(o);}
 const q=new THREE.Quaternion(),z=new THREE.Vector3(0,0,1);
 function update(t,camera,{mobile=false,reducedMotion=false,visible=true}={}){
  const clock=reducedMotion?8:t,d=dragonAt(clock,HERO_WORLD_ANCHORS.groundLaunch),p=deformDragon(rig,audit.dragon.spinePx,d.phase,d.amplitude);
  for(let i=0;i<n;i++){positions[3*i]=(p.vertices[i][0]-600)/1200;positions[3*i+1]=(322.5-p.vertices[i][1])/1200;positions[3*i+2]=0;}
  geo.attributes.position.needsUpdate=true;dragon.position.set(...d.p);dragon.quaternion.copy(camera.quaternion);dragon.scale.setScalar(d.width);dragon.material.opacity=d.opacity;dragon.visible=visible;
  for(let i=0;i<birds.length;i++){const o=birds[i],b=flockAt(clock,i),f=b.frame,col=f%8,row=Math.floor(f/8),attr=o.geometry.attributes.uv;
   // PlaneGeometry UV order: top-left, top-right, bottom-left, bottom-right; half texel guard.
   const left=(col*cell+.5)/3072,right=((col+1)*cell-.5)/3072,top=1-(row*cell+.5)/1536,bottom=1-((row+1)*cell-.5)/1536;
   attr.setXY(0,left,top);attr.setXY(1,right,top);attr.setXY(2,left,bottom);attr.setXY(3,right,bottom);attr.needsUpdate=true;
   o.position.set(...b.p);o.scale.setScalar(b.width);o.quaternion.copy(camera.quaternion).multiply(q.setFromAxisAngle(z,b.bank));o.material.opacity=b.opacity;o.visible=visible&&!reducedMotion&&i<(mobile?2:4);
  }
 }
 function dispose(){scene.remove(dragon,...birds);geo.dispose();material.dispose();for(const o of birds){o.geometry.dispose();o.material.dispose();}dragonTex.dispose();atlas.dispose();}
 return {update,dispose};
}
