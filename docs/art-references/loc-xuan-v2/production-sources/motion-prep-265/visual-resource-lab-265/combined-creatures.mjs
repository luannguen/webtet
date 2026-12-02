import * as THREE from 'three';
import {parseDragonRig,solveRestSpine} from '../dragon-fitted-reference.mjs';
import {dragonAt,flockAt} from './combined-motion.mjs';
import audit from '../existing-rig-audit.json';
import rigText from '@animation/creatures/dragonRigData.ts?raw';
import dragonURL from '@asset/seasonal/spring-2027/dragon/dragon-artwork-v243-hero.webp?url';
import atlasURL from '../swallow-motion-265/swallow-layered-cycle-32.webp?url';
import atlasInfo from '../swallow-motion-265/swallow-layered-manifest.json';
import {HERO_WORLD_ANCHORS} from '@animation/environment/HeroSceneAnchors.ts';

const TAU=2*Math.PI;
const lerp=(a,b,t)=>a+(b-a)*t;
const angleDiff=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

function sampleChain(c,u){
 u=Math.max(0,Math.min(1,u));
 let j=0;
 while(j<c.lengths.length-1&&u>c.arc[j+1])j++;
 const s=(u-c.arc[j])/(c.arc[j+1]-c.arc[j]),a=c.points[j],b=c.points[j+1];
 const left=j===0?c.angles[j]:c.angles[j-1]+0.5*angleDiff(c.angles[j-1],c.angles[j]);
 const right=j===c.angles.length-1?c.angles[j]:c.angles[j]+0.5*angleDiff(c.angles[j],c.angles[j+1]);
 return {p:[lerp(a[0],b[0],s),lerp(a[1],b[1],s)],angle:left+angleDiff(left,right)*s};
}

function xform(q,a,b){
 const d=angleDiff(a.angle,b.angle),co=Math.cos(d),si=Math.sin(d),x=q[0]-a.p[0],y=q[1]-a.p[1];
 return [b.p[0]+x*co-y*si,b.p[1]+x*si+y*co];
}

// Secondary lag parameters for the 6 calibrated anchors:
// [headCore, rearManeSoft, frontLeftLimb, frontRightLimb, hindLeftLimb, hindRightLimb]
// Small safe angles keep minAreaRatio > 0.22 and 0 triangle flips while animating mane, limbs and whiskers.
const SECONDARY_SWAY=[
 {amp:0.015,lag:0.02}, // headCore: subtle head lead counter-bob
 {amp:0.085,lag:0.12}, // rearManeSoft: trailing mane wave
 {amp:0.105,lag:0.20}, // frontLeftLimb: forelimb trail
 {amp:0.095,lag:0.27}, // frontRightLimb: opposite-phase forelimb
 {amp:0.115,lag:0.48}, // hindLeftLimb: hindlimb trail
 {amp:0.105,lag:0.56}, // hindRightLimb: opposite-phase hindlimb
];

export function deformDragonWithSecondary(mesh,spine,phase,amplitudeRad){
 const {rest,moved}=solveRestSpine(spine,phase,amplitudeRad);
 const ampScale=amplitudeRad/0.16;
 const rigid=mesh.anchors.map((a,idx)=>{
  const r=sampleChain(rest,a.u),m=sampleChain(moved,a.u),pivot=[a.x,a.y];
  const sw=SECONDARY_SWAY[idx];
  const extra=sw.amp*ampScale*Math.sin(TAU*(phase-sw.lag));
  return {r:{p:pivot,angle:r.angle},m:{p:xform(pivot,r,m),angle:m.angle+extra}};
 });
 const out=[];
 for(let i=0;i<mesh.verts.length;i+=12){
  const v=mesh.verts.slice(i,i+12),q=[v[0]*1200,v[1]*645],ws=v.slice(5,11),sum=ws.reduce((a,b)=>a+b,0),wsp=Math.max(0,1-sum),den=wsp+sum;
  const sp=xform(q,sampleChain(rest,v[3]),sampleChain(moved,v[3]));
  let x=wsp*sp[0],y=wsp*sp[1];
  ws.forEach((w,j)=>{if(w){const z=xform(q,rigid[j].r,rigid[j].m);x+=w*z[0];y+=w*z[1];}});
  let px=x/den,py=y/den;
  // Gentle wind flutter on forward whiskers/antlers past headCore (nx > 0.85, wHead > 0.5).
  if(v[0]>0.85&&ws[0]>0.5){
   const tip=Math.min(1,(v[0]-0.85)/0.14);
   const flutter=4.8*tip*tip*ampScale*Math.sin(TAU*(phase*1.5-0.08-0.18*tip)+v[1]*4.0);
   py+=flutter;
   px-=Math.abs(flutter)*0.18;
  }
  out.push([px,py]);
 }
 return {vertices:out,spine:moved.points};
}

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
 };
 const material=new THREE.ShaderMaterial({
  uniforms:dragonUniforms,
  vertexShader:`
   varying vec2 vUv;
   varying float vLocalY;
   void main(){
    vUv=uv;
    vLocalY=position.y;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
   }`,
  fragmentShader:`
   uniform sampler2D uMap;
   uniform float uOpacity;
   uniform float uRevealY;
   varying vec2 vUv;
   varying float vLocalY;
   void main(){
    vec4 c=texture2D(uMap,vUv);
    if(c.a<0.01)discard;
    float reveal=smoothstep(uRevealY-0.16,uRevealY+0.12,vLocalY);
    float a=c.a*uOpacity*reveal;
    if(a<0.01)discard;
    gl_FragColor=vec4(c.rgb,a);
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
 const q=new THREE.Quaternion(),z=new THREE.Vector3(0,0,1);
 let lastState={dragon:null,birds:[]};

 function update(t,camera,{mobile=false,reducedMotion=false,visible=true}={}){
  const clock=reducedMotion?8:t;
  const d=dragonAt(clock,HERO_WORLD_ANCHORS.groundLaunch);
  const p=deformDragonWithSecondary(rig,audit.dragon.spinePx,d.phase,d.amplitude);
  for(let i=0;i<n;i++){
   positions[3*i]=(p.vertices[i][0]-600)/1200;
   positions[3*i+1]=(322.5-p.vertices[i][1])/1200;
   positions[3*i+2]=0;
  }
  geo.attributes.position.needsUpdate=true;
  dragon.position.set(...d.p);
  dragon.quaternion.copy(camera.quaternion).multiply(q.setFromAxisAngle(z,d.headingPitch));
  dragon.scale.setScalar(d.width);
  dragonUniforms.uOpacity.value=d.opacity;
  // Softly lifts bottom reveal veil from tail upward as dragon clears the left bank mist (0..1.85s).
  dragonUniforms.uRevealY.value=reducedMotion?-1.0:lerp(0.18,-0.55,d.emergenceProgress);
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
