import * as THREE from 'three';
import {layoutBudget,createFrameBudget,textureSlots,waitForTextures} from '../scene-performance-266/performance.mjs';
import fallbackURL from '../../../16-zodiac-hero-concept.png?url';
import {createCinematicVfx} from '../cinematic-vfx-266/vfx-runtime.mjs';
import {splitMistAt} from '../cinematic-vfx-266/vfx-math.mjs';
import {RELEASE} from '../phoenix-takeoff-265/takeoff-reference.mjs';
import {applyDirectorPreset,directorFrame,directorGate} from '../scene-director-266/scene-director.mjs';
import {createAtmosphereLook} from '../valley-atmosphere-266/atmosphere-look.mjs';
import {createValleyDepth} from '../valley-depth-266/valley-depth.mjs';
import {createRiverLook} from '../valley-water-266/river-look.mjs';
import {createCombinedCreatures} from './combined-creatures.mjs';
import {phoenixAmbientAt} from './combined-motion.mjs';
import {SELECTED_DRAGON} from './dragon-flight.mjs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {HeroLandscapePass} from '@/ui/scene/HeroLandscapePass.ts';
import {createSceneConfig} from '@animation/engine/sceneConfig.ts';
import {TimelineController} from '@animation/engine/TimelineController.ts';
import {reliefPoint} from '../phoenix-roof-registration-265/roof-registration.mjs';
import {worldAtUV,shorelineMask} from '../river-occlusion-reference.mjs';
import {contactShadow,moteAt,atmosphereAt} from '../effects-resource-265/effect-motion.mjs';
import {downstrokeEvents,activeWingWakes} from './wing-wake.mjs';
import {buildSceneFx,sceneFxAt} from './scene-fx.mjs';
import {HERO_WORLD_ANCHORS} from '@animation/environment/HeroSceneAnchors.ts';
import cfg from '../phoenix-ankle-clearance-265/fit.json';
import baselineURL from '../phoenix-ankle-clearance-265/phoenix-ankle-clearance.glb?url';
import texturedURL from '../phoenix-texture-266/phoenix-textured-266.glb?url';
import prunedURL from '../phoenix-prune-266/phoenix-pruned-266.glb?url';
import junctionURL from '../phoenix-junction-correction-266/phoenix-junction-corrected-266.glb?url';
import flightCurlURL from '../phoenix-flight-curl-266/phoenix-flight-curl-bilateral-266.glb?url';
import lacquerURL from '../phoenix-lacquer-266/phoenix-lacquer-266.glb?url';
import tailURL from '../phoenix-tail-dynamics-266/phoenix-tail-dynamics-266.glb?url';
import featherDepthURL from '../phoenix-feather-depth-266/phoenix-feather-depth-266.glb?url';
import plumageURL from '../phoenix-plumage-266/phoenix-plumage-266.glb?url';
import foldedPerchURL from '../phoenix-folded-perch-266/phoenix-folded-perch-266.glb?url';
import anticipationURL from '../phoenix-anticipation-266/phoenix-anticipation-266.glb?url';
import roofURL from '../forma-tooling-266/candidates/pavilion-roof-candidate.glb?url';
import tiledRoofURL from '../pavilion-lookdev-266/pavilion-roof-tiled-266.glb?url';
import terrainURL from '../valley-terrain-266/valley-bank-terrain.glb?url';
import wingA from '../phoenix-lookdev-265/wing-albedo.png?url';
import wingN from '../phoenix-lookdev-265/wing-normal.png?url';
import wingO from '../phoenix-lookdev-265/wing-orm.png?url';
import tailA from '../phoenix-lookdev-265/tail-albedo.png?url';
import tailN from '../phoenix-lookdev-265/tail-normal.png?url';
import tailO from '../phoenix-lookdev-265/tail-orm.png?url';
import bodyA from '../phoenix-lookdev-265/body-albedo.png?url';
import bodyN from '../phoenix-lookdev-265/body-normal.png?url';
import bodyO from '../phoenix-lookdev-265/body-orm.png?url';
import cloud265URL from '../ornamental-cloud-265/auspicious-cloud-master-1920x360.png?url';
import cloud264URL from '../../motion-art-264/atmosphere/foreground-cloud-band-1920x320.webp?url';
import mistURL from '../effects-resource-265/valley-mist-1024x192.png?url';
import moteURL from '../effects-resource-265/golden-mote-128.png?url';
import wakeURL from '../effects-resource-265/wing-wake-512x128.png?url';
import shadowURL from '../effects-resource-265/contact-shadow-256.png?url';
import referenceURL from '@asset/seasonal/spring-2027/phoenix/phoenix-artwork-v255-hero.webp?url';

// ART-07B: same scene, camera, clock and lighting; only the embedded GLB changes.
const params=applyDirectorPreset(new URLSearchParams(location.search));
const directedScene=params.get('scene')==='cinematic266';
const requestedQuality=['auto','high','balanced','low'].includes(params.get('quality'))?params.get('quality'):(directedScene?'auto':'high');
const governor=createFrameBudget('high');let budget=null,textureLoad=null,maskBuilds=0,maskWorld=null;
const variant=params.get('phoenix')??'baseline';
const dragonVariant=params.get('dragon')??SELECTED_DRAGON;
if(!['baseline','inertial266','relief266','articulated266'].includes(dragonVariant))throw Error('Unknown dragon lab variant');
const variants=new Map([['baseline',baselineURL],['textured266',texturedURL],['pruned266',prunedURL],['junction266',junctionURL],['flightcurl266',flightCurlURL],['lacquer266',lacquerURL],['tail266',tailURL],['featherDepth266',featherDepthURL],['plumage266',plumageURL],['foldedPerch266',foldedPerchURL],['anticipation266',anticipationURL]]);
if(!variants.has(variant))throw Error('Unknown phoenix lab variant: '+variant);
const embedded=variant!=='baseline',glbURL=variants.get(variant);
let assetLoadMs=null;
async function loadPhoenix(){
 const t=performance.now();
 const gltf=await new GLTFLoader().loadAsync(glbURL);
 assetLoadMs=performance.now()-t;
 return gltf;
}
const MAX_TIME=12;
const $=id=>document.getElementById(id),status=$('status'),stage=$('stage'),fx=$('fx'),ctx=fx.getContext('2d');
$('ref').src=referenceURL;
$('fallbackArt').src=fallbackURL;
$('quality').value=requestedQuality;
if(embedded){
 const selector=$('material');
 selector.replaceChildren(new Option('Embedded PBR · '+variant,'embedded'));
 selector.disabled=true;
}
$('reduce').checked=matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer,landscape,mixer,action,model,clip,rootNode,closeScene,closeCamera,clawCamera;
const requestedTime=Number(params.get('t')??0);
let clock=Number.isFinite(requestedTime)?Math.max(0,Math.min(MAX_TIME,requestedTime)):0,last=0,raf=0,playing=false,ready=false,disposed=false,loadError=null,W=1,H=1;
// Compare actual GLBs using the existing scene and timeline; reload intentionally disposes the previous model.
const roofSelector=document.createElement('select');
roofSelector.id='roofMode';
for(const [value,label] of [['off','Artwork gốc'],['solid','Forma · vật liệu PBR'],['tiled266','Forma · ngói đất nung 266'],['wire','Forma · lưới đăng ký']]){
 roofSelector.add(new Option(label,value));
}
const roofLabel=document.createElement('label');
roofLabel.append('Mái đình ',roofSelector);
$('view').closest('label').after(roofLabel);
const roofModes=new Set(['off','solid','wire','tiled266']);
const initialRoofMode=params.get('roofMode');
roofSelector.value=roofModes.has(initialRoofMode)?initialRoofMode:'off';
const variantSelector=$('phoenixVariant');
variantSelector.value=variant;
const dragonSelector=document.createElement('select');
for(const [value,label] of [['baseline','Rồng · baseline'],['inertial266','Rồng · sóng quán tính 266'],['relief266','Rồng · relief 266'],['articulated266','Rồng · candidate chính 266']])dragonSelector.add(new Option(label,value));
dragonSelector.value=dragonVariant;
const dragonLabel=document.createElement('label');dragonLabel.append(dragonSelector);variantSelector.closest('label').after(dragonLabel);
dragonSelector.onchange=()=>{const url=new URL(location.href);url.searchParams.set('dragon',dragonSelector.value);url.searchParams.set('t',clock.toFixed(3));location.assign(url.href);};
$('time').value=clock;
for(const id of ['view','closeAngle','camera','speed','fxMode','cloudMode','vfxMode']){const v=params.get(id);if([...$(id).options].some(o=>o.value===v))$(id).value=v;}
if(directedScene&&!params.has('mobile'))$('mobile').checked=matchMedia('(max-width: 600px)').matches;
for(const id of ['mobile','combined','effects','reduce']){if(params.has(id)&&['0','1'].includes(params.get(id)))$(id).checked=params.get(id)==='1';}
variantSelector.onchange=()=>{
 const url=new URL(location.href);url.searchParams.set('phoenix',variantSelector.value);url.searchParams.set('t',clock.toFixed(3));
 for(const id of ['view','closeAngle','camera','speed','roofMode','fxMode','terrainMode','waterMode','depthMode','atmosphereMode','cloudMode','vfxMode','quality'])url.searchParams.set(id,$(id).value);
 for(const id of ['mobile','combined','effects','reduce'])url.searchParams.set(id,$(id).checked?'1':'0');
 location.assign(url.href);
};
let originals=[],replacements=[],textures=[],images={},ro,combined;
let roofModel=null,roofLoading=null,roofError=null,roofAppliedMode=null,roofAssetMode=null;
let terrainModel=null,terrainLoading=null,terrainError=null,riverLook=null,waterError=null,valleyDepth=null,depthError=null,atmosphereLook=null,atmosphereError=null;
const terrainSelector=document.createElement('select');terrainSelector.id='terrainMode';
for(const [v,label] of [['off','Bờ gốc'],['textured','Terrain 266 · texture']])terrainSelector.add(new Option(label,v));
terrainSelector.value=params.get('terrainMode')==='textured'?'textured':'off';
const terrainLabel=document.createElement('label');terrainLabel.append('Địa hình ',terrainSelector);roofLabel.after(terrainLabel);
terrainSelector.onchange=()=>{terrainError=null;const url=new URL(location.href);url.searchParams.set('terrainMode',terrainSelector.value);history.replaceState(null,'',url.href);draw();};
const waterSelector=document.createElement('select');waterSelector.id='waterMode';
for(const [v,label] of [['baseline','Nước gốc'],['current266','Dòng nước 266 · ánh bình minh']])waterSelector.add(new Option(label,v));
waterSelector.value=params.get('waterMode')==='current266'?'current266':'baseline';
const waterLabel=document.createElement('label');waterLabel.append('Mặt sông ',waterSelector);terrainLabel.after(waterLabel);
waterSelector.onchange=()=>{const url=new URL(location.href);url.searchParams.set('waterMode',waterSelector.value);history.replaceState(null,'',url.href);draw();};
const depthSelector=document.createElement('select');depthSelector.id='depthMode';
for(const [v,label] of [['baseline','Độ sâu gốc'],['relief266','Địa hình nổi 266 · núi/làng']])depthSelector.add(new Option(label,v));
depthSelector.value=params.get('depthMode')==='relief266'?'relief266':'baseline';
const depthLabel=document.createElement('label');depthLabel.append('Chiều sâu ',depthSelector);waterLabel.after(depthLabel);
depthSelector.onchange=()=>{const url=new URL(location.href);url.searchParams.set('depthMode',depthSelector.value);history.replaceState(null,'',url.href);draw();};
const atmosphereSelector=document.createElement('select');atmosphereSelector.id='atmosphereMode';
for(const [v,label] of [['baseline','Ánh sáng gốc'],['dawn266','Bình minh 266 · sương phân tầng']])atmosphereSelector.add(new Option(label,v));
atmosphereSelector.value=params.get('atmosphereMode')==='dawn266'?'dawn266':'baseline';
const atmosphereLabel=document.createElement('label');atmosphereLabel.append('Khí quyển ',atmosphereSelector);depthLabel.after(atmosphereLabel);
atmosphereSelector.onchange=()=>{const url=new URL(location.href);url.searchParams.set('atmosphereMode',atmosphereSelector.value);history.replaceState(null,'',url.href);draw();};
const roofParts=[];
let wingWakeEvents=[],wingWakeStatus='not sampled',visibleWingWakes=0,wingTipSamples=[],cinematicVfx=null,vfxError=null,visibleTrails=0;
let sceneFxEvents=[],sceneFxStats={wisps:0,bank:0,roof:0};
const groundFxCanvas=document.createElement('canvas');

const timeline=new TimelineController(30);
const origin=reliefPoint(cfg,...cfg.perchPixel),contact=new THREE.Vector3(...origin);
const modelContactVec=new THREE.Vector3(...cfg.modelContact).multiplyScalar(cfg.scale);
const cloudCanvas=document.createElement('canvas');
const riverMaskCanvas=document.createElement('canvas');
const tmpV=new THREE.Vector3();
let cachedRiverKey='',cachedRiverPoly=null;

const loadImage=url=>new Promise((ok,fail)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>fail(Error('FX image load failed: '+url));i.src=url;});
function fail(e){if(disposed)return;loadError=String(e?.message??e);stop();$('play').disabled=true;stage.classList.add('fallback');status.textContent='ERROR: '+loadError+'\nCảnh tham chiếu tĩnh (không phải ảnh nghiệm thu render).';window.__LAB_QA__={ready:false,loadError,fallback:true,textureLoad};}
function stop(){playing=false;cancelAnimationFrame(raf);$('play').textContent='Phát';last=0;}

function qualityTier(){return $('mobile').checked?'low':$('quality').value==='auto'?governor.tier:$('quality').value;}
function frameContext(t,shot){
 const reduced=$('reduce').checked,mobile=$('mobile').checked,config=createSceneConfig(qualityTier(),true);
 config.parallax.mouseEnabled=shot.directed;config.parallax.scrollEnabled=false;
 if(shot.directed)config.parallax.intensity=1;
 // Suppress legacy HeroLandscapePass ornamental cloud plates whenever evaluating candidate cloud strip
 // (the legacy ground-launch plate sits over the water surface).
 if($('cloudMode').value!=='off')config.layers.clouds=false;
 return {
  nowMs:t*1000,dtSec:0,wallDtSec:0,elapsedSec:t,timeline:timeline.evaluate(t),
  pointer:{normalizedX:shot.pointerX,normalizedY:shot.pointerY,viewportX:50,viewportY:50,velocityX:0,velocityY:0,isInsideHero:shot.directed,isActive:shot.directed},
  viewport:{width:W,height:H,isMobile:mobile,isTablet:false,hasFinePointer:shot.directed,devicePixelRatio:budget?.pixelRatio??1},
  heroExitProgress:0,config,isReducedMotion:reduced,
 };
}

function initLighting(scene){
 const hemi=new THREE.HemisphereLight(0xffe6b8,0x8c5638,2.2);
 const key=new THREE.DirectionalLight(0xffd3a0,3.0);
 const fill=new THREE.DirectionalLight(0xe5cfa8,1.35);
 key.position.set(-4,7,7);fill.position.set(4,-1.5,6);
 scene.add(hemi,key,fill);
 return {hemi,key,fill};
}

const materialName={M_PhoenixWingFeather:'wing',M_PhoenixTailPlume:'tail',M_PhoenixBodyPlumage:'body'};
async function tex(url,srgb){
 const t=await new THREE.TextureLoader().loadAsync(url);
 t.flipY=false;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;
 t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 t.needsUpdate=true;textures.push(t);return t;
}
async function maps(){
 const table={wing:[wingA,wingN,wingO],tail:[tailA,tailN,tailO],body:[bodyA,bodyN,bodyO]};
 const pairs=await Promise.all(Object.entries(table).map(async ([k,u])=>[k,await Promise.all(u.map((v,i)=>tex(v,i===0)))]));
 return Object.fromEntries(pairs);
}
function switchMaterials(){
 const useNew=$('material').value==='new';
 for(let i=0;i<originals.length;i++){const a=originals[i];a.mesh.material=useNew?replacements[i]:a.material;}
}
function assignMaterials(table){
 model.traverse(o=>{
  if(!o.isMesh)return;
  const a=o.material;if(Array.isArray(a))throw Error('unexpected multi-material mesh');
  const part=materialName[a.name];if(!part)return;
  const [color,normal,orm]=table[part],b=a.clone();
  b.map=color;b.normalMap=normal;b.normalScale.set(0.75,0.75);
  b.roughnessMap=orm;b.metalnessMap=orm;b.roughness=1;b.metalness=1;b.needsUpdate=true;
  originals.push({mesh:o,material:a});replacements.push(b);
 });
 if(originals.length!==3)throw Error('expected three named plumage materials, got '+originals.length);
 switchMaterials();
}

function resize(redraw=true){
 if(disposed||loadError||!renderer||!landscape||!closeCamera||!clawCamera)return;
 stage.classList.toggle('mobile-fit',$('mobile').checked);
 W=Math.max(1,Math.round(stage.clientWidth));H=Math.max(1,Math.round(stage.clientHeight));
 budget=layoutBudget(W,H,qualityTier());
 renderer.setPixelRatio(budget.pixelRatio);renderer.setSize(W,H,false);
 fx.width=W;fx.height=H;
 landscape.setSize(budget.sceneW,budget.sceneH);
 closeCamera.aspect=W/H;closeCamera.updateProjectionMatrix();
 clawCamera.aspect=W/H;clawCamera.updateProjectionMatrix();
 if(ready&&redraw)draw();
}

function imageAt(img,x,y,w,h,alpha,rotation=0){
 if(!img||alpha<=0.002)return;
 ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.rotate(rotation);
 ctx.drawImage(img,-w/2,-h/2,w,h);ctx.restore();
}

function projected(p,camera){
 tmpV.copy(p).project(camera);
 return [(tmpV.x+1)*W/2,(1-tmpV.y)*H/2,tmpV.z];
}

// Build real camera-projected river surface exclusion polygon from river-occlusion-reference.mjs.
// Cache by actual camera matrices. Directed camera invalidates the cache while moving.
function drawProjectedRiverMask(cam){
 const scale=budget?.maskScale??.5,mw=Math.max(1,Math.round(W*scale)),mh=Math.max(1,Math.round(H*scale));
 const key=`${W}x${H}:${mw}x${mh}:${cam.matrixWorld.elements.join(',')}:${cam.projectionMatrix.elements.join(',')}`;
 if(key===cachedRiverKey&&cachedRiverPoly)return cachedRiverPoly;
 if(riverMaskCanvas.width!==mw||riverMaskCanvas.height!==mh){riverMaskCanvas.width=mw;riverMaskCanvas.height=mh;}
 const g=riverMaskCanvas.getContext('2d');
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,mw,mh);g.setTransform(mw/W,0,0,mh/H,0,0);maskBuilds++;
 const leftPts=[],rightPts=[];
 const steps=24;
 if(!maskWorld){maskWorld=[];
 for(let i=0;i<=steps;i++){
  const v=0.02+0.90*(i/steps);
  // Conservative water bank span where shorelineMask(u,v) >= 0.01
  let uL=0.08,uR=0.92;
  for(let u=0.04;u<=0.45;u+=0.02){if(shorelineMask(u,v)>=0.01){uL=Math.max(0.04,u-0.02);break;}}
  for(let u=0.96;u>=0.55;u-=0.02){if(shorelineMask(u,v)>=0.01){uR=Math.min(0.96,u+0.02);break;}}
  const pL=worldAtUV(uL,v),pR=worldAtUV(uR,v);
  maskWorld.push([new THREE.Vector3(...pL),new THREE.Vector3(...pR)]);
 }}
 for(const [pL,pR] of maskWorld){leftPts.push(projected(pL,cam));rightPts.push(projected(pR,cam));}
 g.save();
 g.filter='blur('+Math.max(1,14*scale)+'px)';
 g.fillStyle='rgba(0,0,0,1)';
 g.beginPath();
 leftPts.forEach((p,i)=>i===0?g.moveTo(p[0],p[1]):g.lineTo(p[0],p[1]));
 for(let i=rightPts.length-1;i>=0;i--)g.lineTo(rightPts[i][0],rightPts[i][1]);
 g.closePath();
 g.fill();
 // Also extend bottom-center opening down to viewport bottom so foreground river reflection stays clean.
 const nearL=leftPts[0],nearR=rightPts[0];
 g.beginPath();
 g.moveTo(nearL[0],nearL[1]);g.lineTo(nearR[0],nearR[1]);
 g.lineTo(nearR[0]+W*0.04,H+20);g.lineTo(nearL[0]-W*0.04,H+20);
 g.closePath();g.fill();
 g.restore();
 cachedRiverKey=key;
 cachedRiverPoly={leftPts,rightPts};
 return cachedRiverPoly;
}

// Sample the actual selected GLB once, before playback. Model-local emitter origins
// are projected with the existing scene registration; no second clock.
function prepareWingWakes(){
 const sides=['L','R'],joints=sides.map(side=>model.getObjectByName('WingTip.'+side)??model.getObjectByName('WingTip'+side));
 if(joints.some(j=>!j)){wingWakeStatus='missing WingTip joint';return;}
 const samples=sides.map(()=>[]),v=new THREE.Vector3(),root=new THREE.Vector3();
 try{
  for(let i=0;i<=204;i++){
   const t=1+i/60;
   action.paused=false;mixer.setTime(t);model.updateMatrixWorld(true);
   model.worldToLocal(rootNode.getWorldPosition(root));
   joints.forEach((j,k)=>{model.worldToLocal(j.getWorldPosition(v));samples[k].push({t,root:root.toArray(),tip:v.toArray()});});
  }
  wingTipSamples=samples;
  wingWakeEvents=sides.flatMap((side,i)=>downstrokeEvents(samples[i],side)).sort((a,b)=>a.t-b.t);
  wingWakeStatus=wingWakeEvents.length?'sampled '+wingWakeEvents.length+' events':'no qualifying downstroke';
 }finally{action.paused=false;mixer.setTime(0);action.paused=true;model.updateMatrixWorld(true);}
}
function drawWingWakes(t,cam,mobile,reducedMotion){
 for(const wake of activeWingWakes(wingWakeEvents,t,{mobile,reducedMotion})){
  const p=model.localToWorld(new THREE.Vector3(...wake.p)),end=model.localToWorld(new THREE.Vector3(...wake.end));
  const a=projected(p,cam),b=projected(end,cam);
  if(a[2]<=-1||a[2]>=1||b[2]<=-1||b[2]>=1)continue;
  const dx=b[0]-a[0],dy=b[1]-a[1],size=Math.hypot(dx,dy);
  if(size<0.5)continue;
  const w=Math.min(W*0.12,size*wake.width/0.26);
  imageAt(images.wake,a[0],a[1],w,w/4,wake.opacity,Math.atan2(dy,dx));
  visibleWingWakes++;
 }
}
// Draw the ground FX into their own compositing layer, not into the river or decorative cloud layer.
// Width comes from world projection (not viewport fraction); fixed pool, no extra RAF.
function drawSceneFx(t,cam,{mobile,reduced,dragon}){
 const state=sceneFxAt(sceneFxEvents,t,{mobile,reducedMotion:reduced,dragonVisible:$('combined').checked});
 const split=$('vfxMode').value==='cinematic266'&&$('combined').checked?splitMistAt(dragon,t,{mobile,reduced}):[];
 const wisps=[...state.wisps,...split];
 if(!wisps.length)return;
 if(groundFxCanvas.width!==W||groundFxCanvas.height!==H){groundFxCanvas.width=W;groundFxCanvas.height=H;}
 const g=groundFxCanvas.getContext('2d');
 g.clearRect(0,0,W,H);
 const right=new THREE.Vector3(1,0,0).applyQuaternion(cam.quaternion);
 for(const w of wisps){
  const p=new THREE.Vector3(...w.p),a=projected(p,cam),b=projected(p.clone().addScaledVector(right,w.width),cam);
  const end=projected(p.clone().add(new THREE.Vector3(...w.dir)),cam);
  if(a[2]<=-1||a[2]>=1||b[2]<=-1||b[2]>=1||end[2]<=-1||end[2]>=1)continue;
  const size=Math.abs(b[0]-a[0]);
  if(size<1||a[0]+size<0||a[0]-size>W||a[1]+size<0||a[1]-size>H)continue;
  const angle=Math.atan2(end[1]-a[1],end[0]-a[0]);
  // The art is a soft elongated horizontal wisp; keep the long axis nearly horizontal.
  const tilt=Math.atan(Math.tan(angle))*.45;
  g.save();g.translate(a[0],a[1]);g.rotate(tilt);g.globalAlpha=w.opacity;
  const image=w.kind==='bank'?images.mist:images.wake;
  const height=size*(w.kind==='bank'?.23:.20);
  g.drawImage(image,-size/2,-height/2,size,height);g.restore();
  sceneFxStats.wisps++;sceneFxStats[w.kind]++;
 }
 drawProjectedRiverMask(cam);
 g.save();g.globalCompositeOperation='destination-out';g.globalAlpha=1;g.drawImage(riverMaskCanvas,0,0,W,H);g.restore();
 ctx.drawImage(groundFxCanvas,0,0);
}

function drawFX(t,cam,creatureState){
 ctx.clearRect(0,0,W,H);
 visibleWingWakes=0;
 sceneFxStats={wisps:0,bank:0,roof:0};
 const view=$('view').value;
 if(view==='close')return;
 const reduced=$('reduce').checked,mobile=$('mobile').checked;
 const a=atmosphereAt(t,{reducedMotion:reduced});
 const reactive=$('fxMode').value==='reactive266';

 // 1. Natural valley mist (distinct from ornamental clouds; stays high behind pavilion & above river water).
 if($('effects').checked&&view==='roof'&&atmosphereLook?.mode!=='dawn266'){
  const mistY=H*0.40,mistH=H*0.16,shift=reduced?0:-a.mistOffset*W*0.45;
  ctx.save();
  ctx.globalAlpha=a.mistOpacity*0.58;
  ctx.drawImage(images.mist,shift,mistY,W,mistH);
  ctx.drawImage(images.mist,shift+W,mistY,W,mistH);
  ctx.restore();
 }

 // 2. Dragon emergence left-bank ground mist accent (0..2.6s, anchored strictly on left land bank, off river).
 if(!reactive&&$('effects').checked&&$('combined').checked&&view==='roof'&&creatureState?.dragon){
  const d=creatureState.dragon;
  if(d.emergenceAura>0.01&&!reduced){
   const [dx,dy,dz]=projected(new THREE.Vector3(...d.emergenceOrigin),cam);
   if(dz>-1&&dz<1){
    const puffW=W*0.24,puffH=H*0.11;
    imageAt(images.mist,dx,dy+H*0.02,puffW,puffH,0.42*d.emergenceAura);
    imageAt(images.mist,dx+W*0.03,dy-H*0.01,puffW*0.72,puffH*0.75,0.28*d.emergenceAura);
   }
  }
 }

 if(reactive&&$('effects').checked&&view==='roof')drawSceneFx(t,cam,{mobile,reduced,dragon:creatureState?.dragon});

 // 3. Phoenix takeoff contact shadow, directional wing wake, and restrained dawn motes.
 const [x,y,z]=projected(contact,cam);
 if($('effects').checked&&z>-1&&z<1){
  const age=t-1.45;
  const height=Math.max(0,(rootNode.position.y+0.035)*cfg.scale);
  const s=contactShadow(height);
  const pxScale=view==='claws'?3.2:1.0;
  // Contact shadow diagnostic on roof perch (never opaque smoke hiding claws).
  imageAt(images.shadow,x,y+2*pxScale,26*s.scale*pxScale,7*s.scale*pxScale,s.opacity);
  if(!reduced&&(!reactive||view==='roof')){
   const cap=mobile?8:24;
   for(let i=0;i<cap;i++){
    const m=moteAt(i,age,{mobile});
    if(m.visible)imageAt(images.mote,x+m.x*90*pxScale,y-m.y*90*pxScale,5*pxScale,5*pxScale,m.opacity);
   }
  }
 }

 // Stroke-driven wake, not a roof-fixed screen-space puff.
 if($('effects').checked&&view==='roof')drawWingWakes(t,cam,mobile,reduced);

 // 4. Camera-projected river mask + Ornamental Eastern foreground clouds strictly outside river water.
 if(view==='roof'){
  const riverPoly=drawProjectedRiverMask(cam);
  const mode=$('cloudMode').value;
  if(mode!=='off'){
   const cloudImg=mode==='painterly264'?images.cloud264:images.cloud265;
   const ratio=cloudImg.height/cloudImg.width;
   const cw=W*1.04,ch=cw*ratio;
   const shift=reduced?0:Math.sin(t*0.42)*W*0.008;
   if(cloudCanvas.width!==W||cloudCanvas.height!==H){cloudCanvas.width=W;cloudCanvas.height=H;}
   const g=cloudCanvas.getContext('2d');
   g.clearRect(0,0,W,H);
   g.globalCompositeOperation='source-over';
   g.globalAlpha=Math.min(0.95,a.cloudOpacity+0.26);
   // Place decorative cloud frame cleanly along lower edge without floating orb crop.
   g.drawImage(cloudImg,-W*0.02+shift,H-ch*0.92,cw,ch);
   // Cut out the exact 3D camera-projected river surface so ornamental clouds NEVER appear over water.
   g.globalAlpha=1;
   g.globalCompositeOperation='destination-out';
   g.drawImage(riverMaskCanvas,0,0,W,H);
   g.globalCompositeOperation='source-over';
   ctx.drawImage(cloudCanvas,0,0);
  }
  if($('riverMaskDebug').checked){
   ctx.save();
   ctx.strokeStyle='rgba(70,245,255,0.92)';
   ctx.fillStyle='rgba(30,190,220,0.22)';
   ctx.lineWidth=2;
   ctx.beginPath();
   riverPoly.leftPts.forEach((p,i)=>i===0?ctx.moveTo(p[0],p[1]):ctx.lineTo(p[0],p[1]));
   for(let i=riverPoly.rightPts.length-1;i>=0;i--)ctx.lineTo(riverPoly.rightPts[i][0],riverPoly.rightPts[i][1]);
   ctx.closePath();ctx.fill();ctx.stroke();
   ctx.fillStyle='#e8ffff';ctx.font='12px ui-monospace,monospace';
   ctx.fillText('Projected 3D River Exclusion Mask (river-occlusion-reference.mjs)',14,22);
   ctx.restore();
  }
 }
}

function positionCloseCamera(angle,rootPos){
 const target=new THREE.Vector3(rootPos.x,rootPos.y+0.12,rootPos.z);
 if(angle==='underside'){
  closeCamera.position.set(rootPos.x-0.35,rootPos.y-1.65,rootPos.z+4.1);
  target.set(rootPos.x,rootPos.y+0.25,rootPos.z);
 }else if(angle==='rear'){
  closeCamera.position.set(rootPos.x+3.8,rootPos.y+1.15,rootPos.z-2.9);
  target.set(rootPos.x,rootPos.y+0.15,rootPos.z);
 }else if(angle==='talons'){
  closeCamera.position.set(rootPos.x-0.45,rootPos.y-0.55,rootPos.z+2.25);
  target.set(rootPos.x+0.12,rootPos.y-0.65,rootPos.z);
 }else{
  // Fixed baseline bug: add rootPos BEFORE lookAt so Phoenix stays centered during climb!
  closeCamera.position.set(rootPos.x-0.4,rootPos.y+0.95,rootPos.z+5.1);
 }
 closeCamera.lookAt(target);
 closeCamera.updateMatrixWorld(true);
}

// ART-08C1: render the existing offline Forma GLB against the pinned artwork.
// GLB is Y-up with local origin at the measured perchWorld; no fitted offsets or runtime Forma.
function disposeRoof(scene){
 if(!scene)return;
 const geometries=new Set(),materials=new Set();
 scene.traverse(o=>{
  if(!o.isMesh)return;
  geometries.add(o.geometry);
  for(const m of [].concat(o.material))materials.add(m);
 });
 for(const part of roofParts){
  for(const m of [].concat(part.original,part.wire))materials.add(m);
 }
 scene.removeFromParent();
 for(const g of geometries)g?.dispose();
 const roofTextures=new Set();for(const m of materials){for(const v of Object.values(m??{}))if(v?.isTexture)roofTextures.add(v);m?.dispose();}for(const t of roofTextures)t.dispose();
 roofParts.length=0;
}
function loadRoof(){
 if(disposed||roofLoading)return roofLoading;
 roofError=null;
 const requested=roofSelector.value==='tiled266'?'tiled266':'original';
 roofLoading=new GLTFLoader().loadAsync(requested==='tiled266'?tiledRoofURL:roofURL).then(gltf=>{
  if(disposed){disposeRoof(gltf.scene);return;}
  disposeRoof(roofModel);roofAppliedMode=null;
  roofModel=gltf.scene;roofAssetMode=requested;
  roofModel.position.copy(contact);
  roofModel.visible=false;
  roofModel.traverse(o=>{
   if(!o.isMesh)return;
   const wire=new THREE.MeshBasicMaterial({color:0x70f5dc,wireframe:true,transparent:true,opacity:0.55,depthWrite:false,depthTest:false,toneMapped:false});
   roofParts.push({mesh:o,original:o.material,wire,renderOrder:o.renderOrder});
  });
  landscape.scene.add(roofModel);
 }).catch(e=>{roofError=String(e?.message??e);}).finally(()=>{
  roofLoading=null;
  if(!disposed)draw();
 });
 return roofLoading;
}
function updateRoof(view){
 const mode=roofSelector.value;
 const enabled=mode!=='off'&&view!=='close',requested=mode==='tiled266'?'tiled266':'original';
 if(!roofModel||roofAssetMode!==requested){
  if(roofModel)roofModel.visible=false;
  if(enabled&&!roofError)loadRoof();
  return;
 }
 roofModel.visible=enabled;
 if(mode===roofAppliedMode)return;
 for(const p of roofParts){
  p.mesh.material=mode==='wire'?p.wire:p.original;
  p.mesh.renderOrder=mode==='wire'?20:p.renderOrder;
 }
 roofAppliedMode=mode;
}
roofSelector.onchange=()=>{
 roofError=null;
 const url=new URL(location.href);
 url.searchParams.set('roofMode',roofSelector.value);
 history.replaceState(null,'',url.href);
 draw();
};

function disposeTerrain(model){
 if(!model)return;model.removeFromParent();const geometries=new Set(),materials=new Set(),textures=new Set();
 model.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);for(const m of [].concat(o.material)){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}}});
 geometries.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());textures.forEach(x=>x.dispose());
}
function updateTerrain(view){
 const enabled=terrainSelector.value==='textured'&&view!=='close';
 if(terrainModel){terrainModel.visible=enabled;return;}
 if(!enabled||terrainLoading||terrainError)return terrainLoading;
 terrainLoading=new GLTFLoader().loadAsync(terrainURL).then(gltf=>{
  if(disposed){disposeTerrain(gltf.scene);return;}
  terrainModel=gltf.scene;terrainModel.visible=false;
  terrainModel.traverse(o=>{if(o.isMesh){o.renderOrder=0;o.material.toneMapped=true;o.material.color?.setHex(o.name.includes('shore')?0x9b9082:0x7c8d62);}});
  landscape.scene.add(terrainModel);
 }).catch(e=>{terrainError=String(e?.message??e);}).finally(()=>{terrainLoading=null;if(!disposed)draw();});
 return terrainLoading;
}

function draw(){
 if(!ready||disposed||loadError)return;
 const reduced=$('reduce').checked,mobile=$('mobile').checked;
 const t=reduced?(directedScene?8:0):clock;
 const shot=directorFrame(t,{reduced,mobile,enabled:$('camera').value==='directed266'&&$('view').value==='roof'});
 const ph=phoenixAmbientAt(t);
 action.paused=false;
 mixer.setTime(ph.clipTime);
 action.paused=true;
 if(ph.isAmbient){
  // C1 continuation beyond t=8.0s: apply exact ambient orbit root position over wrapped wingbeat cycle.
  rootNode.position.set(...ph.rootModelPos);
 }
 model.updateMatrixWorld(true);
 switchMaterials();

 let cam,creatureState=null;
 const view=$('view').value;
 const vfxEnabled=view==='roof'&&$('effects').checked&&$('vfxMode').value==='cinematic266';
 stage.classList.toggle('cinematic-grade',vfxEnabled);
 visibleTrails=0;
 updateRoof(view);updateTerrain(view);
 if(view==='close'){
  if(model.parent!==closeScene)closeScene.add(model);
  model.position.set(0,0,0);model.scale.setScalar(1);
  model.updateMatrixWorld(true);
  positionCloseCamera($('closeAngle').value,rootNode.position);
  cam=closeCamera;
  cinematicVfx?.update({enabled:false,t,model,camera:cam,samples:wingTipSamples});
  renderer.render(closeScene,cam);
 }else{
  if(model.parent!==landscape.scene)landscape.scene.add(model);
  model.scale.setScalar(cfg.scale);
  model.position.copy(contact).sub(modelContactVec);
  model.updateMatrixWorld(true);
  landscape.setCameraPreset($('camera').value==='directed266'?'default':$('camera').value);
  landscape.update(frameContext(t,shot));
  if(riverLook)riverLook.apply(waterSelector.value);
  if(valleyDepth)valleyDepth.apply(depthSelector.value);
  const dawnWarmth=atmosphereLook?.apply(atmosphereSelector.value,t,{reduced:$('reduce').checked,mobile:$('mobile').checked})??0;
  if(view==='claws'){
   // Dedicated close-up inspection camera on actual Đình Làng roof perch & rear claws (Toe4.L/Toe4.R).
   const liftY=Math.max(0,(rootNode.position.y+0.035)*cfg.scale);
   clawCamera.position.set(contact.x-0.95,contact.y+0.42+liftY*0.35,contact.z+3.65);
   clawCamera.lookAt(contact.x+0.05,contact.y+0.24+liftY*0.55,contact.z);
   clawCamera.updateMatrixWorld(true);
   cam=clawCamera;
  }else{
   cam=landscape.camera;
  }
  creatureState=combined.update(t,cam,{mobile:$('mobile').checked,reducedMotion:$('reduce').checked,visible:$('combined').checked,dragonVariant,dawnWarmth});
  visibleTrails=cinematicVfx?.update({enabled:vfxEnabled,t,model,camera:cam,samples:wingTipSamples,mobile,reduced,release:RELEASE})??0;
  renderer.render(landscape.scene,cam);
 }

 drawFX(t,cam,creatureState);
 $('clock').value=t.toFixed(3);
 const phaseTag=t<=8?'INTRO (0–8s)':'AMBIENT (8–12s C1)';
 const calls=renderer.info.render.calls,tris=renderer.info.render.triangles;
 const speed=Number($('speed').value);
 const gate=directorGate({roofRequired:view!=='close'&&roofSelector.value!=='off',roofLoaded:!!roofModel&&roofAssetMode===(roofSelector.value==='tiled266'?'tiled266':'original'),terrainRequired:view!=='close'&&terrainSelector.value==='textured',terrainLoaded:!!terrainModel,errors:[view!=='close'&&roofSelector.value!=='off'&&roofError,view!=='close'&&terrainSelector.value==='textured'&&terrainError,waterSelector.value!=='baseline'&&waterError,depthSelector.value!=='baseline'&&depthError,atmosphereSelector.value!=='baseline'&&atmosphereError,$('vfxMode').value==='cinematic266'&&vfxError]});
 $('play').disabled=reduced||(directedScene&&!gate.ready);
 if($('play').disabled&&playing)stop();
 status.textContent=`CANDIDATE ${variant} | ${phaseTag} | ${speed}× | clip ${clip.name} (${clip.tracks.length} tracks) | ${W}×${H} | draw calls ${calls} | triangles ${tris} | t=${t.toFixed(3)}s\nVFX: ${cinematicVfx?.mode??'baseline'} | ${vfxError?'ERROR '+vfxError:visibleTrails+' wing trails'}\nDirector: ${shot.phase} | ${gate.ready?'selected GLB/adapter gate ready':gate.problems.join('; ')||'loading '+gate.pending.join(', ')}\nRoof: ${roofSelector.value} | ${roofError?'ERROR '+roofError:roofModel?'GLB loaded':roofLoading?'loading candidate':'not loaded'}\nAtmosphere: ${atmosphereLook?.mode??'baseline'} | ${atmosphereError?'ERROR '+atmosphereError:(atmosphereLook?.layers??0)+' shader layers'}\nDepth: ${valleyDepth?.mode??'baseline'} | ${depthError?'ERROR '+depthError:(valleyDepth?.layers.length??0)+' relief layers'}\nWater: ${riverLook?.mode??'baseline'} | ${waterError?'ERROR '+waterError:'source candidate; browser QA pending'}\nForma geometry is provisional; wire view is a diagnostic overlay, not physical occlusion. Production HOLD.`;

 window.__LAB_QA__={
  ready,t,phaseTag,speed,view,scene:directedScene?'cinematic266':'manual',director:shot,resourceGate:gate,phoenixVariant:variant,dragonVariant,assetLoadMs,textureCount:renderer.info.memory.textures,closeAngle:$('closeAngle').value,camera:$('camera').value,
  material:$('material').value,cloudMode:$('cloudMode').value,vfxMode:$('vfxMode').value,vfxAppliedMode:cinematicVfx?.mode??'baseline',visibleTrails,vfxError,
  wingWakeStatus,wingWakeEventCount:wingWakeEvents.length,visibleWingWakes,
  fxMode:$('fxMode').value,sceneFxEvents:sceneFxEvents.length,sceneFxStats:{...sceneFxStats},
  atmosphereMode:atmosphereSelector.value,atmosphereAppliedMode:atmosphereLook?.mode??'baseline',atmosphereLayers:atmosphereLook?.layers??0,atmosphereError,
  depthMode:depthSelector.value,depthAppliedMode:valleyDepth?.mode??'baseline',depthLayers:valleyDepth?.layers??[],depthError,
  waterMode:waterSelector.value,waterAppliedMode:riverLook?.mode??'baseline',waterError,
  terrainMode:terrainSelector.value,terrainLoaded:!!terrainModel,terrainVisible:!!terrainModel?.visible,terrainError,
  roofMode:roofSelector.value,roofLoaded:!!roofModel,roofAssetMode,roofVisible:!!roofModel?.visible,roofError,roofParts:roofParts.map(p=>p.mesh.name),
  width:W,height:H,drawCalls:calls,triangles:tris,quality:qualityTier(),pixelRatio:budget?.pixelRatio,maskPixels:riverMaskCanvas.width*riverMaskCanvas.height,maskBuilds,textureLoad,
  phoenixAmbient:ph.isAmbient,phoenixClipTime:+ph.clipTime.toFixed(4),
  phoenixRootModel:rootNode.position.toArray().map(v=>+v.toFixed(4)),
  dragon:creatureState?.dragon?{p:creatureState.dragon.p.map(v=>+v.toFixed(3)),width:+creatureState.dragon.width.toFixed(3),pitch:+creatureState.dragon.headingPitch.toFixed(4),worldRevealY:creatureState.dragon.worldRevealY??null,waterMask:creatureState.dragon.waterMask??null}:null,
  birds:creatureState?.birds||[],
 };
}

function tick(now){
 if(!playing||disposed)return;
 const speed=Number($('speed').value)||1;
 if(last){const ms=now-last;if(!$('mobile').checked&&$('quality').value==='auto'&&governor.record(ms))resize(false);clock=Math.min(MAX_TIME,clock+Math.min(0.1,ms/1000)*speed);}
 last=now;$('time').value=clock;draw();
 if(clock>=MAX_TIME){stop();return;}
 if(playing)raf=requestAnimationFrame(tick);
}

async function init(){
 renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,alpha:false});
 renderer.setClearColor(0x442c26,1);
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.0;

 const legacyReady=new Promise((resolve,reject)=>{landscape=new HeroLandscapePass(renderer,960,540,resolve,reject);});
 const slots=textureSlots(landscape.scene);
 const landscapeReady=directedScene?waitForTextures(slots,{isDisposed:()=>disposed,onProgress:p=>{textureLoad=p;status.textContent='Loading landscape '+p.loaded+'/'+p.total;}}):legacyReady;
 if(directedScene)legacyReady.catch(()=>{});
 try{riverLook=createRiverLook(landscape.getRiverMesh().material);}catch(e){waterError=String(e?.message??e);}
 closeScene=new THREE.Scene();closeScene.background=new THREE.Color(0x392a27);
 closeCamera=new THREE.PerspectiveCamera(40,16/9,0.01,100);
 clawCamera=new THREE.PerspectiveCamera(26,16/9,0.05,120);
 initLighting(closeScene);const sceneLights=initLighting(landscape.scene);

 const [gltf,table,fxImages,_,creatures]=await Promise.all([
  loadPhoenix(),
  embedded?Promise.resolve(null):maps(),
  Promise.all([cloud265URL,cloud264URL,mistURL,moteURL,wakeURL,shadowURL].map(loadImage)),
  landscapeReady,
  createCombinedCreatures(landscape.scene),
 ]);
 try{valleyDepth=createValleyDepth(landscape.scene,HERO_WORLD_ANCHORS.camera.basePos);}catch(e){depthError=String(e?.message??e);}
 try{atmosphereLook=createAtmosphereLook(landscape.scene,sceneLights,HERO_WORLD_ANCHORS.sunHorizon);}catch(e){atmosphereError=String(e?.message??e);}
 combined=creatures;model=gltf.scene;
 rootNode=model.getObjectByName('Root');
 if(!rootNode)throw Error('missing Root node');
 images={cloud265:fxImages[0],cloud264:fxImages[1],mist:fxImages[2],mote:fxImages[3],wake:fxImages[4],shadow:fxImages[5]};

 clip=gltf.animations.find(a=>a.name==='Phoenix_Takeoff_Full_Candidate');
 if(!clip||clip.tracks.length!==34)throw Error('wrong motion clip');
 mixer=new THREE.AnimationMixer(model);action=mixer.clipAction(clip);
 action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();
 if(!embedded)assignMaterials(table);
 prepareWingWakes();
 try{cinematicVfx=createCinematicVfx(landscape.scene);}catch(e){vfxError=String(e?.message??e);}
 sceneFxEvents=buildSceneFx({launch:HERO_WORLD_ANCHORS.groundLaunch,dragonVariant,wingEvents:wingWakeEvents,roof:contact.toArray(),modelOrigin:contact.clone().sub(modelContactVec).toArray(),scale:cfg.scale});

 if(directedScene){
  await Promise.all([roofSelector.value!=='off'&&$('view').value!=='close'?loadRoof():null,updateTerrain($('view').value)]);
 }
 if(disposed)return;
 ready=true;$('play').disabled=false;
 resize(false);ro=new ResizeObserver(()=>resize());ro.observe(stage);draw();
}

$('play').onclick=()=>{
 if(!ready||$('play').disabled)return;
 if(playing){stop();return;}
 if($('reduce').checked)return;
 if(clock>=MAX_TIME)clock=0;
 playing=true;last=0;governor.reset();$('play').textContent='Dừng';raf=requestAnimationFrame(tick);
};
$('time').oninput=()=>{stop();clock=Number($('time').value);draw();};
for(const btn of document.querySelectorAll('.stamps button')){
 btn.onclick=()=>{stop();clock=Number(btn.dataset.t);$('time').value=clock;draw();};
}
for(const k of ['view','closeAngle','camera','material','cloudMode','speed','effects','riverMaskDebug','reduce','mobile','combined','fxMode','vfxMode','quality']){
 $(k).onchange=()=>{if(k==='reduce'&&$('reduce').checked)stop();if(k==='mobile'||k==='quality'){if(ready)resize();}else draw();};
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();fail('WebGL context lost — reload lab');});
window.addEventListener('pagehide',()=>{
 disposed=true;stop();ro?.disconnect();mixer?.stopAllAction();
 if(model){
  mixer?.uncacheRoot(model);
  const seen=new Set();
  model.traverse(o=>{if(o.isMesh){o.geometry?.dispose();for(const m of [o.material,...originals.filter(a=>a.mesh===o).map(a=>a.material)])if(m&&!seen.has(m)){seen.add(m);for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}}});
 }
 for(const m of replacements)m.dispose();
 for(const t of textures)t.dispose();
 disposeRoof(roofModel);roofModel=null;
 disposeTerrain(terrainModel);terrainModel=null;
 cinematicVfx?.dispose();combined?.dispose();landscape?.dispose();renderer?.dispose();
});
init().catch(fail);
