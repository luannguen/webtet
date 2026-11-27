import { useCallback, useEffect, useState } from 'react';
import { seasonalEngine, type QualityLevel, type SeasonalSceneConfig } from '@animation/index';
import { preloadDecorativeAssets } from '@asset/assetRegistry';

export function useSeasonalEngine() {
  const [config, setConfig] = useState<SeasonalSceneConfig>(() => seasonalEngine.getConfig());
  const [userMotionEnabled, setUserMotionEnabled] = useState<boolean>(() =>
    seasonalEngine.accessibility.getUserMotionEnabled(),
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);

  useEffect(() => {
    seasonalEngine.initialize();
    preloadDecorativeAssets();

    const unsubCfg = seasonalEngine.subscribeConfig((next) => {
      setConfig(next);
    });

    const unsubA11y = seasonalEngine.accessibility.subscribe((pref) => {
      setUserMotionEnabled(pref.userMotionEnabled);
      setPrefersReducedMotion(pref.prefersReducedMotion);
    });

    return () => {
      unsubCfg();
      unsubA11y();
    };
  }, []);

  const toggleMotion = useCallback(() => {
    seasonalEngine.accessibility.toggleMotion();
  }, []);

  const setQuality = useCallback((quality: QualityLevel) => {
    seasonalEngine.changeQuality(quality);
  }, []);

  const seekTimeline = useCallback((seconds: number) => {
    seasonalEngine.seek(seconds);
  }, []);

  return {
    engine: seasonalEngine,
    config,
    userMotionEnabled,
    prefersReducedMotion,
    isMotionActive: config.enabled && !prefersReducedMotion && userMotionEnabled,
    toggleMotion,
    setQuality,
    seekTimeline,
  };
}
