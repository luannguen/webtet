// ART-10D: reversible lab-only shader and lighting adapter.
function patch(s,a,b){if(s.split(a).length!==2)throw Error('Atmosphere shader anchor changed: '+a);return s.replace(a,b)}

export function buildAtmosphereShader(kind,source){
 let s=source.replace(/smoothstep\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*([^(),]+)\)/g,(all,a,b,x)=>+a>+b?`(1.0 - smoothstep(${b}, ${a}, ${x.trim()}))`:all);
 if(kind==='relief'){
  s=patch(s,'smoothstep(1.0, 1.0 - uEdgeFade.z, vUv.x)','(1.0 - smoothstep(1.0 - uEdgeFade.z, 1.0, vUv.x))');
  s=patch(s,'smoothstep(1.0, 1.0 - uEdgeFade.w, vUv.y)','(1.0 - smoothstep(1.0 - uEdgeFade.w, 1.0, vUv.y))');
  s=patch(s,'float fogT = clamp((vCamDist - uFogStart) / max(1.0, uFogEnd - uFogStart), 0.0, 1.0) * uFogStrength;','float distanceT = clamp((vCamDist - uFogStart) / max(1.0, uFogEnd - uFogStart), 0.0, 1.0);\n  float fogT = (1.0 - exp(-2.2 * distanceT * distanceT)) * uFogStrength;');
 }else if(kind==='fog'){
  s=patch(s,'float baseMask = yBell * xMask * uOpacity;','float lowD = (vUv.y - 0.32 - 0.07 * sin(vUv.x * 9.0 - uTime * 0.10)) / 0.22;\n  float highD = (vUv.y - 0.65 - 0.045 * cos(vUv.x * 13.0 + uTime * 0.07)) / 0.19;\n  float lowerWisp = exp(-lowD * lowD);\n  float upperVeil = exp(-highD * highD);\n  float baseMask = yBell * xMask * uOpacity * (0.62 * lowerWisp + 0.38 * upperVeil);');
 }else if(kind==='shafts'){
  s=patch(s,'float rayCoord = delta.x / (abs(delta.y) + 0.18);','float rayCoord = delta.x / (abs(delta.y) + 0.18);');
  s=patch(s,'float energy = shafts * radial * rightCorridor * verticalFade * uIntensity;','float downward = 1.0 - smoothstep(-0.06, 0.12, delta.y);\n  float energy = shafts * radial * rightCorridor * verticalFade * downward * uIntensity;');
  // Existing AdditiveBlending applies source alpha; emit straight RGB to avoid squaring the energy.
  s=patch(s,'vec4(goldLight * energy, energy)','vec4(goldLight, energy)');
 }else throw Error('Unknown atmosphere shader');
 return s;
}

export function fogStrengthFor(z,base){
 if(!Number.isFinite(z)||!Number.isFinite(base))throw Error('Invalid fog profile');
 const t=Math.max(0,Math.min(1,(-z-12)/42));
 return Math.max(0,Math.min(.48,base+.27*t*t));
}

export function dawnFrame(t,reduced,mobile){
 const time=reduced?0:Math.max(0,t);
 const breath=1+.035*Math.sin(time*.48);
 return {time,fogGain:mobile?.78:1,shaftGain:mobile?.70:.82,key:2.75*breath,fill:1.05,hemi:1.65,dragonWarmth:.22};
}

export function createAtmosphereLook(scene,lights,sun){
 const entries=[];
 scene.traverse(o=>{
  const m=o.material,u=m?.uniforms;
  if(!m?.isShaderMaterial||!u)return;
  const kind=u.uFogStrength&&u.uEdgeFade?'relief':u.uColorWarm&&u.uColorCool?'fog':u.uSunUv&&u.uIntensity?'shafts':null;
  if(!kind)return;
  const original=m.fragmentShader,candidate=buildAtmosphereShader(kind,original);
  entries.push({o,m,u,kind,original,candidate,baseFog:u.uFogStrength?.value});
 });
 if(!entries.some(e=>e.kind==='relief')||entries.filter(e=>e.kind==='fog').length!==1||entries.filter(e=>e.kind==='shafts').length!==1)throw Error('Atmosphere source signatures changed');
 const baseline={key:lights.key.intensity,fill:lights.fill.intensity,hemi:lights.hemi.intensity,keyPos:lights.key.position.clone()};
 let mode='baseline';
 return {get mode(){return mode;},get layers(){return entries.length;},apply(next,t,{reduced=false,mobile=false}={}){
  if(next!=='baseline'&&next!=='dawn266')throw Error('Unknown atmosphere mode');
  if(next!==mode){
   for(const e of entries){
    e.m.fragmentShader=next==='dawn266'?e.candidate:e.original;e.m.needsUpdate=true;
    if(e.kind==='relief')e.u.uFogStrength.value=next==='dawn266'?fogStrengthFor(e.o.position.z,e.baseFog):e.baseFog;
   }
   if(next==='baseline'){lights.key.intensity=baseline.key;lights.fill.intensity=baseline.fill;lights.hemi.intensity=baseline.hemi;lights.key.position.copy(baseline.keyPos);}
   else lights.key.position.set(sun.x,sun.y,sun.z);
   mode=next;
  }
  const f=dawnFrame(t,reduced,mobile);
  if(mode==='dawn266'){
   // Landscape.update refreshes these uniforms before every call, so scaling never accumulates.
   for(const e of entries){
    if(e.kind==='fog'&&e.o.visible)e.u.uOpacity.value*=f.fogGain;
    if(e.kind==='shafts'&&e.o.visible)e.u.uIntensity.value*=f.shaftGain;
   }
   lights.key.intensity=f.key;lights.fill.intensity=f.fill;lights.hemi.intensity=f.hemi;
  }
  return mode==='dawn266'?f.dragonWarmth:0;
 }};
}
