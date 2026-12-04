import manifest from './manifest.json';
import underpaint from './underpaint-manifest.json';
import {jointPose,patchStrength} from './joint-motion.mjs';
import atlasURL from './dragon-layer-atlas.svg?url';
import repairURL from './dragon-underpaint-atlas.svg?url';
import originalURL from '@asset/seasonal/spring-2027/dragon/dragon-artwork-v243-hero.webp?url';
const $=id=>document.getElementById(id),canvas=$('stage'),ctx=canvas.getContext('2d'),visible=new Map(),image=new Image(),repairImage=new Image(),original=new Image();
const patchCanvas=document.createElement('canvas');patchCanvas.width=canvas.width;patchCanvas.height=canvas.height;
const patchCtx=patchCanvas.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
for(const layer of manifest.layers){
 const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=true;visible.set(layer.id,checkbox);
 const label=document.createElement('label');label.append(checkbox,layer.label);$('parts').append(label);
 $('selected').add(new Option(layer.label,layer.id));checkbox.onchange=draw;
}
let loaded=false,playing=false,animated=false,phase=0,raf=0,last=0;
function stop(){playing=false;cancelAnimationFrame(raf);last=0;$('play').textContent='Phát chuyển động';}
function draw(){
 if(!loaded)return;
 ctx.clearRect(0,0,canvas.width,canvas.height);
 const pose=jointPose(manifest.layers,underpaint.parents,{selected:$('selected').value,angle:Number($('angle').value),phase,animated});
 for(const layer of manifest.layers.slice().reverse()){
  if(!visible.get(layer.id).checked)continue;
  const [ax,ay,w,h]=layer.atlasRect,[sx,sy]=layer.sourceRect;
  ctx.save();ctx.transform(...pose.matrices[layer.id]);ctx.drawImage(image,ax,ay,w,h,sx,sy,w,h);ctx.restore();
 }
 let drawn=0;
 if($('repair').checked){
  patchCtx.clearRect(0,0,canvas.width,canvas.height);
  for(const patch of underpaint.patches){
   const parent=underpaint.parents[patch.child];
   if(!visible.get(patch.child)?.checked||!visible.get(parent)?.checked)continue;
   const strength=patchStrength(pose.angles[patch.child],patch.maxDeg);if(strength<=.001)continue;
   const [ax,ay,w,h]=patch.atlasRect,[sx,sy]=patch.sourceRect;
   patchCtx.save();patchCtx.transform(...pose.matrices[parent]);patchCtx.globalAlpha=strength;
   patchCtx.drawImage(repairImage,ax,ay,w,h,sx,sy,w,h);patchCtx.restore();drawn++;
  }
  // Prevent underpaint from inventing pixels beyond original silhouette.
  patchCtx.save();patchCtx.globalCompositeOperation='destination-in';patchCtx.drawImage(original,0,0);patchCtx.restore();
  ctx.save();ctx.globalCompositeOperation='destination-over';ctx.drawImage(patchCanvas,0,0);ctx.restore();
 }
 $('phase').value=phase;
 $('status').textContent='14 lớp · '+drawn+' patch đang dùng · '+($('repair').checked?'Underpaint ON':'Underpaint OFF')+' · '+phase.toFixed(3)+' · '+pose.angles[$('selected').value].toFixed(2)+'° · HOLD';
 window.__DRAGON_ART_QA__={ready:true,layers:manifest.layerCount,phase,angles:pose.angles,patchCount:drawn,repair:$('repair').checked,visible:[...visible.values()].filter(v=>v.checked).length};
}
function tick(now){if(!playing)return;if(last)phase=(phase+Math.min(.1,(now-last)/1000)*.46)%1;last=now;draw();raf=requestAnimationFrame(tick);}
$('play').onclick=()=>{if(reduced.matches)return;if(playing){stop();return;}animated=true;playing=true;last=0;$('play').textContent='Dừng';raf=requestAnimationFrame(tick);};
$('phase').oninput=()=>{stop();animated=true;phase=Number($('phase').value);draw();};
$('selected').onchange=draw;$('angle').oninput=()=>{stop();animated=false;draw();};$('repair').onchange=draw;
$('reset').onclick=()=>{stop();animated=false;phase=0;for(const c of visible.values())c.checked=true;$('angle').value=0;draw();};
$('export').onclick=()=>{
 if(!loaded)return;const l=manifest.layers.find(v=>v.id===$('selected').value),[x,y,w,h]=l.atlasRect,c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);
 c.toBlob(blob=>{if(!blob)return;const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download='dragon-'+l.id+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'image/png');
};
const load=(i,url)=>new Promise((ok,fail)=>{i.onload=ok;i.onerror=()=>fail(Error('asset load '+url));i.src=url;});
Promise.all([load(image,atlasURL),load(repairImage,repairURL),load(original,originalURL)]).then(()=>{
 if(image.naturalWidth!==manifest.atlasSize[0]||image.naturalHeight!==manifest.atlasSize[1]||repairImage.naturalWidth!==underpaint.atlasSize[0]||repairImage.naturalHeight!==underpaint.atlasSize[1]||original.naturalWidth!==1200||original.naturalHeight!==645)throw Error('atlas size');
 loaded=true;$('export').disabled=false;$('play').disabled=false;draw();
}).catch(e=>{$('status').textContent='ERROR '+e.message;});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});reduced.addEventListener('change',()=>{if(reduced.matches)stop();});window.addEventListener('pagehide',stop);
