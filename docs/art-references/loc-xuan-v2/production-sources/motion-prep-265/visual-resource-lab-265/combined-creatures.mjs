import * as THREE from 'three';
import {parseDragonRig} from '../dragon-fitted-reference.mjs';
import {deformDragonWithSecondary} from './dragon-motion.mjs';
import {prepareArticulation,deformArticulated} from '../dragon-art-layers-266/articulated-motion.mjs';
import contours from '../dragon-art-layers-266/contours.json';
import {reliefDepth,reliefYaw} from '../dragon-relief-266/relief.mjs';
export {deformDragonWithSecondary} from './dragon-motion.mjs';
import {dragonAt,flockAt} from './combined-motion.mjs';
import {SELECTED_DRAGON} from './dragon-flight.mjs';
import audit from '../existing-rig-audit.json';
import rigText from '@animation/creatures/dragonRigData.ts?raw';
import dragonURL from '@asset/seasonal/spring-2027/dragon/dragon-artwork-v243-hero.webp?url';
import atlasURL from '../swallow-motion-265/swallow-layered-cycle-32.webp?url';
import atlasInfo from '../swallow-motion-265/swallow-layered-manifest.json';
import {HERO_WORLD_ANCHORS} from '@animation/environment/HeroSceneAnchors.ts';

const lerp=(a,b,t)=>a+(b-a)*t;

export async function createCombinedCreatures(scene){
 const loader=new THREE.TextureLoader(),[dragonTex,atlas]=await Promise.all([loader.loadAsync(dragonURL),loader.loadAsync(atlasURL)]);
 if(dragonTex.image.width!==1200||dragonTex.image.height!==645||atlas.image.width!==3072||atlas.image.height!==1536)throw Error('creature art dimensions mismatch');
 for(const t of [dragonTex,atlas]){t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;}
 const rig=parseDragonRig(rigText),geo=new THREE.BufferGeometry(),n=rig.verts.length/12,positions=new Float32Array(n*3),uv=new Float32Array(n*2);
 for(let i=0;i<n;i++){uv[i*2]=rig.verts[i*12];uv[i*2+1]=1-rig.verts[i*12+1];}
 geo.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
 geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
 geo.setIndex(rig.indices);
 // Custom emergence feathering shader so dragon rises softly out of left-bank ground mist (zero hard pop).
 const dragonUniforms={
  uMap:{value:dragonTex},
  uOpacity:{value:1.0},
  uRevealY:{value:-1.0},
  uWorldReveal:{value:0},uWorldRevealY:{value:-1.8},uDawnWarmth:{value:0},
 };
 const material=new THREE.ShaderMaterial({
  uniforms:dragonUniforms,
  vertexShader:`
   varying vec2 vUv;
   varying float vLocalY;
   varying float vWorldY;
   void main(){
    vUv=uv;
    vLocalY=position.y;
    vWorldY=(modelMatrix*vec4(position,1.0)).y;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
   }`,
  fragmentShader:`
   uniform sampler2D uMap;
   uniform float uOpacity;
   uniform float uRevealY;
   uniform float uWorldReveal;
   uniform float uWorldRevealY;
   uniform float uDawnWarmth;
   varying vec2 vUv;
   varying float vLocalY;
   varying float vWorldY;
   void main(){
    vec4 c=texture2D(uMap,vUv);
    if(c.a<0.01)discard;
    float reveal=smoothstep(uRevealY-0.16,uRevealY+0.12,vLocalY);
    float worldReveal=smoothstep(uWorldRevealY-0.12,uWorldRevealY+0.20,vWorldY);
    float a=c.a*uOpacity*mix(reveal,worldReveal,uWorldReveal);
    if(a<0.01)discard;
    float rim=smoothstep(0.25,0.94,vUv.y)*smoothstep(0.20,0.90,vUv.x);
    vec3 lit=mix(c.rgb,min(vec3(1.0),c.rgb*vec3(1.17,1.07,0.92)+vec3(0.08,0.035,0.0)),rim*uDawnWarmth);
    gl_FragColor=vec4(lit,a);
   }`,
  transparent:true,
  depthWrite:false,
  side:THREE.DoubleSide,
  toneMapped:false,
 });
 const dragon=new THREE.Mesh(geo,material);dragon.frustumCulled=false;dragon.renderOrder=8;scene.add(dragon);

 const birds=[],anchor=atlasInfo.bodyAnchorPx,cell=384;
 for(let i=0;i<4;i++){
  const g=new THREE.PlaneGeometry(1,1);
  g.translate(0.5-anchor[0]/cell,anchor[1]/cell-0.5,0);
  const m=new THREE.MeshBasicMaterial({map:atlas,transparent:true,depthWrite:false,alphaTest:0.01,toneMapped:false});
  const o=new THREE.Mesh(g,m);o.renderOrder=9;scene.add(o);birds.push(o);
 }
 const q=new THREE.Quaternion(),qy=new THREE.Quaternion(),z=new THREE.Vector3(0,0,1),y=new THREE.Vector3(0,1,0);
 const depth=Float32Array.from({length:n},(_,i)=>reliefDepth(rig.verts.slice(i*12,i*12+12)));
 const articulation=prepareArticulation(rig,contours);
 let lastState={dragon:null,birds:[]};

 function update(t,camera,{mobile=false,reducedMotion=false,visible=true,dragonVariant=SELECTED_DRAGON,dawnWarmth=0}={}){
  const clock=reducedMotion?8:t;
  const d=dragonAt(clock,HERO_WORLD_ANCHORS.groundLaunch,dragonVariant);
  const articulated=dragonVariant===SELECTED_DRAGON,relief=dragonVariant==='relief266'||articulated;
  const p=articulated?deformArticulated(rig,audit.dragon.spinePx,articulation,d.phase,d.amplitude):deformDragonWithSecondary(rig,audit.dragon.spinePx,d.phase,d.amplitude,relief?'inertial266':dragonVariant);
  for(let i=0;i<n;i++){
   positions[3*i]=(p.vertices[i][0]-600)/1200;
   positions[3*i+1]=(322.5-p.vertices[i][1])/1200;
   positions[3*i+2]=relief?depth[i]:0;
  }
  geo.attributes.position.needsUpdate=true;
  dragon.position.set(...d.p);
  dragon.quaternion.copy(camera.quaternion).multiply(q.setFromAxisAngle(z,d.headingPitch));
  if(relief)dragon.quaternion.multiply(qy.setFromAxisAngle(y,reducedMotion?0:reliefYaw(clock,d.phase,d.amplitude)));
  dragon.scale.setScalar(d.width);
  dragonUniforms.uOpacity.value=d.opacity;
  dragonUniforms.uDawnWarmth.value=Math.max(0,Math.min(1,dawnWarmth));
  // Softly lifts bottom reveal veil from tail upward as dragon clears the left bank mist (0..1.85s).
  dragonUniforms.uRevealY.value=reducedMotion?-1.0:lerp(0.18,-0.55,d.emergenceProgress);
  dragonUniforms.uWorldReveal.value=articulated&&!reducedMotion?1:0;
  dragonUniforms.uWorldRevealY.value=d.worldRevealY??-1.8;
  dragon.visible=visible;

  const birdStates=[];
  for(let i=0;i<birds.length;i++){
   const o=birds[i],b=flockAt(clock,i),f=b.frame,col=f%8,row=Math.floor(f/8),attr=o.geometry.attributes.uv;
   // PlaneGeometry UV order: top-left, top-right, bottom-left, bottom-right; half texel guard.
   const left=(col*cell+0.5)/3072,right=((col+1)*cell-0.5)/3072,top=1-(row*cell+0.5)/1536,bottom=1-((row+1)*cell-0.5)/1536;
   attr.setXY(0,left,top);attr.setXY(1,right,top);attr.setXY(2,left,bottom);attr.setXY(3,right,bottom);attr.needsUpdate=true;
   o.position.set(...b.p);
   o.scale.setScalar(b.width);
   o.quaternion.copy(camera.quaternion).multiply(q.setFromAxisAngle(z,b.bank));
   o.material.opacity=b.opacity;
   o.visible=visible&&!reducedMotion&&i<(mobile?2:4);
   birdStates.push({index:i,frame:f,glide:+b.glideAmount.toFixed(3),bank:+b.bank.toFixed(3),visible:o.visible});
  }
  lastState={dragon:d,birds:birdStates};
  return lastState;
 }

 function dispose(){
  scene.remove(dragon,...birds);
  geo.dispose();material.dispose();
  for(const o of birds){o.geometry.dispose();o.material.dispose();}
  dragonTex.dispose();atlas.dispose();
 }
 return {update,dispose,getState:()=>lastState};
}
