import type { QualityLevel, SeasonalSceneConfig, ViewportMetrics } from './types';

export const QUALITY_PRESETS: Record<QualityLevel, Omit<SeasonalSceneConfig, 'enabled' | 'quality'>> = {
  high: {
    masterCycleSeconds: 30,
    dragon: {
      enabled: true,
      flightDuration: 30,
      bodyWaveAmplitude: 1.0,
      segmentCount: 20,
      interactive: true,
    },
    phoenix: {
      enabled: true,
      flightDuration: 30,
      wingFlapDuration: 2.1,
      tailMotionEnabled: true,
    },
    birds: {
      enabled: true,
      maxSwallows: 4,
      maxLacBirds: 6,
    },
    petals: {
      enabled: true,
      maxParticles: 22,
      interactiveWind: true,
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
    },
  },
  balanced: {
    masterCycleSeconds: 30,
    dragon: {
      enabled: true,
      flightDuration: 30,
      bodyWaveAmplitude: 0.78,
      segmentCount: 14,
      interactive: true,
    },
    phoenix: {
      enabled: true,
      flightDuration: 30,
      wingFlapDuration: 2.4,
      tailMotionEnabled: true,
    },
    birds: {
      enabled: true,
      maxSwallows: 2,
      maxLacBirds: 3,
    },
    petals: {
      enabled: true,
      maxParticles: 12,
      interactiveWind: false,
    },
    drum: {
      enabled: true,
      rotationDuration: 140,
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
      intensity: 0.55,
    },
  },
  low: {
    masterCycleSeconds: 30,
    dragon: {
      enabled: true,
      flightDuration: 30,
      bodyWaveAmplitude: 0.45,
      segmentCount: 10,
      interactive: false,
    },
    phoenix: {
      enabled: true,
      flightDuration: 30,
      wingFlapDuration: 2.6,
      tailMotionEnabled: false,
    },
    birds: {
      enabled: true,
      maxSwallows: 1,
      maxLacBirds: 0,
    },
    petals: {
      enabled: true,
      maxParticles: 6,
      interactiveWind: false,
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
    },
  },
  static: {
    masterCycleSeconds: 30,
    dragon: {
      enabled: false,
      flightDuration: 30,
      bodyWaveAmplitude: 0,
      segmentCount: 12,
      interactive: false,
    },
    phoenix: {
      enabled: false,
      flightDuration: 30,
      wingFlapDuration: 2.4,
      tailMotionEnabled: false,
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
    },
  },
};

export function createSceneConfig(quality: QualityLevel, enabled = true): SeasonalSceneConfig {
  const base = QUALITY_PRESETS[enabled ? quality : 'static'];
  return {
    enabled,
    quality: enabled ? quality : 'static',
    ...structuredClone(base),
  };
}

/**
 * Detect initial quality based on hardware concurrency, memory hints,
 * pointer precision, and reduced motion — never viewport width alone.
 */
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
