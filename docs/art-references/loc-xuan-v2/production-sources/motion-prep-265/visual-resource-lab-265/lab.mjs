import * as THREE from 'three';
import {createCombinedCreatures} from './combined-creatures.mjs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {HeroLandscapePass} from '@/ui/scene/HeroLandscapePass.ts';
import {createSceneConfig} from '@animation/engine/sceneConfig.ts';
import {TimelineController} from '@animation/engine/TimelineController.ts';
import {reliefPoint} from '../phoenix-roof-registration-265/roof-registration.mjs';
import {contactShadow,wakeAt,moteAt,atmosphereAt} from '../effects-resource-265/effect-motion.mjs';
import cfg from '../phoenix-ankle-clearance-265/fit.json';
import glbURL from '../phoenix-ankle-clearance-265/phoenix-ankle-clearance.glb?url';
import wingA from '../phoenix-lookdev-265/wing-albedo.png?url';
import wingN from '../phoenix-lookdev-265/wing-normal.png?url';
import wingO from '../phoenix-lookdev-265/wing-orm.png?url';
import tailA from '../phoenix-lookdev-265/tail-albedo.png?url';
import tailN from '../phoenix-lookdev-265/tail-normal.png?url';
import tailO from '../phoenix-lookdev-265/tail-orm.png?url';
import bodyA from '../phoenix-lookdev-265/body-albedo.png?url';
import bodyN from '../phoenix-lookdev-265/body-normal.png?url';
import bodyO from '../phoenix-lookdev-265/body-orm.png?url';
import cloudURL from '../ornamental-cloud-265/auspicious-cloud-master-1920x360.png?url';
import moteURL from '../effects-resource-265/golden-mote-128.png?url';
import wakeURL from '../effects-resource-265/wing-wake-512x128.png?url';
import shadowURL from '../effects-resource-265/contact-shadow-256.png?url';
import referenceURL from '@asset/seasonal/spring-2027/phoenix/phoenix-artwork-v255-hero.webp?url';
const $=id=>document.getElementById(id),status=$('status'),stage=$('stage'),fx=$('fx'),ctx=fx.getContext('2d');
$('ref').src=referenceURL;
$('reduce').checked=matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer,landscape,mixer,action,model,clip,closeScene,closeCamera,clock=0,last=0,raf=0,playing=false,ready=false,disposed=false,loadError=null,W=1,H=1;
let originals=[],replacements=[],textures=[],images={},ro,combined;
const timeline=new TimelineController(30);
const origin=reliefPoint(cfg,...cfg.perchPixel),contact=new THREE.Vector3(...origin);
const loadImage=url=>new Promise((ok,fail)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>fail(Error('FX image load failed'));i.src=url;});
function fail(e){loadError=String(e?.message??e);stop();status.textContent='ERROR: '+loadError;}
function stop(){playing=false;cancelAnimationFrame(raf);$('play').textContent='Phát';last=0;}
function frameContext(t){
 const reduced=$('reduce').checked,mobile=$('mobile').checked,config=createSceneConfig(mobile?'low':'high',true);
 config.parallax.mouseEnabled=false;config.parallax.scrollEnabled=false;
 // Existing landscape renderer already contains atmosphere. New strip is optional, and old ornamental plates are suppressed when selected.
 if($('cloud').checked)config.layers.clouds=false;
 return {nowMs:t*1000,dtSec:0,wallDtSec:0,elapsedSec:t,timeline:timeline.evaluate(t),pointer:{normalizedX:0,normalizedY:0,viewportX:50,viewportY:50,velocityX:0,velocityY:0,isInsideHero:false,isActive:false},viewport:{width:W,height:H,isMobile:mobile,isTablet:false,hasFinePointer:false,devicePixelRatio:1},heroExitProgress:0,config,isReducedMotion:reduced};
}
function initLighting(scene){const hemi=new THREE.HemisphereLight(0xffe3af,0x56342c,2.1),key=new THREE.DirectionalLight(0xffd3a0,3.0),fill=new THREE.DirectionalLight(0xbfd6ef,1.25);key.position.set(-4,7,7);fill.position.set(3,2,-4);scene.add(hemi,key,fill);}
const materialName={M_PhoenixWingFeather:'wing',M_PhoenixTailPlume:'tail',M_PhoenixBodyPlumage:'body'};
async function tex(url,srgb){const t=await new THREE.TextureLoader().loadAsync(url);t.flipY=false;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;textures.push(t);return t;}
async function maps(){
 const table={wing:[wingA,wingN,wingO],tail:[tailA,tailN,tailO],body:[bodyA,bodyN,bodyO]};
 const pairs=await Promise.all(Object.entries(table).map(async ([k,u])=>[k,await Promise.all(u.map((v,i)=>tex(v,i===0)))]));return Object.fromEntries(pairs);
}
function switchMaterials(){
 const useNew=$('material').value==='new';
 for(let i=0;i<originals.length;i++){const a=originals[i];a.mesh.material=useNew?replacements[i]:a.material;}
}
function assignMaterials(table){
 model.traverse(o=>{
  if(!o.isMesh)return;
  const a=o.material;if(Array.isArray(a))throw Error('unexpected multi-material mesh');
  const part=materialName[a.name];if(!part)return;const [color,normal,orm]=table[part],b=a.clone();b.map=color;b.normalMap=normal;b.normalScale.set(.75,.75);b.roughnessMap=orm;b.metalnessMap=orm;b.roughness=1;b.metalness=1;b.needsUpdate=true;
  originals.push({mesh:o,material:a});replacements.push(b);
 });if(originals.length!==3)throw Error('expected three named plumage materials, got '+originals.length);switchMaterials();
}
function resize(){
 const r=stage.getBoundingClientRect();W=Math.max(320,Math.round(r.width));H=Math.max(180,Math.round(r.height));renderer.setPixelRatio(1);renderer.setSize(W,H,false);fx.width=W;fx.height=H;landscape.setSize(W,H);closeCamera.aspect=W/H;closeCamera.updateProjectionMatrix();if(ready)draw();
}
function imageAt(img,x,y,w,h,alpha,rotation=0){if(!img||alpha<=0)return;ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.rotate(rotation);ctx.drawImage(img,-w/2,-h/2,w,h);ctx.restore();}
function projected(p,camera){const q=p.clone().project(camera);return [(q.x+1)*W/2,(1-q.y)*H/2,q.z];}
function drawFX(t,cam){
 ctx.clearRect(0,0,W,H);if($('view').value!=='roof')return;
 const reduced=$('reduce').checked,mobile=$('mobile').checked,[x,y,z]=projected(contact,cam);
 if($('effects').checked&&z>-1&&z<1){
  const age=t-1.45,height=Math.max(0,model.getObjectByName('Root').position.y*cfg.scale),s=contactShadow(height);
  // Contact overlay is deliberately a QA approximation, not a physically registered support or production occlusion implementation.
  imageAt(images.shadow,x,y+2,28*s.scale,8*s.scale,s.opacity);
  if(!reduced){const w=wakeAt(age);imageAt(images.wake,x+12,y-12-age*22,65*w.scale,17*w.scale,w.opacity,-.32);
   for(let i=0;i<(mobile?8:24);i++){const m=moteAt(i,age,{mobile});if(m.visible)imageAt(images.mote,x+m.x*90,y-m.y*90,5,5,m.opacity);}
  }
 }
 // The foreground texture is not applied as an unrestricted fullscreen mask; preserve an open center river view in this lab.
 if($('cloud').checked){const a=atmosphereAt(t,{reducedMotion:reduced}),w=W,h=w*360/1920,shift=reduced?0:Math.sin(t*.45)*W*.008;
  ctx.save();const mask=ctx.createLinearGradient(0,0,W,0);mask.addColorStop(0,'rgba(0,0,0,1)');mask.addColorStop(.29,'rgba(0,0,0,1)');mask.addColorStop(.43,'rgba(0,0,0,0)');mask.addColorStop(.65,'rgba(0,0,0,0)');mask.addColorStop(.79,'rgba(0,0,0,1)');mask.addColorStop(1,'rgba(0,0,0,1)');
  // Use a separate offscreen compositing surface so the mask never removes other effects.
  const off=cloudCanvas;if(off.width!==W||off.height!==H){off.width=W;off.height=H;}const g=off.getContext('2d');g.clearRect(0,0,W,H);g.globalCompositeOperation='source-over';g.globalAlpha=Math.min(1,a.cloudOpacity+.24);g.drawImage(images.cloud,shift,H-h*.69,w,h);g.globalAlpha=1;g.globalCompositeOperation='destination-in';g.fillStyle=mask;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';ctx.drawImage(off,0,0);ctx.restore();
 }
}
const cloudCanvas=document.createElement('canvas');
function draw(){
 if(!ready||disposed||loadError)return;
 const t=$('reduce').checked?0:clock;action.paused=false;mixer.setTime(Math.min(t,clip.duration));action.paused=true;model.updateMatrixWorld(true);switchMaterials();
 let cam;
 if($('view').value==='close'){
  if(model.parent!==closeScene)closeScene.add(model);model.position.set(0,0,0);model.scale.setScalar(1);
  const root=model.getObjectByName('Root');closeCamera.position.set(-.4,1.2,5.8);closeCamera.lookAt(root.position.x,root.position.y+.18,root.position.z);closeCamera.position.add(root.position);closeCamera.updateMatrixWorld(true);cam=closeCamera;renderer.render(closeScene,cam);
 }else{
  if(model.parent!==landscape.scene)landscape.scene.add(model);model.scale.setScalar(cfg.scale);model.position.copy(contact).sub(new THREE.Vector3(...cfg.modelContact).multiplyScalar(cfg.scale));
  landscape.setCameraPreset($('camera').value);landscape.update(frameContext(t));cam=landscape.camera;combined.update(t,cam,{mobile:$('mobile').checked,reducedMotion:$('reduce').checked,visible:$('combined').checked});renderer.render(landscape.scene,cam);
 }
 drawFX(t,cam);$('clock').value=t.toFixed(3);status.textContent='CANDIDATE | clip '+clip.name+' | '+clip.tracks.length+' tracks | '+W+'×'+H+' | draw calls '+renderer.info.render.calls+' | triangles '+renderer.info.render.triangles+' | t='+t.toFixed(3)+' s.\nNo physical roof/production acceptance implied.';
}
function tick(now){if(!playing||disposed)return;if(last)clock=Math.min(8,clock+Math.min(.1,(now-last)/1000));last=now;$('time').value=clock;draw();if(clock>=8){stop();return;}raf=requestAnimationFrame(tick);}
async function init(){
 renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,alpha:false});renderer.setClearColor(0x442c26,1);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
 const landscapeReady=new Promise((resolve,reject)=>{landscape=new HeroLandscapePass(renderer,960,540,resolve,reject);});
 closeScene=new THREE.Scene();closeScene.background=new THREE.Color(0x392a27);closeCamera=new THREE.PerspectiveCamera(42,16/9,.01,100);initLighting(closeScene);initLighting(landscape.scene);
 const [gltf,table,fxImages,_,creatures]=await Promise.all([new GLTFLoader().loadAsync(glbURL),maps(),Promise.all([cloudURL,moteURL,wakeURL,shadowURL].map(loadImage)),landscapeReady,createCombinedCreatures(landscape.scene)]);combined=creatures;
 model=gltf.scene;images={cloud:fxImages[0],mote:fxImages[1],wake:fxImages[2],shadow:fxImages[3]};
 clip=gltf.animations.find(a=>a.name==='Phoenix_Takeoff_Full_Candidate');if(!clip||clip.tracks.length!==34)throw Error('wrong motion clip');mixer=new THREE.AnimationMixer(model);action=mixer.clipAction(clip);action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();assignMaterials(table);
 ready=true;$('play').disabled=false;resize();ro=new ResizeObserver(resize);ro.observe(stage);draw();
}
$('play').onclick=()=>{if(!ready)return;if(playing){stop();return;}if($('reduce').checked)return;if(clock>=8)clock=0;playing=true;last=0;$('play').textContent='Dừng';raf=requestAnimationFrame(tick);};
$('time').oninput=()=>{stop();clock=Number($('time').value);draw();};
for(const k of ['view','camera','material','effects','cloud','reduce','mobile','combined'])$(k).onchange=()=>{if(k==='reduce'&&$('reduce').checked)stop();draw();};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();fail('WebGL context lost — reload lab');});
window.addEventListener('pagehide',()=>{disposed=true;stop();ro?.disconnect();mixer?.stopAllAction();if(model){mixer?.uncacheRoot(model);const seen=new Set();model.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of [o.material,...originals.filter(a=>a.mesh===o).map(a=>a.material)])if(m&&!seen.has(m)){seen.add(m);for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}}});}for(const m of replacements)m.dispose();for(const t of textures)t.dispose();combined?.dispose();landscape?.dispose();renderer?.dispose();});
init().catch(fail);
