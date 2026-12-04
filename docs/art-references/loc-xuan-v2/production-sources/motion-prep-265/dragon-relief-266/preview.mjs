import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import glbURL from './dragon-relief-266.glb?url';
const $=id=>document.getElementById(id),stage=$('stage'),status=$('status');
let renderer,mixer,model,clip,playing=false,disposed=false,clock=0,last=0,raf=0,ro;
const camera=new THREE.OrthographicCamera(-.6,.6,.35,-.35,.01,10),scene=new THREE.Scene();
camera.position.set(0,0,2);camera.lookAt(0,0,0);scene.background=new THREE.Color(0x392b21);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
function stop(){playing=false;cancelAnimationFrame(raf);last=0;$('play').textContent='Phát';}
function draw(){
 if(!model||disposed)return;
 mixer.setTime(Math.min(clock,Math.max(0,clip.duration-1e-6)));
 model.rotation.y=Number($('yaw').value)*Math.PI/180;
 model.traverse(o=>{if(o.isMesh)o.material.wireframe=$('wire').checked;});
 renderer.render(scene,camera);
 $('time').value=clock;
 const mesh=model.getObjectByName('Dragon_Relief_266')??model.children[0];
 status.textContent='GLB loaded · '+clip.name+' · '+clock.toFixed(3)+'s · '+renderer.info.render.triangles+' triangles · HOLD';
 window.__DRAGON_QA__={ready:true,t:clock,clip:clip.name,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,morphs:mesh?.morphTargetInfluences?.length??0};
}
function resize(){const r=stage.getBoundingClientRect(),a=r.width/Math.max(1,r.height);camera.left=-.36*a;camera.right=.36*a;camera.top=.36;camera.bottom=-.36;camera.updateProjectionMatrix();renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);draw();}
function tick(now){if(!playing||disposed)return;if(last)clock=(clock+Math.min(.1,(now-last)/1000))%clip.duration;last=now;draw();raf=requestAnimationFrame(tick);}
async function init(){
 renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.outputColorSpace=THREE.SRGBColorSpace;stage.append(renderer.domElement);
 const gltf=await new GLTFLoader().loadAsync(glbURL);if(disposed)return;
 model=gltf.scene;clip=gltf.animations.find(a=>a.name==='Dragon_Inertial_Loop');if(!clip)throw Error('Missing clip');
 scene.add(model);mixer=new THREE.AnimationMixer(model);mixer.clipAction(clip).play();
 $('time').max=clip.duration;$('play').disabled=false;resize();ro=new ResizeObserver(resize);ro.observe(stage);
}
$('play').onclick=()=>{if(!model||reduce.matches)return;if(playing){stop();return;}playing=true;last=0;$('play').textContent='Dừng';raf=requestAnimationFrame(tick);};
$('time').oninput=()=>{stop();clock=Number($('time').value);draw();};$('yaw').oninput=draw;$('wire').onchange=draw;
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});reduce.addEventListener('change',()=>{if(reduce.matches)stop();});
window.addEventListener('pagehide',()=>{disposed=true;stop();ro?.disconnect();mixer?.stopAllAction();model?.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});renderer?.dispose();});
init().catch(e=>{stop();status.textContent='ERROR: '+e.message;});
