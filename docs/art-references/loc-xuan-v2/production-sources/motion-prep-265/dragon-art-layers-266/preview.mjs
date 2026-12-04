import manifest from './manifest.json';
import atlasURL from './dragon-layer-atlas.svg?url';
const $=id=>document.getElementById(id),canvas=$('stage'),ctx=canvas.getContext('2d'),image=new Image(),visible=new Map();
for(const layer of manifest.layers){
 const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=true;visible.set(layer.id,checkbox);
 const label=document.createElement('label');label.append(checkbox,layer.label);$('parts').append(label);
 $('selected').add(new Option(layer.label,layer.id));checkbox.onchange=draw;
}
let loaded=false;
function draw(){
 if(!loaded)return;ctx.clearRect(0,0,canvas.width,canvas.height);
 const angle=Number($('angle').value)*Math.PI/180;
 for(const layer of manifest.layers.slice().reverse()){
  if(!visible.get(layer.id).checked)continue;
  const [ax,ay,w,h]=layer.atlasRect,[sx,sy]=layer.sourceRect,[px,py]=layer.pivotSource;
  ctx.save();if(layer.id===$('selected').value){ctx.translate(px,py);ctx.rotate(angle);ctx.translate(-px,-py);}
  ctx.drawImage(image,ax,ay,w,h,sx,sy,w,h);ctx.restore();
 }
 $('status').textContent='Atlas loaded · '+manifest.layerCount+' layers · '+manifest.atlasSize.join(' × ')+' · visual HOLD';
 window.__DRAGON_ART_QA__={ready:true,layers:manifest.layerCount,angle:angle,visible:[...visible.values()].filter(v=>v.checked).length};
}
$('selected').onchange=draw;$('angle').oninput=draw;
$('reset').onclick=()=>{for(const c of visible.values())c.checked=true;$('angle').value=0;draw();};
$('export').onclick=()=>{
 if(!loaded)return;const l=manifest.layers.find(v=>v.id===$('selected').value),[x,y,w,h]=l.atlasRect,c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);
 c.toBlob(blob=>{if(!blob)return;const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download='dragon-'+l.id+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'image/png');
};
image.onload=()=>{if(image.naturalWidth!==manifest.atlasSize[0]||image.naturalHeight!==manifest.atlasSize[1]){$('status').textContent='ERROR atlas size';return;}loaded=true;$('export').disabled=false;draw();};
image.onerror=()=>{$('status').textContent='ERROR loading SVG atlas';};image.src=atlasURL;
