import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ASSET_REGISTRY } from '@asset/assetRegistry';
import { HeritageIcon } from '@asset/icons/icons';
import {
  evaluateBotanicalAndLanternPose,
  ParallaxController,
  seasonalEngine,
  type MasterPhase,
  type QualityLevel,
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

// Code-split Three.js WebGL creature stage so FCP paints immediately with Cycles posters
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
 * LX-V2.3.0 Cinematic Hero Composition (Chapters 01 / Gates 01–12):
 * Strict Z-layering with separated Parallax & Sway wrappers:
 *   z-1: Ambient lacquer wash + crepuscular spring sky rays + dynamic Lantern Light Spill halos
 *   z-2..4: 3 sculpted Blender Sơn Thủy mountain & Đình Làng parallax plates + atmospheric mist
 *   z-5: Sculpted Blender Đông Sơn Bronze Drum relief plates
 *   z-6: Single shared Three.js WebGL Rigged Dragon & Phoenix stage (or high-craft Cycles posters)
 *   z-7: Sculpted volumetric Auspicious Clouds (cloud occlusion)
 *   z-9: Photoreal Blender Swallow Atlas + Đông Sơn Lạc Birds + Pooled Petals, Dust & Sparkles
 *   z-12: Hierarchical multi-part swaying Peach/Apricot Blossoms + Articulated Palace Lanterns
 *   z-20: Rock-solid Commercial Content Safe Zone (0px shift) + Interactive Gift Showcase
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

  // Layer refs (strictly separated outer parallax wrappers vs inner sway/idle transforms!)
  const bgGlowRef = useRef<HTMLDivElement>(null);
  const skyRaysRef = useRef<HTMLDivElement>(null);
  const leftSpillRef = useRef<HTMLDivElement>(null);
  const rightSpillRef = useRef<HTMLDivElement>(null);

  const mtnFarRef = useRef<HTMLDivElement>(null);
  const mtnMidRef = useRef<HTMLDivElement>(null);
  const mtnForeRef = useRef<HTMLDivElement>(null);
  const mistRef = useRef<HTMLDivElement>(null);

  const drumWrapRef = useRef<HTMLDivElement>(null);
  const creaturesWrapRef = useRef<HTMLDivElement>(null);
  const giftWrapRef = useRef<HTMLDivElement>(null);
  const cloudBackRef = useRef<HTMLImageElement>(null);
  const cloudLeftRef = useRef<HTMLImageElement>(null);
  const cloudRightRef = useRef<HTMLImageElement>(null);
  const reunionArcRef = useRef<HTMLDivElement>(null);

  // Hierarchical multi-part blossom refs (outer parallax + main branch + twig + cluster)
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
  const [isDragonGpuActive, setIsDragonGpuActive] = useState<boolean>(false);
  const [isPhoenixGpuActive, setIsPhoenixGpuActive] = useState<boolean>(false);

  const isCreatureStaticFallback = quality === 'static' || !isMotionActive;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => {
      const desktop = mq.matches;
      setIsDesktopStage(desktop);
      if (!desktop) {
        setIsDragonGpuActive(false);
        setIsPhoenixGpuActive(false);
      }
    };
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Subscribe to config directly so layer visibility & scale react immediately even when engine is paused/static
  useEffect(() => {
    return seasonalEngine.subscribeConfig((cfg) => {
      setDragonLayerVisible((prev) => (prev === cfg.layers.dragon ? prev : cfg.layers.dragon));
      setDragonScale((prev) => (Math.abs(prev - cfg.dragon.scale) < 0.001 ? prev : cfg.dragon.scale));
      setPhoenixLayerVisible((prev) => (prev === cfg.layers.phoenix ? prev : cfg.layers.phoenix));
      setPhoenixScale((prev) => (Math.abs(prev - cfg.phoenix.scale) < 0.001 ? prev : cfg.phoenix.scale));
    });
  }, []);

  useEffect(() => {
    if (isCreatureStaticFallback) {
      setIsDragonGpuActive(false);
      setIsPhoenixGpuActive(false);
    }
  }, [isCreatureStaticFallback]);

  const handleDragonGpuActiveChange = useCallback((active: boolean) => {
    setIsDragonGpuActive(active);
  }, []);

  const handlePhoenixGpuActiveChange = useCallback((active: boolean) => {
    setIsPhoenixGpuActive(active);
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
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(hero);
    window.addEventListener('scroll', measure, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', measure);
    };
  }, []);

  // Unified single-clock frame subscriber driving all parallax, sway, dynamic light spill & atmospheric FX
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

      // 1. Background subtle opposing shift + crepuscular sky rays
      if (bgGlowRef.current) {
        const o = offsets.background;
        bgGlowRef.current.style.transform = `translate3d(${o.mouseX}px, ${o.mouseY}px, 0)`;
      }
      if (skyRaysRef.current) {
        const op = lighting.enabled ? Math.min(0.18, env.skyRayOpacity * lighting.skyRaysIntensity) : 0;
        skyRaysRef.current.style.opacity = op.toFixed(3);
        skyRaysRef.current.style.transform = `rotate(${env.skyRayTiltDeg.toFixed(2)}deg)`;
      }

      // 2. Three separated sculpted Sơn Thủy mountain parallax planes
      if (mtnFarRef.current) {
        const o = offsets.mountainsFar;
        mtnFarRef.current.style.opacity = layers.landscape ? '0.94' : '0';
        mtnFarRef.current.style.transform = `translate3d(${o.mouseX}px, ${(o.mouseY + o.scrollY).toFixed(2)}px, 0)`;
      }
      if (mtnMidRef.current) {
        const o = offsets.mountainsMid;
        mtnMidRef.current.style.opacity = layers.landscape ? '0.97' : '0';
        mtnMidRef.current.style.transform = `translate3d(${o.mouseX}px, ${(o.mouseY + o.scrollY).toFixed(2)}px, 0)`;
      }
      if (mtnForeRef.current) {
        const o = offsets.mountainsFore;
        mtnForeRef.current.style.opacity = layers.landscape ? '1' : '0';
        mtnForeRef.current.style.transform = `translate3d(${o.mouseX}px, ${(o.mouseY + o.scrollY).toFixed(2)}px, 0)`;
      }
      if (mistRef.current) {
        mistRef.current.style.opacity = layers.landscape ? String(lighting.fogOpacity * 0.65) : '0';
      }

      // 3. Bronze Drum, Creatures & Gift Box parallax wrappers
      if (drumWrapRef.current) {
        const o = offsets.bronzeDrum;
        drumWrapRef.current.style.transform = `translate3d(${o.mouseX}px, ${(o.mouseY + o.scrollY).toFixed(2)}px, 0)`;
      }
      if (creaturesWrapRef.current) {
        const o = offsets.dragon;
        creaturesWrapRef.current.style.transform = `translate3d(${o.mouseX}px, ${(o.mouseY + o.scrollY * 0.72).toFixed(2)}px, 0)`;
      }
      if (giftWrapRef.current) {
        const o = offsets.giftBox;
        giftWrapRef.current.style.transform = `translate3d(${o.mouseX}px, ${(o.mouseY + o.scrollY * 0.45).toFixed(2)}px, 0)`;
      }

      // 4. Sculpted volumetric clouds (drift + Hero scroll exit parting)
      if (cloudBackRef.current) {
        const o = offsets.distantClouds;
        cloudBackRef.current.style.opacity = layers.clouds ? '0.88' : '0';
        cloudBackRef.current.style.transform = `translate3d(${(o.mouseX + env.distantCloudDriftX).toFixed(2)}px, ${(o.mouseY + o.scrollY).toFixed(2)}px, 0)`;
      }
      if (cloudLeftRef.current) {
        const o = offsets.foregroundClouds;
        const exitSlide = ctx.heroExitProgress * -52;
        cloudLeftRef.current.style.opacity = layers.clouds ? '0.95' : '0';
        cloudLeftRef.current.style.transform = `translate3d(${(o.mouseX + exitSlide).toFixed(2)}px, ${(o.mouseY + env.productCloudBobY).toFixed(2)}px, 0)`;
      }
      if (cloudRightRef.current) {
        const o = offsets.foregroundClouds;
        const exitSlide = ctx.heroExitProgress * 52;
        cloudRightRef.current.style.opacity = layers.clouds ? '0.95' : '0';
        cloudRightRef.current.style.transform = `translate3d(${(o.mouseX + exitSlide).toFixed(2)}px, ${(o.mouseY - env.productCloudBobY * 0.85).toFixed(2)}px, 0) scaleX(-1)`;
      }

      // 5. Hierarchical multi-part blossom branches (outer parallax NEVER overwritten by inner sway!)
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

      // 6. Articulated Palace Lanterns + REAL Coordinate-Tracked Background Light Spill!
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

      // Left Lantern Light Spill moves physically in X with sin(swingDeg) * cordLength + parallax offset!
      if (leftSpillRef.current) {
        const swingPx = -Math.sin((env.leftLanternSwingDeg * Math.PI) / 180) * 115;
        leftSpillRef.current.style.transform = `translate3d(${(lOff.mouseX * 0.75 + swingPx).toFixed(2)}px, ${(lOff.mouseY * 0.75).toFixed(2)}px, 0)`;
        leftSpillRef.current.style.opacity = Math.min(0.45, 0.28 * env.leftLanternGlow * spillBase).toFixed(3);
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
        rightSpillRef.current.style.opacity = Math.min(0.45, 0.28 * env.rightLanternGlow * spillBase).toFixed(3);
      }

      if (reunionArcRef.current) {
        const glow = Math.min(
          0.95,
          (ctx.timeline.reunionIntensity * 0.65 + ctx.timeline.blessingIntensity * 0.85) * lighting.bloomIntensity,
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

  return (
    <section
      id="top"
      ref={heroRef}
      onPointerMove={handleHeroPointerMove}
      onPointerLeave={handleHeroPointerLeave}
      className="mat-lacquer-red relative min-h-[100svh] w-full overflow-x-clip pb-16 pt-22 lg:flex lg:min-h-[840px] lg:items-center lg:pb-24 lg:pt-24"
      aria-label="Lộc Xuân 2027 - Long Phụng Sum Vầy"
    >
      {/* LAYER 1: Ambient Lacquer Lighting + Restrained Spring Sky Rays + Dynamic Lantern Light Spill */}
      <div
        ref={bgGlowRef}
        className="pointer-events-none absolute -inset-4 z-[1] will-change-transform"
        style={{
          background:
            'radial-gradient(ellipse 52% 58% at 72% 48%, rgba(255, 212, 118, 0.22) 0%, rgba(165, 21, 25, 0.22) 44%, transparent 74%)',
        }}
        aria-hidden="true"
      />

      {/* Restrained Volumetric Sun Sky Rays through Courtyard Haze (full-bleed radially masked, zero edge seam!) */}
      <div
        ref={skyRaysRef}
        className="pointer-events-none absolute -inset-x-12 -top-20 bottom-0 z-[1] opacity-[0.07] mix-blend-screen will-change-transform"
        style={{
          transformOrigin: '68% 0%',
          background:
            'conic-gradient(from 154deg at 68% 0%, transparent 0deg, rgba(255, 228, 160, 0.55) 14deg, transparent 28deg, rgba(255, 210, 120, 0.42) 42deg, transparent 58deg, rgba(255, 228, 160, 0.48) 70deg, transparent 86deg)',
          WebkitMaskImage: 'radial-gradient(ellipse 74% 72% at 68% 6%, black 16%, transparent 74%)',
          maskImage: 'radial-gradient(ellipse 74% 72% at 68% 6%, black 16%, transparent 74%)',
        }}
        aria-hidden="true"
      />

      {/* Dynamic Left Lantern Warm Light Spill casting onto Crimson Lacquer Wall & Peach Blossoms */}
      <div
        ref={leftSpillRef}
        className="pointer-events-none absolute -left-24 top-4 z-[2] hidden h-[440px] w-[440px] rounded-full mix-blend-screen will-change-transform xl:block"
        style={{
          background:
            'radial-gradient(circle at 44% 46%, rgba(255, 198, 102, 0.55) 0%, rgba(255, 136, 52, 0.24) 38%, rgba(212, 54, 24, 0.06) 66%, transparent 78%)',
        }}
        aria-hidden="true"
      />

      {/* Dynamic Right Lantern Warm Light Spill casting onto Crimson Wall, Apricot Blossoms & Phoenix Edge */}
      <div
        ref={rightSpillRef}
        className="pointer-events-none absolute -right-24 top-2 z-[2] hidden h-[440px] w-[440px] rounded-full mix-blend-screen will-change-transform xl:block"
        style={{
          background:
            'radial-gradient(circle at 56% 46%, rgba(255, 198, 102, 0.55) 0%, rgba(255, 136, 52, 0.24) 38%, rgba(212, 54, 24, 0.06) 66%, transparent 78%)',
        }}
        aria-hidden="true"
      />

      {/* LAYER 2–4: 3 Separated Sculpted Blender Sơn Thủy Mountains & Glowing Đình Làng Parallax Layers */}
      <div
        ref={mtnFarRef}
        className="pointer-events-none absolute -inset-x-6 bottom-0 z-[2] h-[38%] min-h-[230px] will-change-transform"
        aria-hidden="true"
      >
        <img
          src={ASSET_REGISTRY.environment.mountainFar}
          alt=""
          className="h-full w-full object-cover object-bottom"
          draggable={false}
        />
      </div>
      <div
        ref={mistRef}
        className="pointer-events-none absolute inset-x-0 bottom-[10%] z-[2] h-[24%]"
        style={{
          background:
            'linear-gradient(to top, rgba(64, 10, 12, 0.42) 0%, rgba(233, 184, 77, 0.09) 48%, transparent 100%)',
        }}
        aria-hidden="true"
      />
      <div
        ref={mtnMidRef}
        className="pointer-events-none absolute -inset-x-6 bottom-0 z-[3] h-[36%] min-h-[220px] will-change-transform"
        aria-hidden="true"
      >
        <img
          src={ASSET_REGISTRY.environment.mountainMidPavilion}
          alt=""
          className="h-full w-full object-cover object-bottom"
          draggable={false}
        />
      </div>
      <div
        ref={mtnForeRef}
        className="pointer-events-none absolute -inset-x-6 bottom-0 z-[4] h-[32%] min-h-[190px] will-change-transform"
        aria-hidden="true"
      >
        <img
          src={ASSET_REGISTRY.environment.mountainFore}
          alt=""
          className="h-full w-full object-cover object-bottom"
          draggable={false}
        />
      </div>

      {/* LAYER 7: Sculpted Volumetric Auspicious Cloud at Dragon's Coil (Cloud Occlusion Layer) */}
      <img
        ref={cloudBackRef}
        src={ASSET_REGISTRY.environment.auspiciousCloud}
        alt=""
        className="pointer-events-none absolute left-[41%] top-[30%] z-[7] hidden w-[210px] opacity-90 drop-shadow-[0_12px_24px_rgba(20,2,4,0.52)] lg:block will-change-transform"
        draggable={false}
        aria-hidden="true"
      />

      {/* LAYER 5–6 (DESKTOP CINEMATIC STAGE): Reunion Glow + Single-Context 2.5D Dragon & Phoenix */}
      <div className="pointer-events-none absolute inset-0 z-[5] hidden lg:block" aria-hidden="true">
        {/* Soft Dawn Imperial Halo behind Gift Box & Creatures (drum plinth now grounded beneath Gift Box per Concept 16!) */}
        <div
          ref={drumWrapRef}
          className="pointer-events-none absolute left-[51%] top-[14%] aspect-square w-[38vw] max-w-[540px] rounded-full will-change-transform"
          style={{
            background:
              'radial-gradient(circle at center, rgba(255, 224, 148, 0.22) 0%, rgba(233, 184, 77, 0.10) 42%, transparent 72%)',
          }}
        />

        {/* Reunion & Blessing Convergence Arc above Gift Box */}
        <div
          ref={reunionArcRef}
          className="pointer-events-none absolute left-[56%] top-[18%] h-[28%] w-[32%] rounded-full opacity-0 transition-opacity duration-700"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(255, 228, 160, 0.36) 0%, rgba(233, 184, 77, 0.10) 52%, transparent 74%)',
          }}
        />

        {/* Shared single-context WebGL stage (Pass 1: Dragon 2.5D organic mesh, Pass 2: Phoenix 2.5D articulated wings) */}
        <div
          ref={creaturesWrapRef}
          className="absolute inset-0 z-[6] will-change-transform"
          data-dragon-mode={isDesktopStage && isDragonGpuActive && !isCreatureStaticFallback ? 'webgl-mesh' : 'static-poster'}
          data-phoenix-mode={isDesktopStage && isPhoenixGpuActive && !isCreatureStaticFallback ? 'webgl-mesh' : 'static-poster'}
        >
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
          {isDesktopStage && (
            <Suspense fallback={null}>
              <HeroCreatureStage
                isStaticFallback={isCreatureStaticFallback}
                onDragonGpuActiveChange={handleDragonGpuActiveChange}
                onPhoenixGpuActiveChange={handlePhoenixGpuActiveChange}
              />
            </Suspense>
          )}
        </div>
      </div>

      {/* LAYER 9–11: Photoreal Blender Swallow Atlas + Đông Sơn Lạc Birds + Pooled Petals, Dust & Sparkles */}
      <div className="pointer-events-none absolute inset-0 z-[9]">
        <BirdsAndPetalsLayer />
      </div>

      {/* LAYER 12: Hierarchical Multi-Part Swaying Blossoms & Articulated Palace Lanterns */}
      <div className="pointer-events-none absolute inset-0 z-[12] overflow-hidden" aria-hidden="true">
        <SwayingBlossomBranch
          src={ASSET_REGISTRY.blossoms.peachTopLeft}
          corner="top-left"
          parallaxRef={peachTopPxRef}
          mainBranchRef={peachTopMainRef}
          twigLayerRef={peachTopTwigRef}
          clusterLayerRef={peachTopClusterRef}
          className="absolute -left-8 top-12 hidden w-[145px] sm:block lg:-left-8 lg:-top-6 lg:w-[215px]"
        />
        <SwayingBlossomBranch
          src={ASSET_REGISTRY.blossoms.peachBottomLeft}
          corner="bottom-left"
          parallaxRef={peachBotPxRef}
          mainBranchRef={peachBotMainRef}
          twigLayerRef={peachBotTwigRef}
          className="absolute -bottom-10 -left-10 hidden w-[170px] lg:block xl:w-[205px]"
        />
        <SwayingBlossomBranch
          src={ASSET_REGISTRY.blossoms.apricotTopRight}
          corner="top-right"
          parallaxRef={apricotTopPxRef}
          mainBranchRef={apricotTopMainRef}
          twigLayerRef={apricotTopTwigRef}
          clusterLayerRef={apricotTopClusterRef}
          className="absolute -right-8 top-12 hidden w-[145px] sm:block lg:-right-8 lg:-top-6 lg:w-[215px]"
        />
        <SwayingBlossomBranch
          src={ASSET_REGISTRY.blossoms.apricotBottomRight}
          corner="bottom-right"
          parallaxRef={apricotBotPxRef}
          mainBranchRef={apricotBotMainRef}
          twigLayerRef={apricotBotTwigRef}
          className="absolute -bottom-12 -right-10 hidden w-[165px] lg:block xl:w-[200px]"
        />

        {/* Sculpted Blender Articulated Left & Right Palace Lanterns */}
        <PalaceLanternRig
          side="left"
          parallaxRef={leftLanternPxRef}
          swingRef={leftLanternSwingRef}
          tasselRef={leftLanternTasselRef}
          glowRef={leftLanternGlowRef}
          showPlaque
          className="absolute left-1 top-18 hidden w-[74px] xl:left-4 xl:block xl:w-[86px]"
        />
        <PalaceLanternRig
          side="right"
          parallaxRef={rightLanternPxRef}
          swingRef={rightLanternSwingRef}
          tasselRef={rightLanternTasselRef}
          glowRef={rightLanternGlowRef}
          className="absolute right-2 top-16 hidden w-[74px] xl:right-5 xl:block xl:w-[86px]"
        />
      </div>

      {/* LAYER 20: ROCK-SOLID COMMERCIAL CONTENT SAFE ZONE & PRODUCT SAFE ZONE */}
      <div className="relative z-20 mx-auto grid w-full max-w-[1360px] grid-cols-1 items-center gap-8 px-5 sm:px-8 lg:grid-cols-12 lg:gap-6 lg:px-14">
        {/* Left Commercial Content Safe Zone (0px pointer shift, strictly protected from decor!) */}
        <div className="relative z-20 flex flex-col items-start lg:col-span-5 xl:pl-14">
          <div className="mb-2.5 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FFE4A0] sm:text-xs">
            <span>Bộ Sưu Tập Quà Tết · Xuân Đinh Mùi 2027</span>
          </div>
          <HeritageIcon.LotusDivider size={18} className="mb-4 text-[#E9B84D]" />

          <h1
            className="text-[clamp(2.35rem,4.55vw,4.15rem)] font-semibold leading-[1.08] tracking-[-0.015em] text-[#FFF1D6] drop-shadow-[0_6px_26px_rgba(24,3,5,0.65)]"
            style={{ fontFamily: 'var(--lx-font-display)' }}
          >
            <span className="block whitespace-nowrap">Gói trọn</span>
            <span className="block whitespace-nowrap pl-6 text-[#FFE4A0] sm:pl-12">trao tay</span>
            <span className="block whitespace-nowrap">người thương</span>
          </h1>

          <p className="mt-5 max-w-[44ch] text-sm leading-[1.68] text-[#FFF1D6]/88 sm:text-base">
            Hộp quà Tết đan mây sơn son, quai đồng, nơ lụa họa tiết và mặt dây nón lá. Mỗi hộp là một lời chúc an khang gửi gia đình, đối tác và những người bạn quý trong ngày đầu năm mới.
          </p>

          <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center lg:mt-7">
            <a
              href="#bo-suu-tap"
              className="lx-cta-primary mat-imperial-gold inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-7 py-3 text-xs font-bold uppercase tracking-[0.12em] text-[#350507] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0]"
            >
              <span>Xem Bộ Sưu Tập</span>
              <HeritageIcon.ArrowHeritage size={16} />
            </a>

            <button
              type="button"
              onClick={onOrderCorporate}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#E9B84D]/55 bg-[#46070B]/75 px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#FFF1D6] transition hover:border-[#FFE4A0] hover:bg-[#6B0C11] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFE4A0]"
            >
              <HeritageIcon.CorporateBriefcase size={16} className="text-[#E9B84D]" />
              <span>Quà Doanh Nghiệp</span>
            </button>
          </div>

          <dl className="mt-8 grid w-full max-w-[460px] grid-cols-3 gap-4 border-t border-[#E9B84D]/25 pt-5 lg:mt-9">
            <div>
              <dt className="flex items-center gap-1.5 text-xs text-[#FFF1D6]/75">
                <HeritageIcon.GiftBox size={14} className="shrink-0 text-[#E9B84D]" />
                <span>sắc hộp quà</span>
              </dt>
              <dd className="mt-1 text-2xl font-semibold text-[#FFF1D6] sm:text-3xl" style={{ fontFamily: 'var(--lx-font-display)' }}>
                4
              </dd>
            </div>
            <div className="border-l border-[#E9B84D]/22 pl-4">
              <dt className="flex items-center gap-1.5 text-xs text-[#FFF1D6]/75">
                <HeritageIcon.SpecialtyLeaf size={14} className="shrink-0 text-[#E9B84D]" />
                <span>đặc sản ba miền</span>
              </dt>
              <dd className="mt-1 text-2xl font-semibold text-[#FFF1D6] sm:text-3xl" style={{ fontFamily: 'var(--lx-font-display)' }}>
                12
              </dd>
            </div>
            <div className="border-l border-[#E9B84D]/22 pl-4">
              <dt className="flex items-center gap-1.5 text-xs text-[#FFF1D6]/75">
                <HeritageIcon.CalendarDelivery size={14} className="shrink-0 text-[#E9B84D]" />
                <span>tháng Chạp · giao cuối</span>
              </dt>
              <dd className="mt-1 text-2xl font-semibold text-[#FFF1D6] sm:text-3xl" style={{ fontFamily: 'var(--lx-font-display)' }}>
                23
              </dd>
            </div>
          </dl>

          {/* Subtle Master Choreography Status & Quality Control Bar (Desktop) */}
          <div className="mt-6 hidden items-center gap-3 rounded-full border border-[#E9B84D]/22 bg-[#250305]/78 px-3.5 py-1.5 text-[11px] text-[#FFF1D6]/78 lg:inline-flex">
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

        {/* Right Product Safe Zone (Desktop focal stage; Mobile dedicated artwork crest below copy!) */}
        <div className="relative z-20 flex flex-col items-center lg:col-span-7 lg:pt-8">
          {/* Mobile / Tablet Dedicated Heritage Crest (Dragon & Phoenix flanking Dawn Glow above Gift Box & Bronze Plinth) */}
          <div className="relative -mb-4 flex h-[138px] w-full max-w-[360px] items-center justify-center lg:hidden">
            <div
              className="pointer-events-none h-[128px] w-[220px] rounded-full opacity-75"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(255, 224, 148, 0.28) 0%, rgba(233, 184, 77, 0.10) 52%, transparent 75%)',
              }}
            />
            {!isDesktopStage && (
              <DragonMobileCanvas
                isStaticFallback={isCreatureStaticFallback}
                layerVisible={dragonLayerVisible}
                scale={dragonScale}
                className="absolute -left-2 top-1 z-10 w-[52%]"
              />
            )}
            {!isDesktopStage && (
              <PhoenixMobileCanvas
                isStaticFallback={isCreatureStaticFallback}
                layerVisible={phoenixLayerVisible}
                scale={phoenixScale}
                className="absolute -right-2 top-2 z-10 w-[46%]"
              />
            )}
          </div>

          {/* Gift Box seated on Antique Đông Sơn Bronze Drum Plinth (Concept 16) + Grounded Volumetric Clouds */}
          <div ref={giftWrapRef} className="relative w-full max-w-[476px] will-change-transform lg:mt-4">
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
                    src={ASSET_REGISTRY.environment.auspiciousCloud}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-3 -left-14 z-[14] w-[44%] max-w-[195px] opacity-90 drop-shadow-[0_14px_24px_rgba(20,2,4,0.48)] will-change-transform"
                    draggable={false}
                  />
                  <img
                    ref={cloudRightRef}
                    src={ASSET_REGISTRY.environment.auspiciousCloud}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-3 -right-14 z-[14] w-[42%] max-w-[185px] opacity-90 drop-shadow-[0_14px_24px_rgba(20,2,4,0.48)] will-change-transform"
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
