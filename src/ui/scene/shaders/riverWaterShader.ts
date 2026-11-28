export const RIVER_WATER_VERT = /* glsl */ `
uniform float uTime;
uniform float uMotion;
varying vec2 vUv;
varying float vCamDist;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vec3 pos = position;
  // Subtle micro-swell along the river surface (zero shoreline detachment via edge mask!)
  float shoreMask = smoothstep(0.04, 0.22, uv.x) * smoothstep(0.96, 0.78, uv.x)
                  * smoothstep(0.04, 0.18, uv.y) * smoothstep(0.96, 0.84, uv.y);
  pos.y += sin(uv.y * 22.0 - uTime * 1.45 + uv.x * 9.0) * 0.022 * shoreMask * uMotion;

  vec4 worldPos = modelMatrix * vec4(pos, 1.0);
  vWorldPos = worldPos.xyz;
  vec4 mv = viewMatrix * worldPos;
  vCamDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

/**
 * LX-V2-WATER-01 (v2.5.2 / 2.5.6) — Bounded Perspective Dawn River Shader.
 * Features:
 *  - Smooth shoreline mask keeping water strictly inside the recessed 3D riverbed (zero spill onto hills/CTA/gift)
 *  - Upstream-to-downstream UV current flow with dual-octave low-amplitude analytical ripples (quality-tiered)
 *  - Elongated golden sunrise specular reflection aligned to sun azimuth + warm pavilion/boat lantern reflections
 *  - Perspective distance attenuation fading cleanly into upstream valley mist
 *  - Deterministic static pose when uMotion == 0 (reduced motion / effects-off) + optional debug mask visualization
 */
export const RIVER_WATER_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform float uTime;
uniform float uMotion;
uniform float uQuality;      // 2.0 = high, 1.0 = balanced, 0.0 = low/static
uniform float uOpacity;
uniform float uDebugMask;    // 1.0 renders explicit bounded shoreline mask for QA proof
varying vec2 vUv;
varying float vCamDist;
varying vec3 vWorldPos;

// Compact deterministic value-noise gradient for soft capillary water ripples (zero texture fetch overhead)
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

void main() {
  // 1. Strictly bounded organic river shoreline mask (narrower upstream, wider downstream)
  float meander = sin(vUv.y * 5.2 - 0.6) * 0.028;
  float ux = vUv.x + meander;
  float edgeL = smoothstep(0.03, 0.17, ux);
  float edgeR = smoothstep(0.97, 0.80, ux);
  float edgeFar = smoothstep(0.01, 0.14, vUv.y);
  float edgeNear = smoothstep(0.99, 0.85, vUv.y);
  float mask = edgeL * edgeR * edgeFar * edgeNear;
  if (mask < 0.01) discard;

  if (uDebugMask > 0.5) {
    // Explicit QA mask visualization showing exact shoreline bounds & upstream/downstream flow stripes
    float flowLine = smoothstep(0.84, 0.96, sin((vUv.y * 18.0 - uTime * 2.2) * 3.14159));
    vec3 dbg = mix(vec3(0.06, 0.72, 0.84), vec3(1.0, 0.85, 0.25), flowLine * 0.65);
    gl_FragColor = vec4(dbg * mask, mask * 0.82);
    return;
  }

  float t = uTime * uMotion;

  // 2. Quality-tiered low-ALU water ripple slope (analytic capillary waves + optional 1-octave noise at High;
  // cuts ~75% fragment hash cost vs 6-sample noise while keeping smoother sunrise glints!)
  float wave1 = sin(vUv.y * 32.0 - t * 1.35 + vUv.x * 11.0);
  float wave2 = cos(vUv.y * 54.0 - t * 2.05 - vUv.x * 19.0) * 0.55;
  float rippleGradX = (wave1 * 0.36 + wave2 * 0.24);
  float wave = (wave1 * 0.28 + wave2 * 0.18);
  if (uQuality > 1.5) {
    vec2 flowUv = vec2(vUv.x * 14.0, vUv.y * 30.0 - t * 0.62);
    float n = vnoise(flowUv) - 0.5;
    wave = wave * 0.65 + n * 0.72;
    rippleGradX = rippleGradX * 0.65 + (n * 1.15);
  } else if (uQuality < 0.5) {
    wave *= 0.45;
    rippleGradX *= 0.45;
  }

  // Perspective-scaled UV distortion (stronger near camera, calm & low-contrast upstream)
  float nearFactor = smoothstep(0.08, 0.88, vUv.y);
  vec2 sampleUv = vec2(
    clamp(vUv.x + rippleGradX * 0.011 * (0.45 + 0.55 * nearFactor), 0.02, 0.98),
    clamp(1.0 - vUv.y + wave * 0.008 * nearFactor, 0.02, 0.98)
  );
  vec4 texel = texture2D(uMap, sampleUv);
  vec3 srcColor = texel.rgb / max(texel.a, 0.08);

  // 3. Physically plausible jade-teal depth + shoreline darkening under banks
  float shoreDepth = smoothstep(0.04, 0.28, ux) * smoothstep(0.96, 0.72, ux);
  vec3 deepJade = vec3(0.09, 0.26, 0.30);
  vec3 sunlitTeal = vec3(0.21, 0.42, 0.43);
  vec3 waterBase = mix(deepJade, sunlitTeal, shoreDepth * 0.72 + nearFactor * 0.28);

  // Blend clean source water reflection texture
  vec3 col = mix(waterBase, srcColor, clamp(texel.a * 0.82, 0.0, 0.82));

  // 4. Warm elongated sunrise specular reflection aligned to sun azimuth (ux ~ 0.54)
  float sunAzimuth = 0.53 + sin(vUv.y * 3.1) * 0.03;
  float sunDist = abs(ux - sunAzimuth);
  float sunRibbon = exp(-pow(sunDist / (0.14 + 0.09 * nearFactor), 2.0));
  float sparkleBand = smoothstep(0.12, 0.62, abs(rippleGradX) * 1.45 + wave * 0.45 + 0.32);
  float horizonLift = smoothstep(0.95, 0.15, vUv.y);

  vec3 dawnAmber = vec3(1.0, 0.78, 0.40);
  vec3 dawnGoldPeak = vec3(1.0, 0.94, 0.72);
  col += dawnAmber * sunRibbon * (0.26 + 0.22 * horizonLift) * shoreDepth;
  col += dawnGoldPeak * sunRibbon * sparkleBand * (0.18 + 0.16 * uQuality * 0.5) * shoreDepth;

  // 5. Subtle warm lantern reflection glow near Đình Làng right bank & sampan boat
  float rightLantern = exp(-pow((ux - 0.76) / 0.11, 2.0)) * exp(-pow((vUv.y - 0.52) / 0.22, 2.0));
  float boatLantern = exp(-pow((ux - 0.36) / 0.09, 2.0)) * exp(-pow((vUv.y - 0.66) / 0.14, 2.0));
  float lanternShimmer = 0.75 + 0.25 * sin(t * 2.4 + vUv.y * 24.0);
  col += vec3(1.0, 0.62, 0.24) * (rightLantern * 0.22 + boatLantern * 0.16) * lanternShimmer;

  // 6. Soft upstream distance haze blending seamlessly into valley mist
  float farFade = smoothstep(28.0, 46.0, vCamDist);
  col = mix(col, vec3(0.94, 0.79, 0.56), farFade * 0.46);

  // Restrained shoreline AO darkening right along the bank edges for grounded contact
  col *= mix(0.76, 1.0, smoothstep(0.0, 0.24, shoreDepth));

  float a = mask * uOpacity;
  gl_FragColor = vec4(col * a, a);
}
`;
