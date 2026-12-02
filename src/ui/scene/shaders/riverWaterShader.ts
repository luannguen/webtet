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
uniform float uSunAzimuth;   // normalized water-strip X aligned dynamically to HERO_WORLD_ANCHORS.sunHorizon
uniform float uLightGain;    // 1.0 when lighting.enabled, 0.0 when lighting disabled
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
  // 1. Strictly bounded organic river shoreline mask (soft feathered banks & near bottom edge -> zero straight horizon cut!)
  float meander = sin(vUv.y * 5.2 - 0.6) * 0.028;
  float ux = vUv.x + meander;
  float edgeL = smoothstep(0.04, 0.24, ux);
  float edgeR = smoothstep(0.95, 0.74, ux);
  float edgeFar = smoothstep(0.01, 0.14, vUv.y);
  float edgeNear = smoothstep(0.98, 0.72, vUv.y);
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

  // 3. Luminous Concept 16 jade-turquoise river palette with rich shoreline depth
  float shoreDepth = smoothstep(0.04, 0.28, ux) * smoothstep(0.96, 0.72, ux);
  vec3 deepJade = vec3(0.09, 0.30, 0.36);
  vec3 sunlitTurquoise = vec3(0.22, 0.54, 0.56);
  vec3 waterBase = mix(deepJade, sunlitTurquoise, shoreDepth * 0.68 + nearFactor * 0.32);

  // Blend clean source water reflection texture while preserving bright turquoise water clarity
  vec3 col = mix(waterBase, srcColor, clamp(texel.a * 0.72, 0.0, 0.72));

  // 4. Warm elongated sunrise specular reflection aligned to unified HERO_WORLD_ANCHORS.sunHorizon azimuth
  float sunAzimuth = clamp(uSunAzimuth + sin(vUv.y * 3.1) * 0.028, 0.22, 0.82);
  float sunDist = abs(ux - sunAzimuth);
  float sunRibbon = exp(-pow(sunDist / (0.15 + 0.11 * nearFactor), 2.0));
  float sunCoreRibbon = exp(-pow(sunDist / (0.065 + 0.045 * nearFactor), 2.0));
  float sparkleBand = smoothstep(0.08, 0.58, abs(rippleGradX) * 1.55 + wave * 0.45 + 0.32);
  float horizonLift = smoothstep(0.96, 0.12, vUv.y);
  float lightMul = mix(0.18, 1.0, clamp(uLightGain, 0.0, 1.0));

  vec3 dawnAmber = vec3(1.0, 0.79, 0.42);
  vec3 dawnGoldPeak = vec3(1.0, 0.96, 0.76);
  col += dawnAmber * sunRibbon * (0.34 + 0.28 * horizonLift) * shoreDepth * lightMul;
  col += dawnGoldPeak * (sunCoreRibbon * 0.22 + sunRibbon * sparkleBand * (0.24 + 0.18 * uQuality * 0.5)) * shoreDepth * lightMul;

  // 5. Warm lantern reflection glow near Đình Làng right bank & sampan boat
  float rightLantern = exp(-pow((ux - 0.76) / 0.12, 2.0)) * exp(-pow((vUv.y - 0.50) / 0.22, 2.0));
  float boatLantern = exp(-pow((ux - 0.36) / 0.10, 2.0)) * exp(-pow((vUv.y - 0.65) / 0.15, 2.0));
  float lanternShimmer = 0.78 + 0.22 * sin(t * 2.4 + vUv.y * 24.0);
  col += vec3(1.0, 0.66, 0.26) * (rightLantern * 0.32 + boatLantern * 0.22) * lanternShimmer * lightMul;

  // 6. Soft upstream distance haze blending seamlessly into golden valley mist
  float farFade = smoothstep(27.0, 45.0, vCamDist);
  col = mix(col, mix(vec3(0.68, 0.66, 0.60), vec3(0.97, 0.83, 0.56), lightMul), farFade * 0.50);

  // Restrained shoreline AO darkening right along bank edges for grounded contact
  col *= mix(0.76, 1.0, smoothstep(0.0, 0.24, shoreDepth));

  float a = mask * uOpacity;
  gl_FragColor = vec4(min(vec3(1.0), col) * a, a);
}
`;
