// ART-13 — bounded scene loading and rendering budget, lab only.
export function layoutBudget(w,h,quality){
 if(!(w>0&&h>0)||!Number.isFinite(w*h)||!['high','balanced','low'].includes(quality))throw Error('Invalid render dimensions or quality');
 const cap={high:1600000,balanced:850000,low:400000}[quality],scale=Math.min(1,Math.sqrt(cap/(w*h))),minScale=Math.max(1,320/w,320/h);
 return {pixelRatio:scale,sceneW:w*minScale,sceneH:h*minScale,maskScale:quality==='high'?.5:.35,cap};
}

export function createFrameBudget(initial='high'){
 let tier=initial,window=[],slow=0;
 if(!['high','balanced','low'].includes(tier))throw Error('Invalid tier');
 return {get tier(){return tier;},reset(){window=[];slow=0;},record(ms){
  if(!Number.isFinite(ms)||ms<=0||ms>250)return false;
  window.push(ms);if(window.length<45)return false;
  const sorted=window.slice().sort((a,b)=>a-b),p90=sorted[Math.ceil(sorted.length*.9)-1];window=[];
  slow=p90>29?slow+1:0;
  if(slow<2||tier==='low')return false;
  tier=tier==='high'?'balanced':'low';slow=0;return true;
 }};
}

export function textureSlots(scene){
 const slots=new Set();scene.traverse(o=>{const u=o.material?.uniforms;if(u&&Object.prototype.hasOwnProperty.call(u,'uMap'))slots.add(u.uMap)});
 return [...slots];
}

export function textureProgress(slots){return {total:slots.length,loaded:slots.filter(s=>s.value?.isTexture&&s.value.image).length};}

export async function waitForTextures(slots,{isDisposed=()=>false,onProgress=()=>{},timeout=20000}={}){
 if(!slots.length)throw Error('No landscape texture slots found');
 const start=performance.now();
 while(!isDisposed()){
  const p=textureProgress(slots);onProgress(p);
  if(p.loaded===p.total)return p;
  if(performance.now()-start>=timeout)throw Error('Landscape texture timeout '+p.loaded+'/'+p.total);
  await new Promise(resolve=>setTimeout(resolve,50));
 }
 throw Error('Landscape loading cancelled');
}
