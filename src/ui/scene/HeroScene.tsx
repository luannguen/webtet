import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import { ATMOSPHERE_ASSETS, ZODIAC_ASSETS } from '@asset/landscapeAssets';
import { HeritageIcon } from '@asset/icons/icons';
import {
  evaluateBotanicalAndLanternPose,
  GOAT_LEFT_CALIBRATION,
  ParallaxController,
  resolveHeroSceneAnchors,
  seasonalEngine,
  type MasterPhase,
  type QualityLevel,
  type ResolvedHeroAnchors,
} from '@animation/index';
import type { GiftEditionDTO, RegionalSpecialtyDTO } from '@/services/types';
import type { UnboxingSnapshot } from '@animation/index';
import { BronzeDrumArtifact } from './BronzeDrumArtifact';
import { BirdsAndPetalsLayer } from './BirdsAndPetalsLayer';
import { InteractiveGiftShowcase } from './InteractiveGiftShowcase';
import { SwayingBlossomBranch } from './SwayingBlossomBranch';
import { PalaceLanternRig } from './PalaceLanternRig';
import { DragonMobileCanvas } from './DragonMobileCanvas';
import { PhoenixMobileCanvas } from './PhoenixMobileCanvas';
import { HeroLandscapeStatic } from './HeroLandscapeStatic';

// Code-split single shared Three.js WebGL stage (Pass 0 Landscape + Pass 1 Dragon + Pass 2 Phoenix)
const HeroCreatureStage = lazy(() =>
  import('./HeroCreatureStage').then((m) => ({ default: m.HeroCreatureStage })),
);

interface HeroSceneProps {
  edition: GiftEditionDTO;
  specialties: RegionalSpecialtyDTO[];
  unboxing: UnboxingSnapshot;
  isOpen: boolean;
  isMotionActive: boolean;
  quality: QualityLevel;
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
  if (!parallaxRef.current) parallaxRef.current = new ParallaxController();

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
  const peachBotPxRef = useRef<HTMLDivElement>(null);
  const peachBotMainRef = useRef<HTMLDivElement>(null);
  const peachBotTwigRef = useRef<HTMLDivElement>(null);

  const apricotTopPxRef = useRef<HTMLDivElement>(null);
  const apricotTopMainRef = useRef<HTMLDivElement>(null);
  const apricotTopTwigRef = useRef<HTMLDivElement>(null);
  const apricotTopClusterRef = useRef<HTMLDivElement>(null);
  const apricotBotPxRef = useRef<HTMLDivElement>(null);
  const apricotBotMainRef = useRef<HTMLDivElement>(null);
  const apricotBotTwigRef = useRef<HTMLDivElement>(null);

  // Articulated palace lantern refs
  const leftLanternPxRef = useRef<HTMLDivElement>(null);
  const leftLanternSwingRef = useRef<HTMLDivElement>(null);
  const leftLanternTasselRef = useRef<HTMLDivElement>(null);
  const leftLanternGlowRef = useRef<HTMLDivElement>(null);
  const rightLanternPxRef = useRef<HTMLDivElement>(null);
  const rightLanternSwingRef = useRef<HTMLDivElement>(null);
  const rightLanternTasselRef = useRef<HTMLDivElement>(null);
  const rightLanternGlowRef = useRef<HTMLDivElement>(null);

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
  const handleToggleAnchorDebug = useCallback((enabled: boolean) => {
    setAnchorDebugVisible(enabled);
  }, []);

  // Cache hero bounding rect via ResizeObserver + passive scroll (ZERO getBoundingClientRect per pointermove!)
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const measure = () => {
      const rect = hero.getBoundingClientRect();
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
      const offsets = parallax.update(
        ctx.pointer,
        ctx.heroExitProgress,
        ctx.config.parallax.mouseEnabled,
        ctx.config.parallax.scrollEnabled,
        ctx.config.parallax.intensity,
        ctx.dtSec || 0.016,
        ctx.config.parallax.dampingK,
      );
      const env = evaluateBotanicalAndLanternPose(ctx, ctx.config.lighting.windMultiplier);
      const { layers, lighting } = ctx.config;

      if (skyRaysRef.current) {
        const op = lighting.enabled ? Math.min(0.22, env.skyRayOpacity * lighting.skyRaysIntensity * 1.15) : 0;
        skyRaysRef.current.style.opacity = op.toFixed(3);
        skyRaysRef.current.style.transform = `rotate(${env.skyRayTiltDeg.toFixed(2)}deg)`;
      }

      if (giftWrapRef.current) {
        const o = offsets.giftBox;
        giftWrapRef.current.style.transform = `translate3d(${(o.mouseX * 0.65).toFixed(2)}px, ${(o.mouseY * 0.55 + o.scrollY * 0.25).toFixed(2)}px, 0)`;
      }

      if (cloudLeftRef.current) {
        const o = offsets.foregroundClouds;
        const exitSlide = ctx.heroExitProgress * -44;
        cloudLeftRef.current.style.opacity = layers.clouds ? '0.92' : '0';
        cloudLeftRef.current.style.transform = `translate3d(${(o.mouseX * 0.7 + exitSlide).toFixed(2)}px, ${(o.mouseY * 0.5 + env.productCloudBobY).toFixed(2)}px, 0)`;
      }
      if (cloudRightRef.current) {
        const o = offsets.foregroundClouds;
        const exitSlide = ctx.heroExitProgress * 44;
        cloudRightRef.current.style.opacity = layers.clouds ? '0.92' : '0';
        cloudRightRef.current.style.transform = `translate3d(${(o.mouseX * 0.7 + exitSlide).toFixed(2)}px, ${(o.mouseY * 0.5 - env.productCloudBobY * 0.85).toFixed(2)}px, 0) scaleX(-1)`;
      }

      const bOff = offsets.foregroundBlossoms;
      const showBlos = layers.blossoms ? '1' : '0';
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
      if (leftLanternGlowRef.current) leftLanternGlowRef.current.style.opacity = (0.78 * env.leftLanternGlow * spillBase).toFixed(3);

      if (leftSpillRef.current) {
        const swingPx = -Math.sin((env.leftLanternSwingDeg * Math.PI) / 180) * 115;
        leftSpillRef.current.style.transform = `translate3d(${(lOff.mouseX * 0.75 + swingPx).toFixed(2)}px, ${(lOff.mouseY * 0.75).toFixed(2)}px, 0)`;
        leftSpillRef.current.style.opacity = Math.min(0.42, 0.26 * env.leftLanternGlow * spillBase).toFixed(3);
      }

      if (rightLanternPxRef.current) {
        rightLanternPxRef.current.style.opacity = showLan;
        rightLanternPxRef.current.style.transform = `translate3d(${lOff.mouseX}px, ${(lOff.mouseY + lOff.scrollY * 0.3).toFixed(2)}px, 0)`;
      }
      if (rightLanternSwingRef.current) rightLanternSwingRef.current.style.transform = `rotate(${env.rightLanternSwingDeg.toFixed(2)}deg)`;
      if (rightLanternTasselRef.current) rightLanternTasselRef.current.style.transform = `rotate(${env.rightTasselDelayDeg.toFixed(2)}deg)`;
      if (rightLanternGlowRef.current) rightLanternGlowRef.current.style.opacity = (0.78 * env.rightLanternGlow * spillBase).toFixed(3);

      if (rightSpillRef.current) {
        const swingPx = -Math.sin((env.rightLanternSwingDeg * Math.PI) / 180) * 115;
        rightSpillRef.current.style.transform = `translate3d(${(lOff.mouseX * 0.75 + swingPx).toFixed(2)}px, ${(lOff.mouseY * 0.75).toFixed(2)}px, 0)`;
        rightSpillRef.current.style.opacity = Math.min(0.36, 0.22 * env.rightLanternGlow * spillBase).toFixed(3);
      }

      if (reunionArcRef.current) {
        const glow = Math.min(
          0.9,
          (ctx.timeline.reunionIntensity * 0.62 + ctx.timeline.blessingIntensity * 0.8) * lighting.bloomIntensity,
        );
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

  const landscapeMode = isDesktopStage && isLandscapeGpuActive && !isCreatureStaticFallback ? 'webgl-3d' : 'static-fallback';
  const dragonMode = isDesktopStage && isDragonGpuActive && !isCreatureStaticFallback ? 'webgl-mesh' : 'static-poster';
  const phoenixMode = isDesktopStage && isPhoenixGpuActive && !isCreatureStaticFallback ? 'webgl-mesh' : 'static-poster';
  const goatMode = isDesktopStage && isGoatGpuActive && !isCreatureStaticFallback ? 'webgl-mesh' : 'static-poster';

  const staticGoatStyle: React.CSSProperties | undefined = (() => {
    if (!resolvedAnchors) return undefined;
    const sw = resolvedAnchors.stageWidth;
    const sh = resolvedAnchors.stageHeight;
    const gw = Math.min(224, Math.max(126, sw * GOAT_LEFT_CALIBRATION.stageWidthFrac));
    const gh = gw * (GOAT_LEFT_CALIBRATION.nativeHeight / GOAT_LEFT_CALIBRATION.nativeWidth);
    const left = Math.min(sw - gw - 16, Math.max(sw * 0.68, resolvedAnchors.points.goatGround.cssX - gw * GOAT_LEFT_CALIBRATION.stanceCenterNormX));
    const top = Math.min(sh - gh - 6, resolvedAnchors.points.goatGround.cssY - gh * GOAT_LEFT_CALIBRATION.groundLineNormY);
    return { left: `${left.toFixed(1)}px`, top: `${top.toFixed(1)}px`, width: `${gw.toFixed(1)}px`, height: `${gh.toFixed(1)}px` };
  })();

  return (
    <section
      id="top"
      ref={heroRef}
      onPointerMove={handleHeroPointerMove}
      onPointerLeave={handleHeroPointerLeave}
      data-hero-stage="concept-16"
      data-landscape-mode={landscapeMode}
      data-dragon-mode={dragonMode}
      data-phoenix-mode={phoenixMode}
      data-goat-mode={goatMode}
      className="relative min-h-[100svh] w-full overflow-x-clip bg-[#2b0508] pb-14 pt-20 lg:h-[min(100svh,900px)] lg:min-h-[720px] lg:overflow-hidden lg:pb-0 lg:pt-[76px]"
      aria-label="Lộc Xuân Đinh Mùi 2027 - Bộ Sưu Tập Quà Tết"
    >
      {/* LAYER 1 (z-1): Same-Scene Derived Static Vietnamese River Landscape (FCP + static/mobile/context-loss fallback) */}
      <div className="pointer-events-none absolute inset-0 z-[1] hidden lg:block" aria-hidden="true">
        <HeroLandscapeStatic visible={landscapeLayerVisible && !isLandscapeGpuActive} />
      </div>

      {/* Mobile Portrait Hero Background Gradient (clean atmospheric crimson above portrait valley stage) */}
      <div
        className="pointer-events-none absolute inset-0 z-[1] lg:hidden"
        style={{
          background:
            'linear-gradient(180deg, #3c070b 0%, #500b10 42%, #2f0609 100%)',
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
            <HeroCreatureStage
              isStaticFallback={isCreatureStaticFallback}
              onLandscapeGpuActiveChange={handleLandscapeGpuActiveChange}
              onDragonGpuActiveChange={handleDragonGpuActiveChange}
              onPhoenixGpuActiveChange={handlePhoenixGpuActiveChange}
              onGoatGpuActiveChange={handleGoatGpuActiveChange}
              onAnchorsResolved={handleAnchorsResolved}
              onToggleAnchorDebug={handleToggleAnchorDebug}
            />
          </Suspense>
        )}
      </div>

      {/* LAYER 3 (z-3): Left Crimson-Lacquer Readability Gradient (~36–40% left corridor) + Dawn Sun Rays + Lantern Spill */}
      <div
        className="pointer-events-none absolute inset-0 z-[3] hidden lg:block"
        style={{
          background: [
            'linear-gradient(96deg, rgba(46, 5, 8, 0.94) 0%, rgba(68, 8, 12, 0.86) 24%, rgba(74, 10, 14, 0.58) 38%, rgba(72, 12, 14, 0.16) 50%, transparent 62%)',
            'linear-gradient(180deg, rgba(36, 4, 7, 0.72) 0%, transparent 15%, transparent 86%, rgba(28, 4, 6, 0.56) 100%)',
          ].join(', '),
        }}
        aria-hidden="true"
      />

      {/* Restrained Volumetric Dawn Sun Rays radiating from Valley Horizon Sun */}
      <div
        ref={skyRaysRef}
        className="pointer-events-none absolute -inset-x-12 -top-12 bottom-0 z-[4] hidden opacity-[0.11] mix-blend-screen will-change-transform lg:block"
        style={{
          transformOrigin: '62% 28%',
          background:
            'conic-gradient(from 148deg at 62% 28%, transparent 0deg, rgba(255, 232, 166, 0.52) 12deg, transparent 26deg, rgba(255, 214, 126, 0.42) 40deg, transparent 54deg, rgba(255, 232, 166, 0.44) 68deg, transparent 84deg)',
          WebkitMaskImage: 'radial-gradient(ellipse 68% 66% at 62% 28%, black 12%, transparent 72%)',
          maskImage: 'radial-gradient(ellipse 68% 66% at 62% 28%, black 12%, transparent 72%)',
        }}
        aria-hidden="true"
      />

      {/* Dynamic Lantern Warm Light Spill */}
      <div
        ref={leftSpillRef}
        className="pointer-events-none absolute -left-24 top-4 z-[4] hidden h-[400px] w-[400px] rounded-full mix-blend-screen will-change-transform xl:block"
        style={{
          background:
            'radial-gradient(circle at 44% 46%, rgba(255, 198, 102, 0.48) 0%, rgba(255, 136, 52, 0.22) 38%, transparent 76%)',
        }}
        aria-hidden="true"
      />
      <div
        ref={rightSpillRef}
        className="pointer-events-none absolute -right-24 top-2 z-[4] hidden h-[380px] w-[380px] rounded-full mix-blend-screen will-change-transform xl:block"
        style={{
          background:
            'radial-gradient(circle at 56% 46%, rgba(255, 198, 102, 0.44) 0%, rgba(255, 136, 52, 0.18) 38%, transparent 76%)',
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

      {/* LAYER 6 (z-6): Static Fallback Posters for Dragon & Phoenix ONLY when WebGL mesh pass is inactive/static */}
      <div className="pointer-events-none absolute inset-0 z-[6] hidden lg:block" aria-hidden="true">
        {isDesktopStage && dragonLayerVisible && (!isDragonGpuActive || isCreatureStaticFallback) && (
          <img
            src={ASSET_REGISTRY.dragon.poster}
            alt=""
            aria-hidden="true"
            data-artwork="dragon-03-fallback"
            className="pointer-events-none absolute left-[36%] top-[8%] w-[34vw] max-w-[560px] select-none object-contain"
            style={Math.abs(dragonScale - 1) > 0.005 ? { transform: `scale(${dragonScale})` } : undefined}
            draggable={false}
            decoding="async"
          />
        )}
        {isDesktopStage && phoenixLayerVisible && (!isPhoenixGpuActive || isCreatureStaticFallback) && (
          <img
            src={ASSET_REGISTRY.phoenix.poster}
            alt=""
            aria-hidden="true"
            data-artwork="phoenix-02-fallback"
            className="pointer-events-none absolute right-[1.8%] top-[12.5%] w-[28.5vw] max-w-[425px] select-none object-contain"
            style={Math.abs(phoenixScale - 1) > 0.005 ? { transform: `scale(${phoenixScale})` } : undefined}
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
                width: '14.5vw',
                maxWidth: '224px',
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

      {/* LAYER 9 (z-9): Swallows, Đông Sơn Lạc Birds, Pooled Petals & Restrained Dawn Sparkles */}
      <div className="pointer-events-none absolute inset-0 z-[9]">
        <BirdsAndPetalsLayer />
      </div>

      {/* LAYER 12 (z-12): Outer Corner Framing Peach/Apricot Blossoms & Articulated Palace Lanterns */}
      <div className="pointer-events-none absolute inset-0 z-[12] overflow-hidden" aria-hidden="true">
        <SwayingBlossomBranch
          src={ASSET_REGISTRY.blossoms.peachTopLeft}
          corner="top-left"
          parallaxRef={peachTopPxRef}
          mainBranchRef={peachTopMainRef}
          twigLayerRef={peachTopTwigRef}
          clusterLayerRef={peachTopClusterRef}
          className="absolute -left-8 top-12 hidden w-[140px] sm:block lg:-left-8 lg:-top-5 lg:w-[205px]"
        />
        <SwayingBlossomBranch
          src={ASSET_REGISTRY.blossoms.peachBottomLeft}
          corner="bottom-left"
          parallaxRef={peachBotPxRef}
          mainBranchRef={peachBotMainRef}
          twigLayerRef={peachBotTwigRef}
          className="absolute -bottom-10 -left-10 hidden w-[165px] lg:block xl:w-[198px]"
        />
        <SwayingBlossomBranch
          src={ASSET_REGISTRY.blossoms.apricotTopRight}
          corner="top-right"
          parallaxRef={apricotTopPxRef}
          mainBranchRef={apricotTopMainRef}
          twigLayerRef={apricotTopTwigRef}
          clusterLayerRef={apricotTopClusterRef}
          className="absolute -right-8 top-12 hidden w-[135px] sm:block lg:-right-8 lg:-top-5 lg:w-[195px]"
        />
        <SwayingBlossomBranch
          src={ASSET_REGISTRY.blossoms.apricotBottomRight}
          corner="bottom-right"
          parallaxRef={apricotBotPxRef}
          mainBranchRef={apricotBotMainRef}
          twigLayerRef={apricotBotTwigRef}
          className="absolute -bottom-12 -right-10 hidden w-[155px] lg:block xl:w-[184px]"
        />

        <PalaceLanternRig
          side="left"
          parallaxRef={leftLanternPxRef}
          swingRef={leftLanternSwingRef}
          tasselRef={leftLanternTasselRef}
          glowRef={leftLanternGlowRef}
          showPlaque
          className="absolute left-1 top-18 hidden w-[72px] xl:left-4 xl:block xl:w-[82px]"
        />
        <PalaceLanternRig
          side="right"
          parallaxRef={rightLanternPxRef}
          swingRef={rightLanternSwingRef}
          tasselRef={rightLanternTasselRef}
          glowRef={rightLanternGlowRef}
          className="absolute right-2 top-16 hidden w-[70px] xl:right-5 xl:block xl:w-[80px]"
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

      {/* LAYER 20 (z-20): ROCK-SOLID CONCEPT 16 CONTENT SAFE ZONE & CENTER-RIGHT GIFT PEDESTAL
          Uses lg:items-start with fixed vertical anchor so opening/closing the gift box produces 0.0px text/CTA shift! */}
      <div className="relative z-20 mx-auto grid h-full w-full max-w-[1380px] grid-cols-1 items-start gap-7 px-5 sm:px-8 lg:grid-cols-12 lg:gap-4 lg:px-14">
        {/* Left Commercial Content Safe Zone (Concept 16 hierarchy, 0px pointer shift, 0px open/close shift) */}
        <div className="relative z-20 flex flex-col items-start pt-3 lg:col-span-5 lg:pt-[clamp(26px,4.5vh,62px)] xl:pl-14">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FFE4A0]/95 sm:text-xs">
            Bộ Sưu Tập Quà Tết · Xuân Đinh Mùi 2027
          </p>

          {/* Concept 16 Gold Calligraphic Hero Headline (Real semantic <h1>, deduplicated LX Hero Brush) */}
          <h1
            data-hero-headline="true"
            className="lx-hero-calligraphy py-1 text-[clamp(3.6rem,6.3vw,5.75rem)] leading-[0.88] tracking-[0.01em]"
          >
            <span className="block whitespace-nowrap">Lộc Xuân</span>
            <span className="block whitespace-nowrap pl-6 sm:pl-10">Đinh Mùi</span>
          </h1>

          {/* Supporting Tagline */}
          <p className="mt-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#FFE8B5] drop-shadow-[0_2px_10px_rgba(20,2,4,0.85)] sm:text-[13.5px]">
            Gói trọn trao tay người thương
          </p>
          <div className="mat-gold-hairline my-3 w-full max-w-[340px] opacity-80" aria-hidden="true" />

          <p className="max-w-[41ch] text-[13.5px] leading-[1.64] text-[#FFF1D6]/92 drop-shadow-[0_2px_12px_rgba(20,2,4,0.75)] sm:text-[14.5px]">
            Hộp quà Tết đan mây sơn son, quai đồng và mặt dây nón lá — tinh tuyển đặc sản ba miền, gửi trọn lời chúc an khang thịnh vượng trong năm mới Đinh Mùi 2027.
          </p>

          {/* Primary Concept 16 CTA Row + Quick Corporate Trigger (all open canonical lazy OrderLetterDialog!) */}
          <div
            data-hero-cta-group="true"
            className="mt-5 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center"
          >
            <a
              href="#bo-suu-tap"
              className="lx-cta-primary mat-imperial-gold inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#350507] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0]"
            >
              <span>Khám Phá Bộ Sưu Tập</span>
              <HeritageIcon.ArrowHeritage size={15} />
            </a>

            <button
              type="button"
              onClick={onOrderPersonal}
              data-hero-order-cta="true"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#E9B84D]/70 bg-[#3F060A]/88 px-6 py-2.5 text-xs font-bold uppercase tracking-[0.12em] text-[#FFE8B5] shadow-[0_8px_22px_rgba(18,2,4,0.65)] transition hover:border-[#FFE4A0] hover:bg-[#6B0C11] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0]"
            >
              <HeritageIcon.ShoppingBag size={15} className="text-[#E9B84D]" />
              <span>Đặt Quà Ngay</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOrderCorporate}
            data-hero-corporate-cta="true"
            className="mt-2.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#E9B84D]/35 bg-[#290406]/72 px-3.5 py-1 text-[11.5px] font-medium text-[#FFE4A0]/92 transition hover:border-[#FFE4A0] hover:bg-[#4F090E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0]"
          >
            <HeritageIcon.CorporateBriefcase size={13} className="text-[#E9B84D]" />
            <span>Quà Doanh Nghiệp · Ưu đãi đến 18%</span>
          </button>

          {/* Concept 16 Compact 4-Pillar Heritage Bar (100% factual catalog metrics, zero invented promises) */}
          <dl className="mt-5 grid w-full max-w-[440px] grid-cols-2 gap-x-3 gap-y-2.5 rounded-2xl border border-[#E9B84D]/28 bg-[#240305]/68 px-3.5 py-3 backdrop-blur-[3px] sm:grid-cols-4">
            <div className="flex flex-col items-start">
              <dt className="flex items-center gap-1 text-[11px] font-semibold text-[#FFE4A0]">
                <HeritageIcon.GiftBox size={13} className="shrink-0 text-[#E9B84D]" />
                <span>4 sắc hộp</span>
              </dt>
              <dd className="mt-0.5 text-[10.5px] leading-tight text-[#FFF1D6]/78">Đan mây sơn son</dd>
            </div>
            <div className="flex flex-col items-start sm:border-l sm:border-[#E9B84D]/22 sm:pl-3">
              <dt className="flex items-center gap-1 text-[11px] font-semibold text-[#FFE4A0]">
                <HeritageIcon.SpecialtyLeaf size={13} className="shrink-0 text-[#E9B84D]" />
                <span>12 đặc sản</span>
              </dt>
              <dd className="mt-0.5 text-[10.5px] leading-tight text-[#FFF1D6]/78">Tinh tuyển ba miền</dd>
            </div>
            <div className="flex flex-col items-start sm:border-l sm:border-[#E9B84D]/22 sm:pl-3">
              <dt className="flex items-center gap-1 text-[11px] font-semibold text-[#FFE4A0]">
                <HeritageIcon.UnboxSparkle size={13} className="shrink-0 text-[#E9B84D]" />
                <span>Ý nghĩa Tết</span>
              </dt>
              <dd className="mt-0.5 text-[10.5px] leading-tight text-[#FFF1D6]/78">Long Phụng · Đinh Mùi</dd>
            </div>
            <div className="flex flex-col items-start sm:border-l sm:border-[#E9B84D]/22 sm:pl-3">
              <dt className="flex items-center gap-1 text-[11px] font-semibold text-[#FFE4A0]">
                <HeritageIcon.CalendarDelivery size={13} className="shrink-0 text-[#E9B84D]" />
                <span>3 đợt giao</span>
              </dt>
              <dd className="mt-0.5 text-[10.5px] leading-tight text-[#FFF1D6]/78">Trước 23 tháng Chạp</dd>
            </div>
          </dl>

          {/* Subtle Master Choreography Status & Quality Control Bar (Desktop) */}
          <div className="mt-3.5 hidden items-center gap-3 rounded-full border border-[#E9B84D]/24 bg-[#220305]/80 px-3.5 py-1.5 text-[11px] text-[#FFF1D6]/82 lg:inline-flex">
            <span className="inline-block h-2 w-2 rounded-full bg-[#E9B84D]" />
            <span>
              Nhịp xuân: <strong className="font-medium text-[#FFE4A0]">{PHASE_LABELS_VI[activePhase]}</strong>
            </span>
            <span className="text-[#E9B84D]/40">|</span>
            <label className="inline-flex items-center gap-1.5">
              <span>Chất lượng:</span>
              <select
                value={quality}
                onChange={(e) => onChangeQuality(e.target.value as QualityLevel)}
                aria-label="Chọn mức chất lượng hiệu ứng"
                className="rounded bg-[#46070B] px-1.5 py-0.5 text-[11px] font-medium text-[#FFE4A0] outline-none"
              >
                <option value="high">Cao</option>
                <option value="balanced">Cân bằng</option>
                <option value="low">Nhẹ</option>
                <option value="static">Tĩnh</option>
              </select>
            </label>
          </div>
        </div>

        {/* Right Scenic Focal Stage: Center-Right Gift Box seated on Antique Bronze Drum Plinth (Concept 16 proportions) */}
        <div className="relative z-20 flex flex-col items-center lg:col-span-7 lg:items-start lg:pl-[5%] lg:pt-[clamp(192px,28vh,252px)]">
          {/* Mobile / Tablet Dedicated Portrait Valley Art Window (lightweight same-scene derived art, no cramped squeeze!) */}
          <div className="relative mb-2 w-full overflow-hidden rounded-3xl border border-[#E9B84D]/28 bg-[#220406] shadow-[0_18px_40px_rgba(12,2,3,0.6)] lg:hidden">
            <div className="relative h-[220px] w-full overflow-hidden">
              <HeroLandscapeStatic visible={landscapeLayerVisible} />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(46, 6, 9, 0.25) 0%, transparent 35%, rgba(34, 4, 6, 0.72) 100%)',
                }}
              />
              {!isDesktopStage && (
                <DragonMobileCanvas
                  isStaticFallback={isCreatureStaticFallback}
                  layerVisible={dragonLayerVisible}
                  scale={dragonScale}
                  className="absolute left-1 top-2 z-10 w-[52%]"
                />
              )}
              {!isDesktopStage && (
                <PhoenixMobileCanvas
                  isStaticFallback={isCreatureStaticFallback}
                  layerVisible={phoenixLayerVisible}
                  scale={phoenixScale}
                  className="absolute right-1 top-3 z-10 w-[45%]"
                />
              )}
              {!isDesktopStage && landscapeLayerVisible && (
                <img
                  src={ZODIAC_ASSETS.goatDinhMuiLeft}
                  alt=""
                  aria-hidden="true"
                  data-artwork="goat-01-mobile"
                  data-facing="screen-left"
                  className="pointer-events-none absolute bottom-[3%] right-[4%] z-[12] w-[24%] max-w-[92px] select-none object-contain drop-shadow-[0_6px_8px_rgba(12,6,4,0.65)]"
                  draggable={false}
                  decoding="async"
                />
              )}
            </div>
          </div>

          {/* Gift Box seated on Antique Đông Sơn Bronze Drum Plinth (Concept 16 center-right balance) */}
          <div
            ref={giftWrapRef}
            data-hero-gift-pedestal="true"
            className="relative -mt-14 w-full max-w-[390px] will-change-transform lg:mt-0 lg:max-w-[400px]"
          >
            <InteractiveGiftShowcase
              edition={edition}
              specialties={specialties}
              unboxing={unboxing}
              isOpen={isOpen}
              isMotionActive={isMotionActive}
              enable3DModel={quality !== 'static'}
              pedestal={
                <div className="relative w-full">
                  <BronzeDrumArtifact unboxingIntensity={unboxing.openProgress} className="w-full" />
                  <img
                    ref={cloudLeftRef}
                    src={ATMOSPHERE_ASSETS.cloudAuspiciousLarge}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-3 -left-14 z-[14] w-[46%] max-w-[186px] opacity-94 drop-shadow-[0_12px_22px_rgba(20,2,4,0.42)] will-change-transform"
                    draggable={false}
                  />
                  <img
                    ref={cloudRightRef}
                    src={ATMOSPHERE_ASSETS.cloudAuspiciousWide}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-2 -right-14 z-[14] w-[44%] max-w-[178px] opacity-94 drop-shadow-[0_12px_22px_rgba(20,2,4,0.42)] will-change-transform"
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
      </div>
    </section>
  );
};
