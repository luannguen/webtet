import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { VietnameseDragonLayer } from './VietnameseDragonLayer';
import { PhoenixDanceLayer } from './PhoenixDanceLayer';
import { BirdsAndPetalsLayer } from './BirdsAndPetalsLayer';
import { InteractiveGiftShowcase } from './InteractiveGiftShowcase';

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
 * Chapter 01 — Hero Cinematic Composition (§7, §10, §16, §17, §19, §36).
 * Strictly layers background -> landscape -> distant clouds -> Lạc birds -> Bronze Drum ->
 * Dragon & Phoenix -> midground clouds -> Gift Box -> Swallows/Petals -> Blossoms/Lanterns ->
 * Commercial Content Safe Zone (z-20).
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
  const parallaxRef = useRef<ParallaxController | null>(null);
  if (!parallaxRef.current) parallaxRef.current = new ParallaxController();

  // Direct DOM refs for 60 FPS zero-rerender multilayer parallax & environmental sway
  const landscapeRef = useRef<HTMLDivElement>(null);
  const drumWrapRef = useRef<HTMLDivElement>(null);
  const creaturesWrapRef = useRef<HTMLDivElement>(null);
  const giftWrapRef = useRef<HTMLDivElement>(null);
  const cloudBackRef = useRef<HTMLImageElement>(null);
  const cloudLeftRef = useRef<HTMLImageElement>(null);
  const cloudRightRef = useRef<HTMLImageElement>(null);
  const peachTopRef = useRef<HTMLImageElement>(null);
  const peachBotRef = useRef<HTMLImageElement>(null);
  const apricotTopRef = useRef<HTMLImageElement>(null);
  const apricotBotRef = useRef<HTMLImageElement>(null);
  const leftLanternRef = useRef<HTMLDivElement>(null);
  const rightLanternRef = useRef<HTMLDivElement>(null);
  const reunionArcRef = useRef<HTMLDivElement>(null);

  const [activePhase, setActivePhase] = useState<MasterPhase>('awakening');
  const lastPhaseRef = useRef<MasterPhase>('awakening');

  // Measure Hero exit scroll progress passively (0..1) without hijacking native scroll
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const onScroll = () => {
      const rect = hero.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height * 0.92)));
      seasonalEngine.setScrollProgress(progress);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Unified frame subscription driving parallax, clouds, blossoms, lanterns & Reunion glow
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
      );
      const env = evaluateBotanicalAndLanternPose(ctx);

      if (landscapeRef.current) {
        const o = offsets.mountains;
        landscapeRef.current.style.transform = `translate3d(${o.mouseX.toFixed(2)}px, ${(o.mouseY + o.scrollY).toFixed(2)}px, 0)`;
      }
      if (drumWrapRef.current) {
        const o = offsets.bronzeDrum;
        drumWrapRef.current.style.transform = `translate3d(${o.mouseX.toFixed(2)}px, ${(o.mouseY + o.scrollY).toFixed(2)}px, 0)`;
      }
      if (creaturesWrapRef.current) {
        const o = offsets.dragon;
        creaturesWrapRef.current.style.transform = `translate3d(${o.mouseX.toFixed(2)}px, ${(o.mouseY + o.scrollY * 0.7).toFixed(2)}px, 0)`;
      }
      if (giftWrapRef.current) {
        const o = offsets.giftBox;
        giftWrapRef.current.style.transform = `translate3d(${o.mouseX.toFixed(2)}px, ${(o.mouseY + o.scrollY * 0.45).toFixed(2)}px, 0)`;
      }
      if (cloudBackRef.current) {
        const o = offsets.distantClouds;
        cloudBackRef.current.style.transform = `translate3d(${(o.mouseX + env.distantCloudDriftX).toFixed(2)}px, ${(o.mouseY + o.scrollY).toFixed(2)}px, 0)`;
      }
      if (cloudLeftRef.current) {
        const o = offsets.foregroundClouds;
        const exitSlide = ctx.heroExitProgress * -42;
        cloudLeftRef.current.style.transform = `translate3d(${(o.mouseX + exitSlide).toFixed(2)}px, ${(o.mouseY + env.productCloudBobY).toFixed(2)}px, 0)`;
      }
      if (cloudRightRef.current) {
        const o = offsets.foregroundClouds;
        const exitSlide = ctx.heroExitProgress * 42;
        cloudRightRef.current.style.transform = `translate3d(${(o.mouseX + exitSlide).toFixed(2)}px, ${(o.mouseY - env.productCloudBobY * 0.85).toFixed(2)}px, 0)`;
      }
      if (peachTopRef.current) {
        const o = offsets.foregroundBlossoms;
        peachTopRef.current.style.transform = `translate3d(${(o.mouseX * 0.6).toFixed(2)}px, ${(o.mouseY * 0.5).toFixed(2)}px, 0) rotate(${env.peachTopSwayDeg.toFixed(2)}deg)`;
      }
      if (peachBotRef.current) {
        peachBotRef.current.style.transform = `rotate(${env.peachBottomSwayDeg.toFixed(2)}deg)`;
      }
      if (apricotTopRef.current) {
        const o = offsets.foregroundBlossoms;
        apricotTopRef.current.style.transform = `translate3d(${(o.mouseX * 0.6).toFixed(2)}px, ${(o.mouseY * 0.5).toFixed(2)}px, 0) rotate(${env.apricotTopSwayDeg.toFixed(2)}deg)`;
      }
      if (apricotBotRef.current) {
        apricotBotRef.current.style.transform = `rotate(${env.apricotBottomSwayDeg.toFixed(2)}deg)`;
      }
      if (leftLanternRef.current) {
        leftLanternRef.current.style.transform = `rotate(${env.leftLanternSwingDeg.toFixed(2)}deg)`;
      }
      if (rightLanternRef.current) {
        rightLanternRef.current.style.transform = `rotate(${env.rightLanternSwingDeg.toFixed(2)}deg)`;
      }
      if (reunionArcRef.current) {
        const glow = Math.min(1, ctx.timeline.reunionIntensity * 0.75 + ctx.timeline.blessingIntensity * 0.9);
        reunionArcRef.current.style.opacity = glow.toFixed(3);
      }

      if (ctx.timeline.phase !== lastPhaseRef.current) {
        lastPhaseRef.current = ctx.timeline.phase;
        setActivePhase(ctx.timeline.phase);
      }
    });
  }, []);

  const handleHeroPointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = heroRef.current?.getBoundingClientRect() ?? null;
    seasonalEngine.setPointer(e.clientX, e.clientY, rect, true);
  }, []);

  const handleHeroPointerLeave = useCallback(() => {
    const rect = heroRef.current?.getBoundingClientRect() ?? null;
    seasonalEngine.setPointer(0, 0, rect, false);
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
      {/* LAYER 1: Ambient Lacquer Lighting */}
      <div
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(ellipse 52% 58% at 72% 48%, rgba(255, 212, 118, 0.22) 0%, rgba(165, 21, 25, 0.24) 44%, transparent 74%)',
        }}
        aria-hidden="true"
      />

      {/* LAYER 2: Panoramic Sơn Thủy Mountains & Timber Pavilion */}
      <div
        ref={landscapeRef}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-[34%] min-h-[220px] w-full will-change-transform"
        aria-hidden="true"
      >
        <img
          src={ASSET_REGISTRY.environment.heritageLandscape}
          alt=""
          className="h-full w-full object-cover object-bottom opacity-95"
          draggable={false}
        />
      </div>

      {/* LAYER 3: Auspicious Golden Cloud nestled gently at Dragon's coil */}
      <img
        ref={cloudBackRef}
        src={ASSET_REGISTRY.environment.auspiciousCloud}
        alt=""
        className="pointer-events-none absolute left-[40%] top-[28%] z-[7] hidden w-[195px] opacity-80 drop-shadow-[0_10px_22px_rgba(233,184,77,0.28)] lg:block"
        draggable={false}
        aria-hidden="true"
      />

      {/* LAYER 5–6 (DESKTOP CINEMATIC STAGE): Bronze Drum + Dragon + Phoenix + Reunion Arc */}
      <div
        className="pointer-events-none absolute inset-0 z-[5] hidden lg:block"
        aria-hidden="true"
      >
        {/* Bronze Drum positioned behind Gift Box (X: 72%, Y: 52%, W: 40%) */}
        <div
          ref={drumWrapRef}
          className="pointer-events-auto absolute left-[51%] top-[11%] w-[41vw] max-w-[610px] aspect-square will-change-transform"
        >
          <BronzeDrumArtifact unboxingIntensity={unboxing.openProgress} className="h-full w-full" />
        </div>

        {/* Reunion & Blessing Convergence Arc above Gift Box */}
        <div
          ref={reunionArcRef}
          className="pointer-events-none absolute left-[56%] top-[18%] h-[28%] w-[32%] rounded-full opacity-0 transition-opacity duration-700"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(255, 232, 168, 0.42) 0%, rgba(233, 184, 77, 0.12) 52%, transparent 74%)',
          }}
        />

        {/* Dragon & Phoenix Master Choreography Stage */}
        <div ref={creaturesWrapRef} className="absolute inset-0 z-[6] will-change-transform">
          <VietnameseDragonLayer className="absolute inset-0" />
          <PhoenixDanceLayer className="absolute inset-0" />
        </div>
      </div>

      {/* LAYER 9–11: Swallows + Đông Sơn Lạc Birds + Pooled Petals & Golden Dust */}
      <div className="pointer-events-none absolute inset-0 z-[9]">
        <BirdsAndPetalsLayer />
      </div>

      {/* LAYER 12: Foreground Swaying Blossoms (Hoa Đào Left, Hoa Mai Right) & Pendulum Lanterns */}
      <div className="pointer-events-none absolute inset-0 z-[12] overflow-hidden" aria-hidden="true">
        {/* Top-Left Pink Peach Blossoms (kept clear of navbar & eyebrow safe zone) */}
        <img
          ref={peachTopRef}
          src={ASSET_REGISTRY.blossoms.peachTopLeft}
          alt=""
          className="absolute -left-8 top-12 hidden w-[145px] opacity-90 sm:block lg:-left-8 lg:-top-6 lg:w-[205px]"
          style={{ transformOrigin: '0% 0%' }}
          draggable={false}
        />
        {/* Bottom-Left Peach Blossoms (tightly anchored to bottom-left frame corner, never touching stats) */}
        <img
          ref={peachBotRef}
          src={ASSET_REGISTRY.blossoms.peachBottomLeft}
          alt=""
          className="absolute -bottom-10 -left-10 hidden w-[170px] opacity-90 lg:block xl:w-[195px]"
          style={{ transformOrigin: '0% 100%' }}
          draggable={false}
        />
        {/* Top-Right Golden Apricot Blossoms */}
        <img
          ref={apricotTopRef}
          src={ASSET_REGISTRY.blossoms.apricotTopRight}
          alt=""
          className="absolute -right-8 top-12 hidden w-[145px] opacity-90 sm:block lg:-right-8 lg:-top-6 lg:w-[205px]"
          style={{ transformOrigin: '100% 0%' }}
          draggable={false}
        />
        {/* Bottom-Right Apricot Blossoms (framed lower so traditional pavilion stays visible) */}
        <img
          ref={apricotBotRef}
          src={ASSET_REGISTRY.blossoms.apricotBottomRight}
          alt=""
          className="absolute -bottom-12 -right-10 hidden w-[165px] opacity-90 lg:block xl:w-[190px]"
          style={{ transformOrigin: '100% 100%' }}
          draggable={false}
        />

        {/* Left Pendulum Palace Lantern with "Xuân Đinh Mùi 2027" Plaque (Pivoted strictly at top cord!) */}
        <div
          ref={leftLanternRef}
          className="absolute left-2 top-20 hidden w-[64px] will-change-transform xl:left-5 xl:block xl:w-[72px]"
          style={{ transformOrigin: '50% 0%' }}
        >
          <svg viewBox="0 0 120 340" className="w-full drop-shadow-[0_14px_24px_rgba(255,150,70,0.35)]">
            <defs>
              <radialGradient id="h-lan-l" cx="50%" cy="44%" r="54%">
                <stop offset="0%" stopColor="#FFE89C" />
                <stop offset="48%" stopColor="#E63628" />
                <stop offset="100%" stopColor="#850C10" />
              </radialGradient>
            </defs>
            <line x1="60" y1="0" x2="60" y2="54" stroke="#E9B84D" strokeWidth="2.5" />
            <rect x="40" y="54" width="40" height="10" rx="3" fill="#E9B84D" />
            <ellipse cx="60" cy="106" rx="42" ry="42" fill="url(#h-lan-l)" stroke="#E9B84D" strokeWidth="2" />
            <ellipse cx="60" cy="106" rx="22" ry="42" fill="none" stroke="#FFE4A0" strokeWidth="1.2" opacity="0.55" />
            <rect x="42" y="148" width="36" height="10" rx="3" fill="#E9B84D" />
            <line x1="60" y1="158" x2="60" y2="178" stroke="#E9B84D" strokeWidth="2" />
            <rect x="26" y="178" width="68" height="108" rx="10" fill="#6F0B10" stroke="#E9B84D" strokeWidth="2.4" />
            <rect x="31" y="183" width="58" height="98" rx="7" fill="none" stroke="#FFE4A0" strokeWidth="0.9" opacity="0.55" />
            <text x="60" y="206" textAnchor="middle" fill="#FFE4A0" fontFamily="var(--lx-font-display)" fontSize="14" fontStyle="italic">Xuân</text>
            <text x="60" y="227" textAnchor="middle" fill="#FFE4A0" fontFamily="var(--lx-font-display)" fontSize="14" fontStyle="italic">Đinh</text>
            <text x="60" y="248" textAnchor="middle" fill="#FFE4A0" fontFamily="var(--lx-font-display)" fontSize="14" fontStyle="italic">Mùi</text>
            <text x="60" y="271" textAnchor="middle" fill="#E9B84D" fontFamily="var(--lx-font-display)" fontSize="13" fontWeight="700">2027</text>
            <path d="M56 290 L52 334 M60 290 L60 338 M64 290 L68 334" stroke="#C51B23" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </div>

        {/* Right Pendulum Palace Lantern */}
        <div
          ref={rightLanternRef}
          className="absolute right-4 top-16 hidden w-[64px] will-change-transform xl:right-8 xl:block xl:w-[74px]"
          style={{ transformOrigin: '50% 0%' }}
        >
          <svg viewBox="0 0 120 220" className="w-full drop-shadow-[0_14px_24px_rgba(255,150,70,0.35)]">
            <line x1="60" y1="0" x2="60" y2="54" stroke="#E9B84D" strokeWidth="2.5" />
            <rect x="40" y="54" width="40" height="10" rx="3" fill="#E9B84D" />
            <ellipse cx="60" cy="106" rx="40" ry="42" fill="url(#h-lan-l)" stroke="#E9B84D" strokeWidth="2" />
            <ellipse cx="60" cy="106" rx="20" ry="42" fill="none" stroke="#FFE4A0" strokeWidth="1.2" opacity="0.55" />
            <rect x="42" y="148" width="36" height="10" rx="3" fill="#E9B84D" />
            <path d="M55 162 L51 210 M60 162 L60 214 M65 162 L69 210" stroke="#C51B23" strokeWidth="3.2" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {/* LAYER 20: CONTENT SAFE ZONE & PRODUCT SAFE ZONE */}
      <div className="relative z-20 mx-auto grid w-full max-w-[1360px] grid-cols-1 items-center gap-8 px-5 sm:px-8 lg:grid-cols-12 lg:gap-6 lg:px-14">
        {/* Left Commercial Content Safe Zone (Desktop: ~42% width, clear of corner blossoms & lantern) */}
        <div className="relative z-20 flex flex-col items-start lg:col-span-5 xl:pl-14">
          <div className="mb-2.5 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FFE4A0] sm:text-xs">
            <span>Bộ Sưu Tập Quà Tết · Xuân Đinh Mùi 2027</span>
          </div>
          <HeritageIcon.LotusDivider size={18} className="mb-4 text-[#E9B84D]" />

          {/* Main Display Serif Headline (Exact 3-line ceremonial composition matching reference) */}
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

          {/* Primary & Secondary CTAs (Touch target >= 48px) */}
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

          {/* 3 Authentic Craft Highlights matching Reference Image */}
          <dl className="mt-8 grid w-full max-w-[460px] grid-cols-3 gap-4 border-t border-[#E9B84D]/25 pt-5 lg:mt-9">
            <div>
              <dt className="flex items-center gap-1.5 text-xs text-[#FFF1D6]/75">
                <HeritageIcon.GiftBox size={14} className="shrink-0 text-[#E9B84D]" />
                <span>sắc hộp quà</span>
              </dt>
              <dd
                className="mt-1 text-2xl font-semibold text-[#FFF1D6] sm:text-3xl"
                style={{ fontFamily: 'var(--lx-font-display)' }}
              >
                4
              </dd>
            </div>
            <div className="border-l border-[#E9B84D]/22 pl-4">
              <dt className="flex items-center gap-1.5 text-xs text-[#FFF1D6]/75">
                <HeritageIcon.SpecialtyLeaf size={14} className="shrink-0 text-[#E9B84D]" />
                <span>đặc sản ba miền</span>
              </dt>
              <dd
                className="mt-1 text-2xl font-semibold text-[#FFF1D6] sm:text-3xl"
                style={{ fontFamily: 'var(--lx-font-display)' }}
              >
                12
              </dd>
            </div>
            <div className="border-l border-[#E9B84D]/22 pl-4">
              <dt className="flex items-center gap-1.5 text-xs text-[#FFF1D6]/75">
                <HeritageIcon.CalendarDelivery size={14} className="shrink-0 text-[#E9B84D]" />
                <span>tháng Chạp · giao cuối</span>
              </dt>
              <dd
                className="mt-1 text-2xl font-semibold text-[#FFF1D6] sm:text-3xl"
                style={{ fontFamily: 'var(--lx-font-display)' }}
              >
                23
              </dd>
            </div>
          </dl>

          {/* Subtle Master Choreography Status & Quality Control Bar (Desktop) */}
          <div className="mt-6 hidden items-center gap-3 rounded-full border border-[#E9B84D]/22 bg-[#250305]/72 px-3.5 py-1.5 text-[11px] text-[#FFF1D6]/75 lg:inline-flex">
            <span className="inline-block h-2 w-2 rounded-full bg-[#E9B84D]" />
            <span>Nhịp xuân: <strong className="font-medium text-[#FFE4A0]">{PHASE_LABELS_VI[activePhase]}</strong></span>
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

        {/* Right Product Safe Zone (Desktop: 72% X focal stage; Mobile: dedicated vertical stack §36) */}
        <div className="relative z-20 flex flex-col items-center lg:col-span-7 lg:pt-16">
          {/* Mobile / Tablet Compact Bronze Drum + Dragon/Phoenix Heritage Crest */}
          <div className="relative -mb-6 flex w-full max-w-[340px] items-center justify-center lg:hidden">
            <div className="w-[74%] max-w-[250px] aspect-square opacity-85">
              <BronzeDrumArtifact unboxingIntensity={unboxing.openProgress} className="h-full w-full" />
            </div>
            <img
              src={ASSET_REGISTRY.dragon.head}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -left-1 -top-2 w-22 opacity-95 drop-shadow-[0_8px_16px_rgba(20,2,4,0.65)]"
            />
            <img
              src={ASSET_REGISTRY.phoenix.body}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -right-1 -top-2 w-20 opacity-95 drop-shadow-[0_8px_16px_rgba(20,2,4,0.65)]"
            />
          </div>

          {/* Gift Box + Supporting Auspicious Clouds Wrapper */}
          <div ref={giftWrapRef} className="relative w-full max-w-[440px] will-change-transform lg:mt-16">
            {/* Auspicious Clouds cradling Gift Box base (positioned cleanly behind bottom edge of box, clear of action pills) */}
            <img
              ref={cloudLeftRef}
              src={ASSET_REGISTRY.environment.auspiciousCloud}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute bottom-12 -left-14 z-10 w-[195px] opacity-95 drop-shadow-[0_14px_24px_rgba(233,184,77,0.34)] sm:w-[235px]"
              draggable={false}
            />
            <img
              ref={cloudRightRef}
              src={ASSET_REGISTRY.environment.auspiciousCloud}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute bottom-11 -right-14 z-10 w-[185px] -scale-x-100 opacity-95 drop-shadow-[0_14px_24px_rgba(233,184,77,0.34)] sm:w-[225px]"
              draggable={false}
            />

            <div className="relative z-20">
              <InteractiveGiftShowcase
                edition={edition}
                specialties={specialties}
                unboxing={unboxing}
                isOpen={isOpen}
                isMotionActive={isMotionActive}
                enable3DModel={quality !== 'static'}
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
      </div>
    </section>
  );
};
