export const VALLEY_ATMOSPHERE_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * LX-V2-ATMOSPHERE-01 (v2.5.6) — Wide-Valley Depth Fog & Warm Dawn Light Shafts Shader.
 * Provides smooth multi-depth atmospheric scattering between far/mid mountain ridges and sunlit river
 * without stretching small raster mist crops across the viewport and without costly volumetric raymarching.
 * Strictly avoids washing out the left text corridor (x < 0.34) and preserves roof/product contrast.
 */
export const VALLEY_FOG_BAND_FRAG = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
uniform vec3 uColorWarm;
uniform vec3 uColorCool;
varying vec2 vUv;

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  // Smooth vertical mist belt peaking along the valley base and fading softly to 0 at top & bottom
  float yBell = smoothstep(0.0, 0.38, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
  // Protect left headline column (gentle entry from x=0.18 -> 0.42)
  float xMask = smoothstep(0.08, 0.36, vUv.x) * smoothstep(1.0, 0.88, vUv.x);

  // Slow organic multi-octave valley haze drift (period ~28–38s)
  float n1 = vnoise(vec2(vUv.x * 4.5 - uTime * 0.025, vUv.y * 2.4));
  float n2 = vnoise(vec2(vUv.x * 9.0 + uTime * 0.018, vUv.y * 4.2 - uTime * 0.01));
  float wisps = 0.55 + 0.45 * (n1 * 0.65 + n2 * 0.35);

  // Warm golden-peach near the sunrise pass (x ~ 0.58), cool misty jade on outer valley flanks
  float sunWarmth = exp(-pow((vUv.x - 0.58) / 0.26, 2.0));
  vec3 col = mix(uColorCool, uColorWarm, sunWarmth * 0.82);

  float alpha = yBell * xMask * wisps * uOpacity;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(col * alpha, alpha);
}
`;

export const DAWN_SUN_SHAFTS_FRAG = /* glsl */ `
uniform float uTime;
uniform float uIntensity;
uniform vec2 uSunUv;
varying vec2 vUv;

void main() {
  vec2 delta = vUv - uSunUv;
  // Rays fan gently downward & outward across the sunlit mountain gap (never flooding left headline!)
  float dist = length(delta * vec2(1.25, 1.0));
  float angle = atan(delta.y, delta.x);

  // Soft broad crepuscular ray modulation (3D sky-rays discipline: smooth, non-strobing, no whiteout)
  float ray1 = sin(angle * 7.0 + uTime * 0.14) * 0.5 + 0.5;
  float ray2 = sin(angle * 13.0 - uTime * 0.09 + 1.4) * 0.5 + 0.5;
  float shafts = pow(ray1 * 0.65 + ray2 * 0.35, 2.2);

  float radial = exp(-dist * dist * 5.2) * smoothstep(0.03, 0.14, dist);
  float rightCorridor = smoothstep(0.24, 0.46, vUv.x);
  float verticalFade = smoothstep(0.02, 0.22, vUv.y) * smoothstep(0.98, 0.72, vUv.y);

  float energy = shafts * radial * rightCorridor * verticalFade * uIntensity;
  if (energy < 0.002) discard;

  vec3 goldLight = vec3(1.0, 0.87, 0.56);
  gl_FragColor = vec4(goldLight * energy, energy);
}
`;
