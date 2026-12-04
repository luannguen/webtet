// ART-10B: lab-only adapter. Preserve canonical shader, uniforms, mesh, and texture.
export function buildRiverLook(vertex,fragment){
 const patch=(s,a,b)=>{if(s.split(a).length!==2)throw Error('River shader changed: '+a);return s.replace(a,b)};
 let v=vertex,f=fragment;
 for(const [a,b] of [
 ['smoothstep(0.96, 0.78, uv.x)','(1.0 - smoothstep(0.78, 0.96, uv.x))'],
 ['smoothstep(0.96, 0.84, uv.y)','(1.0 - smoothstep(0.84, 0.96, uv.y))'],
 ['uv.y * 22.0 - uTime * 1.45','uv.y * 22.0 + uTime * uMotion * 1.45']
 ])v=patch(v,a,b);
 for(const [a,b] of [
 ['smoothstep(0.95, 0.74, ux)','(1.0 - smoothstep(0.74, 0.95, ux))'],
 ['smoothstep(0.98, 0.72, vUv.y)','(1.0 - smoothstep(0.72, 0.98, vUv.y))'],
 ['smoothstep(0.96, 0.72, ux)','(1.0 - smoothstep(0.72, 0.96, ux))'],
 ['smoothstep(0.96, 0.12, vUv.y)','smoothstep(0.12, 0.96, vUv.y)'],
 ['vUv.y * 18.0 - uTime * 2.2','vUv.y * 18.0 + uTime * uMotion * 2.2'],
 ['sin(vUv.y * 32.0 - t * 1.35 + vUv.x * 11.0)','sin(vWorldPos.z * 1.6 - t * 1.35 + vWorldPos.x * 0.61)'],
 ['cos(vUv.y * 54.0 - t * 2.05 - vUv.x * 19.0)','cos(vWorldPos.z * 2.9 - t * 2.05 - vWorldPos.x * 1.17)'],
 ['vec2(vUv.x * 14.0, vUv.y * 30.0 - t * 0.62)','vec2(vWorldPos.x * 0.85, vWorldPos.z * 1.5 - t * 0.62)'],
 ['smoothstep(0.08, 0.88, vUv.y)','smoothstep(0.08, 0.88, 1.0 - vUv.y)'],
 ['  // 6. Soft upstream distance haze','  // Fine warm shore glints, bounded by the existing mask and attenuation.\n  float bankBand = smoothstep(0.15, 0.36, shoreDepth) * (1.0 - smoothstep(0.48, 0.76, shoreDepth));\n  float bankGrain = sin(vWorldPos.z * 4.2 - t * 1.1 + sin(vWorldPos.x * 1.6) * 0.6);\n  float bankGlint = smoothstep(0.48, 0.92, bankGrain) * bankBand * mask;\n  col += vec3(0.14, 0.10, 0.05) * bankGlint * (0.30 + 0.45 * nearFactor) * lightMul;\n  col = col / (vec3(1.0) + max(vec3(0.0), col - vec3(0.76)) * 0.95);\n\n  // 6. Soft upstream distance haze']
 ])f=patch(f,a,b);
 return {vertexShader:v,fragmentShader:f};
}

export function createRiverLook(material){
 if(!material?.isShaderMaterial)throw Error('Expected canonical river ShaderMaterial');
 const baseline={vertexShader:material.vertexShader,fragmentShader:material.fragmentShader};
 const candidate=buildRiverLook(baseline.vertexShader,baseline.fragmentShader);
 let mode='baseline';
 return {get mode(){return mode;},apply(next){
  if(next!=='baseline'&&next!=='current266')throw Error('Unknown river look');
  if(next===mode)return;
  Object.assign(material,next==='current266'?candidate:baseline);
  material.needsUpdate=true;mode=next;
 }};
}
