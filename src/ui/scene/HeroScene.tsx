import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import { ATMOSPHERE_ASSETS, ZODIAC_ASSETS } from '@asset/landscapeAssets';
import { HeritageIcon } from '@asset/icons/icons';
import {
  computeDragonConceptSlot,
  computeGoatConceptSlot,
  computePhoenixConceptSlot,
  evaluateBotanicalAndLanternPose,
  ParallaxController,
  resolveHeroSceneAnchors,
  seasonalEngine,
  type EntranceSnapshot,
  type MasterPhase,
  type QualityLevel,
  type ResolvedHeroAnchors,
} from '@animation/index';
import type { GiftEditionDTO, RegionalSpecialtyDTO } from '@/services/types';
import type { UnboxingSnapshot, UnboxingVisualListener } from '@animation/index';
import { BronzeDrumArtifact } from './BronzeDrumArtifact';
import { BirdsAndPetalsLayer, type EntranceVfxFrameState } from './BirdsAndPetalsLayer';
import { HeroInspectionTray, InteractiveGiftShowcase } from './InteractiveGiftShowcase';
import { SwayingBlossomBranch } from './SwayingBlossomBranch';
import { PalaceLanternRig } from './PalaceLanternRig';
import { DragonMobileCanvas } from './DragonMobileCanvas';
import { PhoenixMobileCanvas } from './PhoenixMobileCanvas';
import { HeroLandscapeStatic } from './HeroLandscapeStatic';
import { useCinematicMode } from '@/hooks/useCinematicMode';

// Code-split single shared Three.js WebGL stage (Pass 0 Landscape + Pass 1 Dragon + Pass 2 Phoenix)
const HeroCreatureStage = lazy(() =>
  import('./HeroCreatureStage').then((m) => ({ default: m.HeroCreatureStage })),
);

// Strictly opt-in ART-14R Cinematic 266 Hero Candidate (`/?cinematic=266`); zero bytes loaded on default `/`!
const HeroCinematicStage = lazy(() =>
  import('./HeroCinematicStage').then((m) => ({ default: m.HeroCinematicStage })),
);

interface HeroSceneProps {
  edition: GiftEditionDTO;
  specialties: RegionalSpecialtyDTO[];
  unboxing: UnboxingSnapshot;
  isOpen: boolean;
  isMotionActive: boolean;
  quality: QualityLevel;
  subscribeVisualProgress?: (fn: UnboxingVisualListener) => () => void;
  onChangeQuality: (q: QualityLevel) => void;
  onPointerEnterBox: () => void;
  onPointerLeaveBox: () => void;
  onToggleOpenBox: () => void;
  onCloseBox: () => void;
  onInspectItem: (id: string | null) => void;
  onFocusChangeBox: (focused: boolean) => void;
  onOrderPersonal: () => void;
  onOrderCorporate: () => void;
}

const PHASE_LABELS_VI: Record<MasterPhase, string> = {
  awakening: 'Khai Xuân · Mây Mở',
  'dragon-rising': 'Long Đằng · Rồng Bay Lên',
  'phoenix-dance': 'Phượng Vũ · Tung Cánh Múa',
  harmony: 'Âm Dương Giao Hòa',
  reunion: 'Long Phụng Sum Vầy',
  blessing: 'Trống Đồng Khai Lộc',
  return: 'An Khang Quy Tụ',
};

/**
 * LX-V2-LANDSCAPE-01 (v2.5.6 Active Post-Letter Handoff) — Concept 16 Cinematic Vietnamese Valley Hero:
 *   z-[1]: Same-scene derived static landscape poster (immediate FCP & reduced-motion/mobile/WebGL-loss fallback)
 *   z-[2]: Single shared WebGL stage (Pass 0 Perspective 3D Landscape + Pass 1 Dragon + Pass 2 Phoenix; 0 extra context)
 *   z-[3]: Feathered left crimson-lacquer readability vignette (~36–42% width) + sunrise rays + lantern light spill
 *   z-[6]: Static Dragon/Phoenix fallback posters ONLY when GPU stage is inactive/static
 *   z-[9]: Swallows, Lạc Birds, Pooled Petals & Restrained Sparkles
 *   z-[12]: Outer corner framing Peach/Apricot Blossoms & Articulated Palace Lanterns
 *   z-[20]: Rock-solid Concept 16 Gold Calligraphic H1, CTAs (OrderLetterDialog intact), 4-pillar bar & Gift on Bronze Plinth
 *           with ZERO vertical text/CTA/plinth shift when opening/closing the gift box (<= 2 CSS px)!
 */
export const HeroScene: React.FC<HeroSceneProps> = ({
  edition,
  specialties,
  unboxing,
  isOpen,
  isMotionActive,
  quality,
  subscribeVisualProgress,
  onChangeQuality,
  onPointerEnterBox,
  onPointerLeaveBox,
  onToggleOpenBox,
  onCloseBox,
  onInspectItem,
  onFocusChangeBox,
  onOrderPersonal,
  onOrderCorporate,
}) => {
  const heroRef = useRef<HTMLElement>(null);
  const heroRectRef = useRef<DOMRect | null>(null);
  const parallaxRef = useRef<ParallaxController | null>(null);
  const entranceVfxRef = useRef<EntranceVfxFrameState | null>(null);
  if (!parallaxRef.current) parallaxRef.current = new ParallaxController();
  const cinematicMode = useCinematicMode();

  // Layer refs (no double parallax on WebGL stage — WebGL camera owns perspective depth!)
  const skyRaysRef = useRef<HTMLDivElement>(null);
  const leftSpillRef = useRef<HTMLDivElement>(null);
  const rightSpillRef = useRef<HTMLDivElement>(null);
  const reunionArcRef = useRef<HTMLDivElement>(null);

  const giftWrapRef = useRef<HTMLDivElement>(null);
  const cloudLeftRef = useRef<HTMLImageElement>(null);
  const cloudRightRef = useRef<HTMLImageElement>(null);

  // Hierarchical multi-part blossom refs
  const peachTopPxRef = useRef<HTMLDivElement>(null);
  const peachTopMainRef = useRef<HTMLDivElement>(null);
  const peachTopTwigRef = useRef<HTMLDivElement>(null);
  const peachTopClusterRef = useRef<HTMLDivElement>(null);
  const peachTopWarmRimRef = useRef<HTMLDivElement>(null);
  const peachBotPxRef = useRef<HTMLDivElement>(null);
  const peachBotMainRef = useRef<HTMLDivElement>(null);
  const peachBotTwigRef = useRef<HTMLDivElement>(null);

  const apricotTopPxRef = useRef<HTMLDivElement>(null);
  const apricotTopMainRef = useRef<HTMLDivElement>(null);
  const apricotTopTwigRef = useRef<HTMLDivElement>(null);
  const apricotTopClusterRef = useRef<HTMLDivElement>(null);
  const apricotTopWarmRimRef = useRef<HTMLDivElement>(null);
  const apricotBotPxRef = useRef<HTMLDivElement>(null);
  const apricotBotMainRef = useRef<HTMLDivElement>(null);
  const apricotBotTwigRef = useRef<HTMLDivElement>(null);

  // Articulated palace lantern refs
  const leftLanternPxRef = useRef<HTMLDivElement>(null);
  const leftLanternSwingRef = useRef<HTMLDivElement>(null);
  const leftLanternTasselRef = useRef<HTMLDivElement>(null);
  const leftLanternGlowRef = useRef<HTMLDivElement>(null);
  const leftLanternInnerRef = useRef<HTMLDivElement>(null);
  const rightLanternPxRef = useRef<HTMLDivElement>(null);
  const rightLanternSwingRef = useRef<HTMLDivElement>(null);
  const rightLanternTasselRef = useRef<HTMLDivElement>(null);
  const rightLanternGlowRef = useRef<HTMLDivElement>(null);
  const rightLanternInnerRef = useRef<HTMLDivElement>(null);
  const cloudRibbonRef = useRef<HTMLDivElement>(null);
  const giftDawnHaloRef = useRef<HTMLDivElement>(null);
  const apricotMidLeftRef = useRef<HTMLDivElement>(null);

  const [activePhase, setActivePhase] = useState<MasterPhase>('awakening');
  const lastPhaseRef = useRef<MasterPhase>('awakening');
  const [isDesktopStage, setIsDesktopStage] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true,
  );
  const [landscapeLayerVisible, setLandscapeLayerVisible] = useState<boolean>(
    () => seasonalEngine.getConfig().layers.landscape,
  );
  const [dragonLayerVisible, setDragonLayerVisible] = useState<boolean>(
    () => seasonalEngine.getConfig().layers.dragon,
  );
  const [dragonScale, setDragonScale] = useState<number>(
    () => seasonalEngine.getConfig().dragon.scale,
  );
  const [phoenixLayerVisible, setPhoenixLayerVisible] = useState<boolean>(
    () => seasonalEngine.getConfig().layers.phoenix,
  );
  const [phoenixScale, setPhoenixScale] = useState<number>(
    () => seasonalEngine.getConfig().phoenix.scale,
  );

  const [isLandscapeGpuActive, setIsLandscapeGpuActive] = useState<boolean>(false);
  const [isDragonGpuActive, setIsDragonGpuActive] = useState<boolean>(false);
  const [isPhoenixGpuActive, setIsPhoenixGpuActive] = useState<boolean>(false);
  const [isGoatGpuActive, setIsGoatGpuActive] = useState<boolean>(false);
  const [isWebglFailed, setIsWebglFailed] = useState<boolean>(false);
  const [entranceReplayNonce, setEntranceReplayNonce] = useState<number>(0);
  const [entranceUiState, setEntranceUiState] = useState<'WAIT_READY' | 'INTRO' | 'AMBIENT'>('WAIT_READY');
  const [entrancePlayCount, setEntrancePlayCount] = useState<number>(0);
  const [anchorDebugVisible, setAnchorDebugVisible] = useState<boolean>(false);
  const [resolvedAnchors, setResolvedAnchors] = useState<ResolvedHeroAnchors | null>(null);

  const [engineStatic, setEngineStatic] = useState<boolean>(
    () => seasonalEngine.getConfig().quality === 'static' || !seasonalEngine.getConfig().enabled,
  );

  const isCreatureStaticFallback = quality === 'static' || !isMotionActive || engineStatic;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => {
      const desktop = mq.matches;
      setIsDesktopStage(desktop);
      if (!desktop) {
        setIsLandscapeGpuActive(false);
        setIsDragonGpuActive(false);
        setIsPhoenixGpuActive(false);
        setIsGoatGpuActive(false);
      }
    };
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    return seasonalEngine.subscribeConfig((cfg) => {
      const nextStatic = cfg.quality === 'static' || !cfg.enabled;
      setEngineStatic((prev) => (prev === nextStatic ? prev : nextStatic));
      setLandscapeLayerVisible((prev) => (prev === cfg.layers.landscape ? prev : cfg.layers.landscape));
      setDragonLayerVisible((prev) => (prev === cfg.layers.dragon ? prev : cfg.layers.dragon));
      setDragonScale((prev) => (Math.abs(prev - cfg.dragon.scale) < 0.001 ? prev : cfg.dragon.scale));
      setPhoenixLayerVisible((prev) => (prev === cfg.layers.phoenix ? prev : cfg.layers.phoenix));
      setPhoenixScale((prev) => (Math.abs(prev - cfg.phoenix.scale) < 0.001 ? prev : cfg.phoenix.scale));
    });
  }, []);

  useEffect(() => {
    if (isCreatureStaticFallback) {
      setIsLandscapeGpuActive(false);
      setIsDragonGpuActive(false);
      setIsPhoenixGpuActive(false);
      setIsGoatGpuActive(false);
    }
  }, [isCreatureStaticFallback]);

  const handleWebglFailedChange = useCallback((failed: boolean) => {
    setIsWebglFailed(failed);
  }, []);
  const handleLandscapeGpuActiveChange = useCallback((active: boolean) => {
    setIsLandscapeGpuActive(active);
  }, []);
  const handleDragonGpuActiveChange = useCallback((active: boolean) => {
    setIsDragonGpuActive(active);
  }, []);
  const handlePhoenixGpuActiveChange = useCallback((active: boolean) => {
    setIsPhoenixGpuActive(active);
  }, []);
  const handleGoatGpuActiveChange = useCallback((active: boolean) => {
    setIsGoatGpuActive(active);
  }, []);
  const handleAnchorsResolved = useCallback((anchors: ResolvedHeroAnchors) => {
    setResolvedAnchors(anchors);
  }, []);
  const handleEntranceFrame = useCallback((snap: EntranceSnapshot, anchors: ResolvedHeroAnchors) => {
    entranceVfxRef.current = { snap, anchors };
    setEntranceUiState((prev) => (prev === snap.state ? prev : snap.state));
    setEntrancePlayCount((prev) => (prev === snap.playCount ? prev : snap.playCount));
  }, []);
  const handleCinematicPhaseChange = useCallback((state: 'WAIT_READY' | 'INTRO' | 'AMBIENT', playCount: number) => {
    setEntranceUiState((prev) => (prev === state ? prev : state));
    setEntrancePlayCount((prev) => (prev === playCount ? prev : playCount));
  }, []);
  const handleReplayEntrance = useCallback(() => {
    if (isCreatureStaticFallback || isWebglFailed) return;
    setEntranceReplayNonce((prev) => prev + 1);
  }, [isCreatureStaticFallback, isWebglFailed]);
  const handleToggleAnchorDebug = useCallback((enabled: boolean) => {
    setAnchorDebugVisible(enabled);
  }, []);

  // Cache hero bounding rect via ResizeObserver + passive scroll (ZERO getBoundingClientRect per pointermove!)
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const measure = () => {
      const rect = hero.getBoundingClientRect();
      if (rect.width < 320 || rect.height < 320) return;
      heroRectRef.current = rect;
      const progress = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height * 0.92)));
      seasonalEngine.setScrollProgress(progress);
      if (!isLandscapeGpuActive) {
        setResolvedAnchors(resolveHeroSceneAnchors(rect.width, rect.height));
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(hero);
    window.addEventListener('scroll', measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', measure);
    };
  }, [isLandscapeGpuActive]);

  // Unified single-clock frame subscriber driving foreground framing sway, clouds, sky rays & lantern spill
  useEffect(() => {
    const parallax = parallaxRef.current!;
    return seasonalEngine.subscribeFrame((ctx) => {
      const allowMousePx =
        ctx.config.parallax.mouseEnabled && !ctx.isReducedMotion && ctx.config.enabled && ctx.viewport.hasFinePointer;
      const allowScrollPx = ctx.config.parallax.scrollEnabled && !ctx.isReducedMotion && ctx.config.enabled;
      const offsets = parallax.update(
        ctx.pointer,
        ctx.heroExitProgress,
        allowMousePx,
        allowScrollPx,
        ctx.config.parallax.intensity,
        ctx.dtSec || 0.016,
        ctx.config.parallax.dampingK,
      );
      const env = evaluateBotanicalAndLanternPose(ctx, ctx.config.lighting.windMultiplier);
      const { layers, lighting } = ctx.config;

      if (skyRaysRef.current) {
        const op = lighting.enabled ? Math.min(0.22, env.skyRayOpacity * lighting.skyRaysIntensity * 1.18) : 0;
        skyRaysRef.current.style.opacity = op.toFixed(3);
        skyRaysRef.current.style.transform = `rotate(${env.skyRayTiltDeg.toFixed(2)}deg)`;
      }

      if (giftDawnHaloRef.current) {
        const haloOp = lighting.enabled ? Math.min(0.88, 0.56 + lighting.bloomIntensity * 0.34) : 0;
        giftDawnHaloRef.current.style.opacity = haloOp.toFixed(3);
      }

      // Single unified transform owner for Gift Box + Bronze Plinth (zero relative slip between box & drum!)
      const gOff = offsets.giftBox;
      const giftTx = gOff.mouseX;
      const giftTy = gOff.mouseY * 0.65 + gOff.scrollY * 0.35;
      if (giftWrapRef.current) {
        giftWrapRef.current.style.transform = `translate3d(${giftTx.toFixed(2)}px, ${giftTy.toFixed(2)}px, 0)`;
      }

      // Full-width layered foreground ornamental auspicious clouds ribbon (CLOUD-02)
      if (cloudRibbonRef.current) {
        const cOff = offsets.foregroundClouds;
        const exitY = allowScrollPx ? ctx.heroExitProgress * 22 : 0;
        cloudRibbonRef.current.style.opacity = layers.clouds ? '1' : '0';
        cloudRibbonRef.current.style.transform = `translate3d(${(cOff.mouseX * 0.65).toFixed(2)}px, ${(cOff.mouseY * 0.45 + exitY + env.productCloudBobY * 0.55).toFixed(2)}px, 0)`;
      }

      // Foreground clouds seated closely around bronze drum base
      if (cloudLeftRef.current) {
        const o = offsets.foregroundClouds;
        const relX = o.mouseX - giftTx;
        const relY = o.mouseY * 0.65 - gOff.mouseY * 0.65;
        const exitSlide = allowScrollPx ? ctx.heroExitProgress * -36 : 0;
        cloudLeftRef.current.style.opacity = layers.clouds ? '0.94' : '0';
        cloudLeftRef.current.style.transform = `translate3d(${(relX + exitSlide).toFixed(2)}px, ${(relY + env.productCloudBobY).toFixed(2)}px, 0)`;
      }
      if (cloudRightRef.current) {
        const o = offsets.foregroundClouds;
        const relX = o.mouseX - giftTx;
        const relY = o.mouseY * 0.65 - gOff.mouseY * 0.65;
        const exitSlide = allowScrollPx ? ctx.heroExitProgress * 36 : 0;
        cloudRightRef.current.style.opacity = layers.clouds ? '0.94' : '0';
        cloudRightRef.current.style.transform = `translate3d(${(relX + exitSlide).toFixed(2)}px, ${(relY - env.productCloudBobY * 0.85).toFixed(2)}px, 0) scaleX(-1)`;
      }

      const bOff = offsets.foregroundBlossoms;
      const showBlos = layers.blossoms ? '1' : '0';
      if (apricotMidLeftRef.current) {
        apricotMidLeftRef.current.style.opacity = showBlos;
        apricotMidLeftRef.current.style.transform = `translate3d(${(bOff.mouseX * 0.65).toFixed(2)}px, ${(bOff.mouseY * 0.6 + bOff.scrollY * 0.25).toFixed(2)}px, 0) rotate(${(env.peachTopMainDeg * 0.7).toFixed(2)}deg)`;
      }
      if (peachTopPxRef.current) {
        peachTopPxRef.current.style.opacity = showBlos;
        peachTopPxRef.current.style.transform = `translate3d(${bOff.mouseX}px, ${(bOff.mouseY + bOff.scrollY * 0.35).toFixed(2)}px, 0)`;
      }
      if (peachTopMainRef.current) peachTopMainRef.current.style.transform = `rotate(${env.peachTopMainDeg.toFixed(2)}deg)`;
      if (peachTopTwigRef.current) peachTopTwigRef.current.style.transform = `rotate(${env.peachTopTwigDeg.toFixed(2)}deg)`;
      if (peachTopClusterRef.current) peachTopClusterRef.current.style.transform = `rotate(${env.peachTopClusterDeg.toFixed(2)}deg)`;

      if (peachBotPxRef.current) {
        peachBotPxRef.current.style.opacity = showBlos;
        peachBotPxRef.current.style.transform = `translate3d(${(bOff.mouseX * 0.85).toFixed(2)}px, ${(bOff.mouseY * 0.75 + bOff.scrollY * 0.45).toFixed(2)}px, 0)`;
      }
      if (peachBotMainRef.current) peachBotMainRef.current.style.transform = `rotate(${env.peachBottomMainDeg.toFixed(2)}deg)`;
      if (peachBotTwigRef.current) peachBotTwigRef.current.style.transform = `rotate(${env.peachBottomTwigDeg.toFixed(2)}deg)`;

      if (apricotTopPxRef.current) {
        apricotTopPxRef.current.style.opacity = showBlos;
        apricotTopPxRef.current.style.transform = `translate3d(${bOff.mouseX}px, ${(bOff.mouseY + bOff.scrollY * 0.35).toFixed(2)}px, 0)`;
      }
      if (apricotTopMainRef.current) apricotTopMainRef.current.style.transform = `rotate(${env.apricotTopMainDeg.toFixed(2)}deg)`;
      if (apricotTopTwigRef.current) apricotTopTwigRef.current.style.transform = `rotate(${env.apricotTopTwigDeg.toFixed(2)}deg)`;
      if (apricotTopClusterRef.current) apricotTopClusterRef.current.style.transform = `rotate(${env.apricotTopClusterDeg.toFixed(2)}deg)`;

      if (apricotBotPxRef.current) {
        apricotBotPxRef.current.style.opacity = showBlos;
        apricotBotPxRef.current.style.transform = `translate3d(${(bOff.mouseX * 0.85).toFixed(2)}px, ${(bOff.mouseY * 0.75 + bOff.scrollY * 0.45).toFixed(2)}px, 0)`;
      }
      if (apricotBotMainRef.current) apricotBotMainRef.current.style.transform = `rotate(${env.apricotBottomMainDeg.toFixed(2)}deg)`;
      if (apricotBotTwigRef.current) apricotBotTwigRef.current.style.transform = `rotate(${env.apricotBottomTwigDeg.toFixed(2)}deg)`;

      const lOff = offsets.lanterns;
      const showLan = layers.lanterns ? '1' : '0';
      const spillBase = layers.lanterns && lighting.enabled ? lighting.lanternSpillIntensity : 0;

      if (leftLanternPxRef.current) {
        leftLanternPxRef.current.style.opacity = showLan;
        leftLanternPxRef.current.style.transform = `translate3d(${lOff.mouseX}px, ${(lOff.mouseY + lOff.scrollY * 0.3).toFixed(2)}px, 0)`;
      }
      if (leftLanternSwingRef.current) leftLanternSwingRef.current.style.transform = `rotate(${env.leftLanternSwingDeg.toFixed(2)}deg)`;
      if (leftLanternTasselRef.current) leftLanternTasselRef.current.style.transform = `rotate(${env.leftTasselDelayDeg.toFixed(2)}deg)`;
      if (leftLanternGlowRef.current) leftLanternGlowRef.current.style.opacity = Math.min(1, 0.96 * env.leftLanternGlow * spillBase).toFixed(3);
      if (leftLanternInnerRef.current) leftLanternInnerRef.current.style.opacity = Math.min(1, 1.0 * env.leftLanternGlow * (spillBase > 0 ? Math.max(0.75, spillBase) : 0)).toFixed(3);

      // Localized receiving-surface light spill tracks exact pendulum displacement (crimson lacquer backdrop + adjacent peach flowers)
      if (leftSpillRef.current) {
        const sx = lOff.mouseX * 0.75 + env.leftLightShiftPx.x;
        const sy = lOff.mouseY * 0.75 + env.leftLightShiftPx.y;
        leftSpillRef.current.style.transform = `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0)`;
        leftSpillRef.current.style.opacity = Math.min(0.68, 0.52 * env.leftLanternGlow * spillBase).toFixed(3);
      }
      if (peachTopWarmRimRef.current) {
        const rx = env.leftLightShiftPx.x * 1.15;
        const ry = env.leftLightShiftPx.y * 1.15;
        peachTopWarmRimRef.current.style.transform = `translate3d(${rx.toFixed(2)}px, ${ry.toFixed(2)}px, 0)`;
        peachTopWarmRimRef.current.style.opacity = Math.min(0.84, 0.68 * env.leftLanternGlow * spillBase).toFixed(3);
      }

      if (rightLanternPxRef.current) {
        rightLanternPxRef.current.style.opacity = showLan;
        rightLanternPxRef.current.style.transform = `translate3d(${lOff.mouseX}px, ${(lOff.mouseY + lOff.scrollY * 0.3).toFixed(2)}px, 0)`;
      }
      if (rightLanternSwingRef.current) rightLanternSwingRef.current.style.transform = `rotate(${env.rightLanternSwingDeg.toFixed(2)}deg)`;
      if (rightLanternTasselRef.current) rightLanternTasselRef.current.style.transform = `rotate(${env.rightTasselDelayDeg.toFixed(2)}deg)`;
      if (rightLanternGlowRef.current) rightLanternGlowRef.current.style.opacity = Math.min(1, 0.96 * env.rightLanternGlow * spillBase).toFixed(3);
      if (rightLanternInnerRef.current) rightLanternInnerRef.current.style.opacity = Math.min(1, 1.0 * env.rightLanternGlow * (spillBase > 0 ? Math.max(0.75, spillBase) : 0)).toFixed(3);

      if (rightSpillRef.current) {
        const sx = lOff.mouseX * 0.75 + env.rightLightShiftPx.x;
        const sy = lOff.mouseY * 0.75 + env.rightLightShiftPx.y;
        rightSpillRef.current.style.transform = `translate3d(${sx.toFixed(2)}px, ${sy.toFixed(2)}px, 0)`;
        rightSpillRef.current.style.opacity = Math.min(0.62, 0.48 * env.rightLanternGlow * spillBase).toFixed(3);
      }
      if (apricotTopWarmRimRef.current) {
        const rx = env.rightLightShiftPx.x * 1.15;
        const ry = env.rightLightShiftPx.y * 1.15;
        apricotTopWarmRimRef.current.style.transform = `translate3d(${rx.toFixed(2)}px, ${ry.toFixed(2)}px, 0)`;
        apricotTopWarmRimRef.current.style.opacity = Math.min(0.82, 0.64 * env.rightLanternGlow * spillBase).toFixed(3);
      }

      if (reunionArcRef.current) {
        const allowReunion = layers.vfx && lighting.enabled && !ctx.isReducedMotion && ctx.config.enabled;
        const glow = allowReunion
          ? Math.min(0.75, (ctx.timeline.reunionIntensity * 0.56 + ctx.timeline.blessingIntensity * 0.72) * lighting.bloomIntensity)
          : 0;
        reunionArcRef.current.style.opacity = glow.toFixed(3);
      }

      if (ctx.timeline.phase !== lastPhaseRef.current) {
        lastPhaseRef.current = ctx.timeline.phase;
        setActivePhase(ctx.timeline.phase);
      }
    });
  }, []);

  const handleHeroPointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch') return;
    seasonalEngine.setPointer(e.clientX, e.clientY, heroRectRef.current, true);
  }, []);

  const handleHeroPointerLeave = useCallback(() => {
    seasonalEngine.setPointer(0, 0, heroRectRef.current, false);
  }, []);

  useEffect(() => {
    const onDocLeave = () => seasonalEngine.setPointer(0, 0, heroRectRef.current, false);
    document.addEventListener('mouseleave', onDocLeave);
    window.addEventListener('blur', onDocLeave);
    return () => {
      document.removeEventListener('mouseleave', onDocLeave);
      window.removeEventListener('blur', onDocLeave);
    };
  }, []);

  const isGpuViewportEligible = isDesktopStage || cinematicMode.isCinematic266;
  const landscapeMode = isGpuViewportEligible && isLandscapeGpuActive && !isCreatureStaticFallback ? 'webgl-3d' : 'static-fallback';
  const dragonMode = isGpuViewportEligible && isDragonGpuActive && !isCreatureStaticFallback ? 'webgl-mesh' : 'static-poster';
  const phoenixMode = isGpuViewportEligible && isPhoenixGpuActive && !isCreatureStaticFallback ? 'webgl-mesh' : 'static-poster';
  const goatMode = isDesktopStage && isGoatGpuActive && !isCreatureStaticFallback ? 'webgl-mesh' : 'static-poster';

  const staticDragonStyle: React.CSSProperties | undefined = (() => {
    if (!resolvedAnchors || resolvedAnchors.stageWidth < 900 || resolvedAnchors.stageHeight < 500) {
      return undefined;
    }
    const slot = computeDragonConceptSlot(resolvedAnchors.stageWidth, resolvedAnchors.stageHeight);
    return {
      left: `${slot.left.toFixed(1)}px`,
      top: `${slot.top.toFixed(1)}px`,
      width: `${slot.width.toFixed(1)}px`,
      height: `${slot.height.toFixed(1)}px`,
      transform: Math.abs(dragonScale - 1) > 0.005 ? `scale(${dragonScale})` : undefined,
    };
  })();

  const staticPhoenixStyle: React.CSSProperties | undefined = (() => {
    if (!resolvedAnchors || resolvedAnchors.stageWidth < 900 || resolvedAnchors.stageHeight < 500) {
      return undefined;
    }
    const slot = computePhoenixConceptSlot(resolvedAnchors.stageWidth, resolvedAnchors.stageHeight);
    return {
      left: `${slot.left.toFixed(1)}px`,
      top: `${slot.top.toFixed(1)}px`,
      width: `${slot.width.toFixed(1)}px`,
      height: `${slot.height.toFixed(1)}px`,
      transform: Math.abs(phoenixScale - 1) > 0.005 ? `scale(${phoenixScale})` : undefined,
    };
  })();

  const staticGoatStyle: React.CSSProperties | undefined = (() => {
    // Guard against collapsed/transient <900px anchor measurements (fixes static goat teleport bug!)
    if (!resolvedAnchors || resolvedAnchors.stageWidth < 900 || resolvedAnchors.stageHeight < 500) {
      return undefined;
    }
    const slot = computeGoatConceptSlot(
      resolvedAnchors.stageWidth,
      resolvedAnchors.stageHeight,
      resolvedAnchors.points.goatGround,
    );
    return {
      left: `${slot.left.toFixed(1)}px`,
      top: `${slot.top.toFixed(1)}px`,
      width: `${slot.width.toFixed(1)}px`,
      height: `${slot.height.toFixed(1)}px`,
    };
  })();

  return (
    <section
      id="top"
      ref={heroRef}
      onPointerMove={handleHeroPointerMove}
      onPointerLeave={handleHeroPointerLeave}
      data-hero-stage="concept-16"
      data-hero-runtime={cinematicMode.isCinematic266 ? 'cinematic-266' : 'baseline'}
      data-landscape-mode={landscapeMode}
      data-dragon-mode={dragonMode}
      data-phoenix-mode={phoenixMode}
      data-goat-mode={goatMode}
      data-entrance-state={isCreatureStaticFallback || isWebglFailed ? 'AMBIENT' : entranceUiState}
      data-entrance-plays={entrancePlayCount}
      className="relative min-h-[100svh] w-full overflow-x-clip bg-[#2b0508] pb-10 pt-[70px] lg:h-[100svh] lg:min-h-[720px] lg:overflow-hidden lg:pb-0 lg:pt-0"
      aria-label="Lộc Xuân Đinh Mùi 2027 - Bộ Sưu Tập Quà Tết"
    >
      {/* LAYER 1 (z-1): Same-Scene Derived Static Vietnamese River Landscape (FCP + static/mobile/context-loss fallback) */}
      <div className="pointer-events-none absolute inset-0 z-[1] hidden lg:block" aria-hidden="true">
        <HeroLandscapeStatic visible={landscapeLayerVisible && !isLandscapeGpuActive} />
      </div>

      {/* Mobile Portrait Hero Background Gradient (atmospheric crimson-dawn halo bridging copy into valley) */}
      <div
        className="pointer-events-none absolute inset-0 z-[1] lg:hidden"
        style={{
          background: [
            'radial-gradient(ellipse 92% 42% at 50% 42%, rgba(233, 184, 77, 0.14) 0%, transparent 72%)',
            'linear-gradient(180deg, #3a060a 0%, #4e0a10 34%, #2b0508 100%)',
          ].join(', '),
        }}
        aria-hidden="true"
      />

      {/* LAYER 2 (z-2): SINGLE SHARED WEBGL STAGE (Pass 0 Perspective 3D Landscape + Pass 1 Dragon + Pass 2 Phoenix) */}
      <div
        className="pointer-events-none absolute inset-0 z-[2] hidden lg:block"
        data-dragon-mode={dragonMode}
        data-phoenix-mode={phoenixMode}
        aria-hidden="true"
      >
        {isDesktopStage && (
          <Suspense fallback={null}>
            {cinematicMode.isCinematic266 ? (
              <HeroCinematicStage
                isStaticFallback={isCreatureStaticFallback}
                isMobileViewport={false}
                initialSeekSec={cinematicMode.initialSeekSec}
                startPaused={cinematicMode.startPaused}
                replayNonce={entranceReplayNonce}
                onWebglFailedChange={handleWebglFailedChange}
                onLandscapeGpuActiveChange={handleLandscapeGpuActiveChange}
                onDragonGpuActiveChange={handleDragonGpuActiveChange}
                onPhoenixGpuActiveChange={handlePhoenixGpuActiveChange}
                onGoatGpuActiveChange={handleGoatGpuActiveChange}
                onAnchorsResolved={handleAnchorsResolved}
                onPhaseChange={handleCinematicPhaseChange}
              />
            ) : (
              <HeroCreatureStage
                isStaticFallback={isCreatureStaticFallback}
                replayNonce={entranceReplayNonce}
                onWebglFailedChange={handleWebglFailedChange}
                onLandscapeGpuActiveChange={handleLandscapeGpuActiveChange}
                onDragonGpuActiveChange={handleDragonGpuActiveChange}
                onPhoenixGpuActiveChange={handlePhoenixGpuActiveChange}
                onGoatGpuActiveChange={handleGoatGpuActiveChange}
                onAnchorsResolved={handleAnchorsResolved}
                onEntranceFrame={handleEntranceFrame}
                onToggleAnchorDebug={handleToggleAnchorDebug}
              />
            )}
          </Suspense>
        )}
      </div>

      {/* LAYER 3 (z-3): Left Crimson-Lacquer Readability Gradient (~35-56% smooth feather) + Unified Dawn Rays + Lantern Spill */}
      <div
        className="pointer-events-none absolute inset-0 z-[3] hidden lg:block"
        style={{
          background: [
            'linear-gradient(96deg, rgba(46, 4, 9, 0.96) 0%, rgba(68, 7, 13, 0.88) 24%, rgba(74, 9, 15, 0.62) 37%, rgba(68, 10, 15, 0.20) 49%, transparent 61%)',
            'linear-gradient(180deg, rgba(32, 3, 6, 0.74) 0%, transparent 13%, transparent 89%, rgba(28, 4, 6, 0.46) 100%)',
          ].join(', '),
        }}
        aria-hidden="true"
      />

      {/* Restrained Volumetric Dawn Sun Rays strictly coaxial with HERO_WORLD_ANCHORS.sunHorizon */}
      {(() => {
        const sunX = `${((resolvedAnchors?.points.sunHorizon.normX ?? 0.631) * 100).toFixed(2)}%`;
        const sunY = `${((resolvedAnchors?.points.sunHorizon.normY ?? 0.314) * 100).toFixed(2)}%`;
        return (
          <div
            ref={skyRaysRef}
            data-dawn-sky-rays="true"
            className="pointer-events-none absolute -inset-x-12 -top-12 bottom-0 z-[4] hidden opacity-[0.14] mix-blend-screen will-change-transform lg:block"
            style={{
              transformOrigin: `${sunX} ${sunY}`,
              background: `conic-gradient(from 144deg at ${sunX} ${sunY}, transparent 0deg, rgba(255, 232, 148, 0.56) 9deg, transparent 22deg, rgba(255, 212, 118, 0.44) 36deg, transparent 50deg, rgba(255, 232, 152, 0.48) 64deg, transparent 80deg, rgba(255, 206, 112, 0.36) 96deg, transparent 114deg)`,
              WebkitMaskImage: `radial-gradient(ellipse 68% 62% at ${sunX} ${sunY}, black 8%, transparent 72%)`,
              maskImage: `radial-gradient(ellipse 68% 62% at ${sunX} ${sunY}, black 8%, transparent 72%)`,
            }}
            aria-hidden="true"
          />
        );
      })()}

      {/* Localized Dynamic Lantern Warm Light Spill (active across 1024px+ lg/xl/2xl, tracks swing + parallax) */}
      <div
        ref={leftSpillRef}
        data-lantern-spill="left"
        className="pointer-events-none absolute -left-20 top-6 z-[4] hidden h-[340px] w-[340px] rounded-full mix-blend-screen will-change-transform lg:block xl:h-[390px] xl:w-[390px]"
        style={{
          background:
            'radial-gradient(circle at 46% 46%, rgba(255, 216, 112, 0.64) 0%, rgba(255, 134, 42, 0.32) 38%, rgba(220, 68, 18, 0.10) 60%, transparent 76%)',
        }}
        aria-hidden="true"
      />
      <div
        ref={rightSpillRef}
        data-lantern-spill="right"
        className="pointer-events-none absolute -right-20 top-4 z-[4] hidden h-[320px] w-[320px] rounded-full mix-blend-screen will-change-transform lg:block xl:h-[370px] xl:w-[370px]"
        style={{
          background:
            'radial-gradient(circle at 54% 46%, rgba(255, 214, 108, 0.58) 0%, rgba(255, 128, 38, 0.28) 38%, rgba(220, 68, 18, 0.08) 60%, transparent 76%)',
        }}
        aria-hidden="true"
      />

      {/* Reunion Convergence Arc above Valley Horizon */}
      <div
        ref={reunionArcRef}
        className="pointer-events-none absolute left-[52%] top-[16%] z-[4] hidden h-[28%] w-[34%] rounded-full opacity-0 transition-opacity duration-700 lg:block"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255, 232, 168, 0.34) 0%, rgba(233, 184, 77, 0.09) 52%, transparent 74%)',
        }}
        aria-hidden="true"
      />

      {/* LAYER 6 (z-6): Static Fallback Posters for Dragon & Phoenix ONLY when static/reduced-motion/WebGL-failed
          (avoids flashing static sky creatures right before live 0..8s WebGL ground/roof entrance plays!) */}
      <div className="pointer-events-none absolute inset-0 z-[6] hidden lg:block" aria-hidden="true">
        {isDesktopStage && dragonLayerVisible && (isCreatureStaticFallback || isWebglFailed) && (
          <img
            src={ASSET_REGISTRY.dragon.poster}
            alt=""
            aria-hidden="true"
            data-artwork="dragon-03-fallback"
            className="pointer-events-none absolute select-none object-contain"
            style={
              staticDragonStyle ?? {
                left: '23%',
                top: '6%',
                width: '35%',
              }
            }
            draggable={false}
            decoding="async"
          />
        )}
        {isDesktopStage && phoenixLayerVisible && (isCreatureStaticFallback || isWebglFailed) && (
          <img
            src={ASSET_REGISTRY.phoenix.poster}
            alt=""
            aria-hidden="true"
            data-artwork="phoenix-02-fallback"
            className="pointer-events-none absolute select-none object-contain"
            style={
              staticPhoenixStyle ?? {
                right: '3%',
                top: '7%',
                width: '29%',
              }
            }
            draggable={false}
            decoding="async"
          />
        )}
        {isDesktopStage && landscapeLayerVisible && (!isGoatGpuActive || isCreatureStaticFallback) && (
          <div
            data-artwork="goat-01-fallback"
            data-facing="screen-left"
            className="pointer-events-none absolute select-none"
            style={
              staticGoatStyle ?? {
                right: '4%',
                bottom: '4%',
                width: '16.2vw',
                maxWidth: '248px',
              }
            }
          >
            <div
              className="pointer-events-none absolute bottom-[2%] left-[14%] h-[11%] w-[78%] rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(16, 10, 8, 0.56) 0%, rgba(16, 10, 8, 0.22) 55%, transparent 78%)',
              }}
            />
            <img
              src={ZODIAC_ASSETS.goatDinhMuiLeft}
              alt=""
              aria-hidden="true"
              className="relative h-full w-full object-contain"
              draggable={false}
              decoding="async"
            />
          </div>
        )}
      </div>

      {/* LAYER 9 (z-9): Swallows, Đông Sơn Lạc Birds, Pooled Petals & Restrained Dawn Sparkles / One-Shot Entrance VFX */}
      <div className="pointer-events-none absolute inset-0 z-[9]">
        <BirdsAndPetalsLayer
          entranceVfxRef={entranceVfxRef}
          suppressSwallows={cinematicMode.isCinematic266 && !isCreatureStaticFallback && !isWebglFailed}
          suppressEntranceVfx={cinematicMode.isCinematic266}
        />
      </div>

      {/* LAYER 12 (z-12): Outer Corner Framing Peach/Apricot Blossoms & Incandescent Palace Lanterns (1024px+ adapted!) */}
      <div className="pointer-events-none absolute inset-0 z-[12] overflow-hidden" aria-hidden="true">
        <SwayingBlossomBranch
          src={ASSET_REGISTRY.blossoms.peachTopLeft}
          corner="top-left"
          parallaxRef={peachTopPxRef}
          mainBranchRef={peachTopMainRef}
          twigLayerRef={peachTopTwigRef}
          clusterLayerRef={peachTopClusterRef}
          warmRimRef={peachTopWarmRimRef}
          className="absolute -left-10 top-10 hidden w-[150px] sm:block lg:-left-16 lg:-top-7 lg:w-[200px] xl:-left-12 xl:-top-6 xl:w-[238px]"
        />
        {/* Mid-Left Golden Apricot Accent (rooted outside left edge between lantern & lower peach blossoms, matching Concept 16) */}
        <div
          ref={apricotMidLeftRef}
          data-blossom-accent="mid-left-mai"
          className="pointer-events-none absolute -left-8 top-[47%] hidden w-[104px] will-change-transform lg:block xl:-left-7 xl:w-[132px]"
          style={{ transformOrigin: '0% 50%' }}
        >
          <img
            src={ASSET_REGISTRY.blossoms.apricotBottomRight}
            alt=""
            className="block w-full -scale-x-100 select-none opacity-92 drop-shadow-[0_10px_18px_rgba(24,4,6,0.58)]"
            style={{ filter: 'saturate(1.18) brightness(1.06)' }}
            draggable={false}
          />
        </div>
        <SwayingBlossomBranch
          src={ASSET_REGISTRY.blossoms.peachBottomLeft}
          corner="bottom-left"
          parallaxRef={peachBotPxRef}
          mainBranchRef={peachBotMainRef}
          twigLayerRef={peachBotTwigRef}
          className="absolute -bottom-8 -left-9 hidden w-[235px] lg:block xl:-bottom-9 xl:-left-10 xl:w-[308px] 2xl:w-[355px]"
        />
        <SwayingBlossomBranch
          src={ASSET_REGISTRY.blossoms.apricotTopRight}
          corner="top-right"
          parallaxRef={apricotTopPxRef}
          mainBranchRef={apricotTopMainRef}
          twigLayerRef={apricotTopTwigRef}
          clusterLayerRef={apricotTopClusterRef}
          warmRimRef={apricotTopWarmRimRef}
          className="absolute -right-6 top-10 hidden w-[155px] sm:block lg:-right-6 lg:-top-3 lg:w-[228px] xl:w-[262px]"
        />
        <SwayingBlossomBranch
          src={ASSET_REGISTRY.blossoms.apricotBottomRight}
          corner="bottom-right"
          parallaxRef={apricotBotPxRef}
          mainBranchRef={apricotBotMainRef}
          twigLayerRef={apricotBotTwigRef}
          className="absolute -bottom-7 -right-8 hidden w-[215px] lg:block xl:-bottom-8 xl:-right-9 xl:w-[278px] 2xl:w-[318px]"
        />

        <PalaceLanternRig
          side="left"
          parallaxRef={leftLanternPxRef}
          swingRef={leftLanternSwingRef}
          tasselRef={leftLanternTasselRef}
          glowRef={leftLanternGlowRef}
          innerGlowRef={leftLanternInnerRef}
          showPlaque
          className="absolute left-[1.1%] top-[56px] hidden w-[66px] lg:block xl:left-[1.7%] xl:top-[62px] xl:w-[86px] 2xl:w-[96px]"
        />
        <PalaceLanternRig
          side="right"
          parallaxRef={rightLanternPxRef}
          swingRef={rightLanternSwingRef}
          tasselRef={rightLanternTasselRef}
          glowRef={rightLanternGlowRef}
          innerGlowRef={rightLanternInnerRef}
          className="absolute right-[1.0%] top-[54px] hidden w-[64px] lg:block xl:right-[1.4%] xl:top-[58px] xl:w-[82px] 2xl:w-[92px]"
        />
      </div>

      {/* LAYER 13 (z-13): Full-Width Layered Lower Ornamental Auspicious Cloud Ribbon (CLOUD-02)
          Uses native-scale crisp supplement-256 RGBA cloud plates (<= 1.0x natural width, zero stretching!)
          connecting left foreground blossoms -> bronze drum base -> right goat rock without blocking H1/CTA/Gift/Hooves. */}
      <div
        ref={cloudRibbonRef}
        data-foreground-cloud-ribbon="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[13] hidden h-[22%] overflow-hidden will-change-transform lg:block"
        aria-hidden="true"
      >
        <img
          src={ATMOSPHERE_ASSETS.cloudAuspiciousWide}
          alt=""
          className="absolute -bottom-4 left-[4%] w-[260px] max-w-[344px] opacity-86 drop-shadow-[0_-6px_18px_rgba(255,212,132,0.18)] xl:w-[318px]"
          style={{ filter: 'sepia(0.14) saturate(1.12) brightness(1.03)' }}
          draggable={false}
        />
        <img
          src={ATMOSPHERE_ASSETS.cloudAuspiciousLarge}
          alt=""
          className="absolute -bottom-5 left-[18%] w-[290px] max-w-[389px] opacity-94 drop-shadow-[0_-8px_20px_rgba(255,212,132,0.22)] xl:w-[348px]"
          style={{ filter: 'sepia(0.12) saturate(1.16) brightness(1.04)' }}
          draggable={false}
        />
        <img
          src={ATMOSPHERE_ASSETS.cloudAuspiciousWide}
          alt=""
          className="absolute -bottom-3 left-[34%] w-[265px] max-w-[344px] -scale-x-100 opacity-88 drop-shadow-[0_-6px_16px_rgba(255,212,132,0.18)] xl:w-[315px]"
          style={{ filter: 'sepia(0.15) saturate(1.14) brightness(1.02)' }}
          draggable={false}
        />
        <img
          src={ATMOSPHERE_ASSETS.cloudAuspiciousLarge}
          alt=""
          className="absolute -bottom-6 left-[49%] w-[295px] max-w-[389px] opacity-92 drop-shadow-[0_-8px_20px_rgba(255,208,118,0.24)] xl:w-[355px]"
          style={{ filter: 'sepia(0.16) saturate(1.18) brightness(1.04)' }}
          draggable={false}
        />
        <img
          src={ATMOSPHERE_ASSETS.cloudAuspiciousWide}
          alt=""
          className="absolute -bottom-5 left-[66%] w-[250px] max-w-[344px] opacity-86 drop-shadow-[0_-6px_16px_rgba(255,206,112,0.18)] xl:w-[305px]"
          style={{ filter: 'sepia(0.14) saturate(1.14) brightness(1.02)' }}
          draggable={false}
        />
        <img
          src={ATMOSPHERE_ASSETS.cloudAuspiciousLarge}
          alt=""
          className="absolute -bottom-7 left-[78%] w-[240px] max-w-[389px] -scale-x-100 opacity-78 xl:w-[290px]"
          style={{ filter: 'sepia(0.12) saturate(1.10) brightness(0.98)' }}
          draggable={false}
        />
      </div>

      {/* LAYER 18 (z-18): Canonical Scene Anchor Debug Overlay (only active when requested via __LX_HERO_DEBUG__) */}
      {anchorDebugVisible && resolvedAnchors && (
        <svg
          data-anchor-debug-overlay="true"
          className="pointer-events-none absolute inset-0 z-[35] h-full w-full"
          viewBox={`0 0 ${resolvedAnchors.stageWidth} ${resolvedAnchors.stageHeight}`}
          aria-hidden="true"
        >
          {Object.entries(resolvedAnchors.points).map(([key, pt]) => (
            <g key={key} transform={`translate(${pt.cssX}, ${pt.cssY})`}>
              <circle r="7" fill="rgba(255, 224, 102, 0.28)" stroke="#ffe066" strokeWidth="2" />
              <line x1="-11" y1="0" x2="11" y2="0" stroke="#ffe066" strokeWidth="1.5" />
              <line x1="0" y1="-11" x2="0" y2="11" stroke="#ffe066" strokeWidth="1.5" />
              <rect x="10" y="-12" width="166" height="20" rx="4" fill="rgba(24, 4, 6, 0.88)" stroke="#e9b84d" strokeWidth="1" />
              <text x="15" y="2" fill="#ffe8b0" fontSize="11" fontFamily="monospace">
                {key} ({pt.normX.toFixed(2)},{pt.normY.toFixed(2)})
              </text>
            </g>
          ))}
        </svg>
      )}

      {/* LAYER 20 (z-20): FULL-BLEED CONCEPT 16 CONTENT SAFE ZONE & CENTER-RIGHT GIFT PEDESTAL
          Desktop maps directly to CONCEPT16_ART_DIRECTION_CONTRACT (no 900px cap, no 1380px boxing!):
          - Left Copy Column: x ~ .085-.41, y ~ .18-.84 (bold gold brush H1 at x .085-.36, y .22-.47)
          - Upright Gift + Low Bronze Drum centered at x = 62%, y ~ .39-.88 with 0.0px shift on hover/open! */}
      <div className="relative z-20 flex w-full flex-col items-start gap-3 px-4 sm:gap-5 sm:px-8 lg:block lg:h-full lg:px-0">
        {/* Left Commercial Content Safe Zone (Concept 16 hierarchy, 0px pointer shift, 0px hover/open shift) */}
        <div className="relative z-20 flex flex-col items-start pt-0.5 lg:absolute lg:left-[7.5%] lg:top-[16.5%] lg:w-[35%] lg:max-w-[580px] lg:pt-0 xl:left-[8.8%]">
          <p className="mb-0.5 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[#FFE4A0]/95 sm:mb-1 sm:text-xs sm:tracking-[0.22em] xl:text-[13px]">
            Bộ Sưu Tập Quà Tết · Xuân Đinh Mùi 2027
          </p>

          {/* Concept 16 Gold Calligraphic Hero Headline (Real semantic <h1>, bold gold brush matching Concept 16!) */}
          <h1
            data-hero-headline="true"
            className="lx-hero-calligraphy py-0.5 text-[clamp(3.05rem,13vw,4.35rem)] leading-[0.83] tracking-[0.01em] lg:py-1 lg:text-[clamp(4.35rem,7.8vw,9.2rem)] lg:leading-[0.81]"
          >
            <span className="block whitespace-nowrap">Lộc Xuân</span>
            <span className="block whitespace-nowrap pl-4 sm:pl-9 lg:pl-10">Đinh Mùi</span>
          </h1>

          {/* Supporting Tagline */}
          <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FFE8B5] drop-shadow-[0_2px_10px_rgba(20,2,4,0.85)] sm:mt-2 sm:text-[13.5px] sm:tracking-[0.2em] lg:mt-3 xl:text-[15px]">
            Gói trọn trao tay người thương
          </p>
          <div className="mat-gold-hairline my-2 hidden w-full max-w-[360px] opacity-80 lg:my-2.5 lg:block" aria-hidden="true" />

          <p className="mt-1 max-w-[40ch] text-[12.5px] leading-[1.52] text-[#FFF1D6]/90 drop-shadow-[0_2px_12px_rgba(20,2,4,0.75)] sm:text-[14px] lg:mt-0 lg:text-[14.5px] lg:leading-[1.6] xl:text-[15.5px]">
            Hộp quà Tết đan mây sơn son, quai đồng và mặt dây nón lá — tinh tuyển đặc sản ba miền, gửi trọn lời chúc an khang thịnh vượng năm Đinh Mùi 2027.
          </p>

          {/* Primary Concept 16 CTA Row + Quick Corporate Trigger */}
          <div
            data-hero-cta-group="true"
            className="mt-3 grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-row sm:items-center sm:gap-2.5 lg:mt-5"
          >
            <a
              href="#bo-suu-tap"
              className="lx-cta-primary mat-imperial-gold inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-bold uppercase tracking-[0.07em] text-[#350507] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0] sm:min-h-[46px] sm:gap-2 sm:px-6 sm:py-2.5 sm:text-xs sm:tracking-[0.12em] xl:min-h-[50px] xl:px-7"
            >
              <span className="sm:hidden">Bộ Sưu Tập</span>
              <span className="hidden sm:inline">Khám Phá Bộ Sưu Tập</span>
              <HeritageIcon.ArrowHeritage size={14} className="shrink-0" />
            </a>

            <button
              type="button"
              onClick={onOrderPersonal}
              data-hero-order-cta="true"
              className="lx-btn-secondary inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-bold uppercase tracking-[0.07em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0] sm:min-h-[46px] sm:gap-2 sm:px-6 sm:py-2.5 sm:text-xs sm:tracking-[0.12em] xl:min-h-[50px] xl:px-7"
            >
              <HeritageIcon.ShoppingBag size={14} className="shrink-0 text-[#E9B84D]" />
              <span className="truncate">Đặt Quà Ngay</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOrderCorporate}
            data-hero-corporate-cta="true"
            className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#E9B84D]/35 bg-[#290406]/72 px-3 py-1 text-[11px] font-medium text-[#FFE4A0]/92 transition hover:border-[#FFE4A0] hover:bg-[#4F090E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0] lg:mt-2.5 lg:min-h-[38px] lg:px-3.5 lg:text-[11.5px]"
          >
            <HeritageIcon.CorporateBriefcase size={13} className="text-[#E9B84D]" />
            <span>Quà Doanh Nghiệp · Ưu đãi đến 18%</span>
          </button>

          {/* Concept 16 Compact 4-Pillar Heritage Bar */}
          <dl className="mt-4 hidden w-full max-w-[480px] grid-cols-4 gap-x-3 gap-y-2 rounded-2xl border border-[#E9B84D]/28 bg-[#240305]/70 px-3.5 py-2.5 backdrop-blur-[3px] lg:mt-5 lg:grid xl:px-4 xl:py-3">
            <div className="flex flex-col items-start">
              <dt className="flex items-center gap-1 text-[11px] font-semibold text-[#FFE4A0] xl:text-xs">
                <HeritageIcon.GiftBox size={13} className="shrink-0 text-[#E9B84D]" />
                <span>4 sắc hộp</span>
              </dt>
              <dd className="mt-0.5 text-[10.5px] leading-tight text-[#FFF1D6]/78">Đan mây sơn son</dd>
            </div>
            <div className="flex flex-col items-start border-l border-[#E9B84D]/22 pl-3">
              <dt className="flex items-center gap-1 text-[11px] font-semibold text-[#FFE4A0] xl:text-xs">
                <HeritageIcon.SpecialtyLeaf size={13} className="shrink-0 text-[#E9B84D]" />
                <span>12 đặc sản</span>
              </dt>
              <dd className="mt-0.5 text-[10.5px] leading-tight text-[#FFF1D6]/78">Tinh tuyển ba miền</dd>
            </div>
            <div className="flex flex-col items-start border-l border-[#E9B84D]/22 pl-3">
              <dt className="flex items-center gap-1 text-[11px] font-semibold text-[#FFE4A0] xl:text-xs">
                <HeritageIcon.UnboxSparkle size={13} className="shrink-0 text-[#E9B84D]" />
                <span>Ý nghĩa Tết</span>
              </dt>
              <dd className="mt-0.5 text-[10.5px] leading-tight text-[#FFF1D6]/78">Long Phụng · Đinh Mùi</dd>
            </div>
            <div className="flex flex-col items-start border-l border-[#E9B84D]/22 pl-3">
              <dt className="flex items-center gap-1 text-[11px] font-semibold text-[#FFE4A0] xl:text-xs">
                <HeritageIcon.CalendarDelivery size={13} className="shrink-0 text-[#E9B84D]" />
                <span>3 đợt giao</span>
              </dt>
              <dd className="mt-0.5 text-[10.5px] leading-tight text-[#FFF1D6]/78">Trước 23 tháng Chạp</dd>
            </div>
          </dl>
        </div>

        {/* Right Scenic Focal Stage: Upright Gift Box seated flush on Low Wide Bronze Drum at Concept 16 x = 62%! */}
        <div className="relative z-20 flex w-full flex-col items-center lg:pointer-events-none lg:static lg:block">
          {/* Mobile / Tablet Cohesive Full-Bleed Portrait Valley Scene seamlessly joined to Gift + Low Bronze Plinth */}
          <div
            data-mobile-valley-stage="true"
            className="relative -mx-4 mb-0 w-[calc(100%+2rem)] overflow-hidden sm:-mx-8 sm:w-[calc(100%+4rem)] lg:hidden"
          >
            <div className="relative h-[220px] w-full overflow-hidden sm:h-[265px]">
              {/* Seamless feathered top+bottom alpha mask melts valley into crimson lacquer with ZERO hard seam! */}
              <div
                className="absolute inset-0"
                style={{
                  WebkitMaskImage:
                    'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.85) 14%, black 30%, black 66%, transparent 100%)',
                  maskImage:
                    'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.85) 14%, black 30%, black 66%, transparent 100%)',
                }}
              >
                <HeroLandscapeStatic visible={landscapeLayerVisible && !(cinematicMode.isCinematic266 && isLandscapeGpuActive)} />
                {!isDesktopStage && cinematicMode.isCinematic266 && !isCreatureStaticFallback && !isWebglFailed && (
                  <div className="pointer-events-none absolute inset-0 z-[4]">
                    <Suspense fallback={null}>
                      <HeroCinematicStage
                        isStaticFallback={isCreatureStaticFallback}
                        isMobileViewport={true}
                        initialSeekSec={cinematicMode.initialSeekSec}
                        startPaused={cinematicMode.startPaused}
                        replayNonce={entranceReplayNonce}
                        onWebglFailedChange={handleWebglFailedChange}
                        onLandscapeGpuActiveChange={handleLandscapeGpuActiveChange}
                        onDragonGpuActiveChange={handleDragonGpuActiveChange}
                        onPhoenixGpuActiveChange={handlePhoenixGpuActiveChange}
                        onAnchorsResolved={handleAnchorsResolved}
                        onPhaseChange={handleCinematicPhaseChange}
                      />
                    </Suspense>
                  </div>
                )}
              </div>
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(ellipse 85% 65% at 50% 82%, rgba(255, 200, 108, 0.16) 0%, transparent 70%)',
                }}
              />
              {!isDesktopStage && !(cinematicMode.isCinematic266 && isDragonGpuActive) && (
                <DragonMobileCanvas
                  isStaticFallback={isCreatureStaticFallback}
                  layerVisible={dragonLayerVisible}
                  scale={dragonScale}
                  className="absolute left-0 top-2 z-10 w-[54%]"
                />
              )}
              {!isDesktopStage && !(cinematicMode.isCinematic266 && isPhoenixGpuActive) && (
                <PhoenixMobileCanvas
                  isStaticFallback={isCreatureStaticFallback}
                  layerVisible={phoenixLayerVisible}
                  scale={phoenixScale}
                  className="absolute right-0 top-3 z-10 w-[44%]"
                />
              )}
              {!isDesktopStage && landscapeLayerVisible && (
                <img
                  src={ZODIAC_ASSETS.goatDinhMuiLeft}
                  alt=""
                  aria-hidden="true"
                  data-artwork="goat-01-mobile"
                  data-facing="screen-left"
                  className="pointer-events-none absolute bottom-[4%] right-[3%] z-[12] w-[24%] max-w-[96px] select-none object-contain drop-shadow-[0_8px_10px_rgba(12,6,4,0.72)]"
                  draggable={false}
                  decoding="async"
                />
              )}
            </div>
          </div>

          {/* Gift Box seated on Low Wide Antique Đông Sơn Bronze Drum Plinth (Concept 16 centerX = 62%!) */}
          <div className="relative -mt-24 w-full max-w-[340px] sm:-mt-20 sm:max-w-[380px] lg:pointer-events-auto lg:absolute lg:left-[60.5%] lg:top-[30%] lg:mt-0 lg:w-[clamp(295px,27.5vw,530px)] lg:max-w-none lg:-translate-x-1/2 xl:left-[62%]">
            <div
              ref={giftWrapRef}
              data-hero-gift-pedestal="true"
              className="relative w-full will-change-transform"
            >
              {/* Unified Dawn Rim Halo framing Gift Box & Bronze Drum top surface (responds directly to lighting.enabled!) */}
              <div
                ref={giftDawnHaloRef}
                data-gift-dawn-halo="true"
                className="pointer-events-none absolute -inset-x-[14%] top-[8%] bottom-[16%] z-[1] rounded-full mix-blend-screen"
                style={{
                  background:
                    'radial-gradient(ellipse 68% 58% at 50% 54%, rgba(255, 224, 128, 0.34) 0%, rgba(255, 178, 66, 0.16) 44%, transparent 74%)',
                }}
                aria-hidden="true"
              />
              <InteractiveGiftShowcase
                edition={edition}
                specialties={specialties}
                unboxing={unboxing}
                isOpen={isOpen}
                isMotionActive={isMotionActive}
                enable3DModel={true}
                externalDesktopInspection={true}
                subscribeVisualProgress={subscribeVisualProgress}
                pedestal={
                  <div className="relative w-full">
                    <BronzeDrumArtifact unboxingIntensity={unboxing.openProgress} className="w-full" />
                    <img
                      ref={cloudLeftRef}
                      src={ATMOSPHERE_ASSETS.cloudAuspiciousLarge}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-[22%] -left-20 z-[14] w-[46%] max-w-[235px] opacity-94 drop-shadow-[0_10px_20px_rgba(20,2,4,0.40)] will-change-transform"
                      style={{ filter: 'sepia(0.14) saturate(1.15) brightness(1.03)' }}
                      draggable={false}
                    />
                    <img
                      ref={cloudRightRef}
                      src={ATMOSPHERE_ASSETS.cloudAuspiciousWide}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-[20%] -right-16 z-[14] w-[44%] max-w-[225px] opacity-94 drop-shadow-[0_10px_20px_rgba(20,2,4,0.40)] will-change-transform"
                      style={{ filter: 'sepia(0.14) saturate(1.15) brightness(1.03)' }}
                      draggable={false}
                    />
                  </div>
                }
                onPointerEnter={onPointerEnterBox}
                onPointerLeave={onPointerLeaveBox}
                onToggleOpen={onToggleOpenBox}
                onClose={onCloseBox}
                onInspectItem={onInspectItem}
                onFocusChange={onFocusChangeBox}
                onOrderEdition={onOrderPersonal}
              />
            </div>
          </div>

          {/* Mobile Compact 4-Pillar Heritage Bar placed cleanly below Gift Showcase so first viewport prioritizes product & scenery */}
          <dl className="mt-5 grid w-full max-w-[400px] grid-cols-2 gap-x-3 gap-y-2.5 rounded-2xl border border-[#E9B84D]/26 bg-[#240305]/74 px-4 py-3 lg:hidden">
            <div className="flex flex-col items-start">
              <dt className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#FFE4A0]">
                <HeritageIcon.GiftBox size={13} className="shrink-0 text-[#E9B84D]" />
                <span>4 sắc hộp</span>
              </dt>
              <dd className="mt-0.5 text-[11px] leading-tight text-[#FFF1D6]/78">Đan mây sơn son</dd>
            </div>
            <div className="flex flex-col items-start">
              <dt className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#FFE4A0]">
                <HeritageIcon.SpecialtyLeaf size={13} className="shrink-0 text-[#E9B84D]" />
                <span>12 đặc sản</span>
              </dt>
              <dd className="mt-0.5 text-[11px] leading-tight text-[#FFF1D6]/78">Tinh tuyển ba miền</dd>
            </div>
            <div className="flex flex-col items-start">
              <dt className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#FFE4A0]">
                <HeritageIcon.UnboxSparkle size={13} className="shrink-0 text-[#E9B84D]" />
                <span>Ý nghĩa Tết</span>
              </dt>
              <dd className="mt-0.5 text-[11px] leading-tight text-[#FFF1D6]/78">Long Phụng · Đinh Mùi</dd>
            </div>
            <div className="flex flex-col items-start">
              <dt className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#FFE4A0]">
                <HeritageIcon.CalendarDelivery size={13} className="shrink-0 text-[#E9B84D]" />
                <span>3 đợt giao</span>
              </dt>
              <dd className="mt-0.5 text-[11px] leading-tight text-[#FFF1D6]/78">Trước 23 tháng Chạp</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Visually Subordinate Motion Quality Control Bar (Bottom-left safe corner; retains 100% accessibility/functionality) */}
      <div className="hidden lg:inline-flex lg:absolute lg:bottom-3 lg:left-[7.5%] lg:z-[26] xl:left-[8.8%] items-center gap-2 rounded-full border border-[#E9B84D]/18 bg-[#1e0204]/68 px-3 py-1 text-[10.5px] text-[#FFF1D6]/70 opacity-75 backdrop-blur-sm transition-opacity hover:opacity-100 focus-within:opacity-100">
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#E9B84D]/80" />
        <span>
          Nhịp xuân: <strong className="font-medium text-[#FFE4A0]/90">{PHASE_LABELS_VI[activePhase]}</strong>
        </span>
        <span className="text-[#E9B84D]/30">|</span>
        <label className="inline-flex items-center gap-1.5">
          <span>Chất lượng:</span>
          <select
            value={quality}
            onChange={(e) => onChangeQuality(e.target.value as QualityLevel)}
            aria-label="Chọn mức chất lượng hiệu ứng"
            className="rounded bg-[#3D060A] px-1.5 py-0.5 text-[10.5px] font-medium text-[#FFE4A0] outline-none focus-visible:ring-1 focus-visible:ring-[#FFE4A0]"
          >
            <option value="high">Cao</option>
            <option value="balanced">Cân bằng</option>
            <option value="low">Nhẹ</option>
            <option value="static">Tĩnh</option>
          </select>
        </label>
        {!isCreatureStaticFallback && !isWebglFailed && (
          <>
            <span className="text-[#E9B84D]/30">|</span>
            <button
              type="button"
              onClick={handleReplayEntrance}
              data-hero-replay-entrance="true"
              className="inline-flex items-center gap-1 rounded-full border border-[#E9B84D]/30 bg-[#3D060A]/80 px-2 py-0.5 text-[10.5px] font-medium text-[#FFE4A0]/92 transition hover:border-[#FFE4A0] hover:bg-[#5E0B11] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0]"
            >
              <span>Xem lại màn Long Phụng</span>
            </button>
          </>
        )}
        {cinematicMode.isCinematic266 && (
          <>
            <span className="text-[#E9B84D]/30">|</span>
            <span className="font-semibold text-[#FFE4A0]">Cinematic 266</span>
            <a
              href="/"
              className="underline decoration-[#E9B84D]/50 underline-offset-2 transition hover:text-[#FFE4A0]"
            >
              Bản cũ
            </a>
          </>
        )}
      </div>

      {/* Desktop Non-Obscuring Inspection Tray docked in Lower-Left Crimson Lacquer Safe Alcove:
          0.0% overlap on Goat, Đình Làng Pavilion, Gift Box, Bronze Drum, H1, or CTA Group; 0.0px layout shift! */}
      {isOpen && (
        <div className="pointer-events-auto hidden lg:block lg:absolute lg:bottom-2.5 lg:left-[7.5%] lg:z-[34] lg:w-[448px] xl:bottom-3.5 xl:left-[8.8%] xl:w-[540px]">
          <HeroInspectionTray
            edition={edition}
            specialties={specialties}
            inspectedItemId={unboxing.inspectedItemId}
            onInspectItem={onInspectItem}
            onClose={onCloseBox}
            onOrderEdition={onOrderPersonal}
            onPointerEnter={onPointerEnterBox}
            onPointerLeave={onPointerLeaveBox}
            onFocusChange={onFocusChangeBox}
          />
        </div>
      )}
    </section>
  );
};
