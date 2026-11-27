import type { QualityLevel, SeasonalSceneConfig, ViewportMetrics } from './types';

const DEFAULT_LAYERS = {
  landscape: true,
  clouds: true,
  drum: true,
  dragon: true,
  phoenix: true,
  swallows: true,
  lanterns: true,
  blossoms: true,
  vfx: true,
};

export const QUALITY_PRESETS: Record<QualityLevel, Omit<SeasonalSceneConfig, 'schemaVersion' | 'enabled' | 'quality'>> = {
  high: {
    masterCycleSeconds: 30,
    dragon: {
      enabled: true,
      flightDuration: 30,
      bodyWaveAmplitude: 1.0,
      segmentCount: 20,
      interactive: true,
      scale: 1.0,
    },
    phoenix: {
      enabled: true,
      flightDuration: 30,
      wingFlapDuration: 2.1,
      tailMotionEnabled: true,
      scale: 1.0,
    },
    birds: {
      enabled: true,
      maxSwallows: 4,
      maxLacBirds: 6,
    },
    petals: {
      enabled: true,
      maxParticles: 24,
      interactiveWind: true,
      sparkleEnabled: true,
    },
    drum: {
      enabled: true,
      rotationDuration: 120,
      lightSweepEnabled: true,
    },
    unboxing: {
      enabled: true,
      hoverEnabled: true,
      clickEnabled: true,
      scrollEnabled: true,
      hoverDwellMs: 280,
    },
    parallax: {
      mouseEnabled: true,
      scrollEnabled: true,
      intensity: 1.0,
      dampingK: 7.2,
    },
    lighting: {
      enabled: true,
      lanternSpillIntensity: 1.0,
      lanternSpillRadiusPx: 300,
      skyRaysIntensity: 1.0,
      bloomIntensity: 0.75,
      fogOpacity: 0.65,
      windMultiplier: 1.0,
    },
    layers: { ...DEFAULT_LAYERS },
  },
  balanced: {
    masterCycleSeconds: 30,
    dragon: {
      enabled: true,
      flightDuration: 30,
      bodyWaveAmplitude: 0.85,
      segmentCount: 16,
      interactive: true,
      scale: 1.0,
    },
    phoenix: {
      enabled: true,
      flightDuration: 30,
      wingFlapDuration: 2.3,
      tailMotionEnabled: true,
      scale: 1.0,
    },
    birds: {
      enabled: true,
      maxSwallows: 3,
      maxLacBirds: 4,
    },
    petals: {
      enabled: true,
      maxParticles: 14,
      interactiveWind: true,
      sparkleEnabled: true,
    },
    drum: {
      enabled: true,
      rotationDuration: 135,
      lightSweepEnabled: true,
    },
    unboxing: {
      enabled: true,
      hoverEnabled: true,
      clickEnabled: true,
      scrollEnabled: true,
      hoverDwellMs: 300,
    },
    parallax: {
      mouseEnabled: true,
      scrollEnabled: true,
      intensity: 0.78,
      dampingK: 6.8,
    },
    lighting: {
      enabled: true,
      lanternSpillIntensity: 0.85,
      lanternSpillRadiusPx: 260,
      skyRaysIntensity: 0.72,
      bloomIntensity: 0.55,
      fogOpacity: 0.52,
      windMultiplier: 0.9,
    },
    layers: { ...DEFAULT_LAYERS },
  },
  low: {
    masterCycleSeconds: 30,
    dragon: {
      enabled: true,
      flightDuration: 30,
      bodyWaveAmplitude: 0.45,
      segmentCount: 12,
      interactive: false,
      scale: 1.0,
    },
    phoenix: {
      enabled: true,
      flightDuration: 30,
      wingFlapDuration: 2.6,
      tailMotionEnabled: false,
      scale: 1.0,
    },
    birds: {
      enabled: true,
      maxSwallows: 2,
      maxLacBirds: 0,
    },
    petals: {
      enabled: true,
      maxParticles: 8,
      interactiveWind: false,
      sparkleEnabled: false,
    },
    drum: {
      enabled: true,
      rotationDuration: 150,
      lightSweepEnabled: false,
    },
    unboxing: {
      enabled: true,
      hoverEnabled: false,
      clickEnabled: true,
      scrollEnabled: false,
      hoverDwellMs: 320,
    },
    parallax: {
      mouseEnabled: false,
      scrollEnabled: false,
      intensity: 0,
      dampingK: 6.0,
    },
    lighting: {
      enabled: true,
      lanternSpillIntensity: 0.65,
      lanternSpillRadiusPx: 210,
      skyRaysIntensity: 0.35,
      bloomIntensity: 0.25,
      fogOpacity: 0.35,
      windMultiplier: 0.6,
    },
    layers: { ...DEFAULT_LAYERS },
  },
  static: {
    masterCycleSeconds: 30,
    dragon: {
      enabled: false,
      flightDuration: 30,
      bodyWaveAmplitude: 0,
      segmentCount: 12,
      interactive: false,
      scale: 1.0,
    },
    phoenix: {
      enabled: false,
      flightDuration: 30,
      wingFlapDuration: 2.4,
      tailMotionEnabled: false,
      scale: 1.0,
    },
    birds: {
      enabled: false,
      maxSwallows: 0,
      maxLacBirds: 0,
    },
    petals: {
      enabled: false,
      maxParticles: 0,
      interactiveWind: false,
      sparkleEnabled: false,
    },
    drum: {
      enabled: false,
      rotationDuration: 150,
      lightSweepEnabled: false,
    },
    unboxing: {
      enabled: true,
      hoverEnabled: false,
      clickEnabled: true,
      scrollEnabled: false,
      hoverDwellMs: 320,
    },
    parallax: {
      mouseEnabled: false,
      scrollEnabled: false,
      intensity: 0,
      dampingK: 6.0,
    },
    lighting: {
      enabled: true,
      lanternSpillIntensity: 0.72,
      lanternSpillRadiusPx: 240,
      skyRaysIntensity: 0.45,
      bloomIntensity: 0.25,
      fogOpacity: 0.4,
      windMultiplier: 0,
    },
    layers: { ...DEFAULT_LAYERS },
  },
};

export function createSceneConfig(quality: QualityLevel, enabled = true): SeasonalSceneConfig {
  const base = QUALITY_PRESETS[enabled ? quality : 'static'];
  return {
    schemaVersion: '2.3.0',
    enabled,
    quality: enabled ? quality : 'static',
    ...structuredClone(base),
  };
}

/**
 * Runtime schema validator for Visual Scene Editor JSON import (LX-V2-07).
 */
export function validateSceneConfigImport(raw: unknown): SeasonalSceneConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const q = obj.quality;
  if (q !== 'high' && q !== 'balanced' && q !== 'low' && q !== 'static') return null;
  const base = createSceneConfig(q, Boolean(obj.enabled ?? true));
  const mergeObj = <T extends object>(target: T, patch: unknown): T => {
    if (!patch || typeof patch !== 'object') return target;
    const p = patch as Record<string, unknown>;
    const out = { ...target };
    for (const k of Object.keys(target) as (keyof T)[]) {
      const pv = p[String(k)];
      if (typeof pv === typeof target[k]) {
        out[k] = pv as T[keyof T];
      }
    }
    return out;
  };
  return {
    ...base,
    masterCycleSeconds:
      typeof obj.masterCycleSeconds === 'number' && obj.masterCycleSeconds >= 10 && obj.masterCycleSeconds <= 90
        ? obj.masterCycleSeconds
        : base.masterCycleSeconds,
    dragon: mergeObj(base.dragon, obj.dragon),
    phoenix: mergeObj(base.phoenix, obj.phoenix),
    birds: mergeObj(base.birds, obj.birds),
    petals: mergeObj(base.petals, obj.petals),
    drum: mergeObj(base.drum, obj.drum),
    unboxing: mergeObj(base.unboxing, obj.unboxing),
    parallax: mergeObj(base.parallax, obj.parallax),
    lighting: mergeObj(base.lighting, obj.lighting),
    layers: mergeObj(base.layers, obj.layers),
  };
}

export function detectOptimalQuality(viewport: ViewportMetrics, reducedMotion: boolean): QualityLevel {
  if (reducedMotion) return 'static';
  const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }) : undefined;
  const cores = nav?.hardwareConcurrency ?? 4;
  const memory = nav?.deviceMemory ?? 4;

  if (cores <= 2 || memory <= 2) return 'low';
  if (viewport.isMobile) return 'low';
  if (viewport.isTablet || cores <= 4) return 'balanced';
  return 'high';
}
