// ART-11: single-clock scene selection and conservative camera choreography.
export const PRESET=Object.freeze({
  "phoenix": "tail266",
  "dragon": "articulated266",
  "terrainMode": "textured",
  "waterMode": "current266",
  "depthMode": "relief266",
  "atmosphereMode": "dawn266",
  "roofMode": "tiled266",
  "fxMode": "reactive266",
  "vfxMode": "cinematic266",
  "camera": "directed266",
  "view": "roof",
  "combined": "1",
  "effects": "1",
  "cloudMode": "prep265"
});
export function applyDirectorPreset(params,preset=PRESET){const out=new URLSearchParams(params);if(out.get('scene')==='cinematic266')for(const [k,v] of Object.entries(preset))if(!out.has(k))out.set(k,v);return out;}

export function directorFrame(time,{reduced=false,mobile=false,enabled=true}={}){
 if(!Number.isFinite(time))throw Error('Invalid scene clock');
 const t=Math.max(0,Math.min(12,time)),smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(10+x*(-15+6*x))};
 const x=(-.68*(1-smooth(t/1.6))+.74*smooth((t-1.0)/2.3))*(1-smooth((t-4.0)/4));
 const y=(-.25*(1-smooth(t/1.8))+.32*smooth((t-1.4)/2.5))*(1-smooth((t-4.0)/4));
 const phase=t<.65?'Anticipation':t<1.45?'Push':t<3.1?'Lift':t<8?'Ascent':'Ambient',active=enabled&&!mobile&&!reduced;
 return {t,phase,pointerX:active?x:0,pointerY:active?y:0,directed:active};
}

export function directorGate({roofRequired,roofLoaded,terrainRequired,terrainLoaded,errors=[]}){const problems=errors.filter(Boolean),pending=[];if(roofRequired&&!roofLoaded)pending.push('roof');if(terrainRequired&&!terrainLoaded)pending.push('terrain');return {ready:problems.length===0&&pending.length===0,pending,problems};}
