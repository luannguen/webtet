import React, { lazy, Suspense } from 'react';
import { useSeasonalEngine } from '@/hooks/useSeasonalEngine';
import { useGiftCatalog } from '@/hooks/useGiftCatalog';
import { useUnboxingExperience } from '@/hooks/useUnboxingExperience';
import { useOrderFlow } from '@/hooks/useOrderFlow';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { HeritageNavbar } from '@/ui/layout/HeritageNavbar';
import { ToastHost } from '@/ui/layout/ToastHost';
import { HeroScene } from '@/ui/scene/HeroScene';
import { HeritageStorySection } from '@/ui/sections/HeritageStorySection';
import { CollectionGallerySection } from '@/ui/sections/CollectionGallerySection';
import { ScrollUnboxingSection } from '@/ui/sections/ScrollUnboxingSection';
import { RegionalSpecialtiesSection } from '@/ui/sections/RegionalSpecialtiesSection';
import { TraditionsSection } from '@/ui/sections/TraditionsSection';
import { ClosingOrderSection } from '@/ui/sections/ClosingOrderSection';

// Strictly Dev-Only Visual Scene Editor (tree-shaken out of production vite build!)
const VisualSceneEditor = import.meta.env.DEV
  ? lazy(() => import('@/ui/dev/VisualSceneEditor').then((m) => ({ default: m.VisualSceneEditor })))
  : null;

export const App: React.FC = () => {
  const { config, isMotionActive, toggleMotion, setQuality } = useSeasonalEngine();
  const catalog = useGiftCatalog('son-son');
  const unboxing = useUnboxingExperience(
    config.unboxing.hoverEnabled && isMotionActive,
    config.unboxing.hoverDwellMs,
  );
  const orderFlow = useOrderFlow();

  useScrollReveal(isMotionActive);

  return (
    <div className="min-h-screen bg-[#350507] text-[#FFF1D6]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-[#FFE4A0] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#350507]"
      >
        Chuyển tới nội dung chính
      </a>

      <HeritageNavbar
        isMotionActive={isMotionActive}
        quality={config.quality}
        onToggleMotion={toggleMotion}
        onChangeQuality={setQuality}
        onOrderClick={() => orderFlow.startOrderFor(catalog.activeEdition.id, 'personal')}
      />

      <main id="main-content">
        {/* Chapter 01: Xuân Đến · Long Phụng Sum Vầy */}
        <HeroScene
          edition={catalog.activeEdition}
          specialties={catalog.activeEditionSpecialties}
          unboxing={unboxing.snapshot}
          isOpen={unboxing.isOpen}
          isMotionActive={isMotionActive}
          quality={config.quality}
          onChangeQuality={setQuality}
          onPointerEnterBox={unboxing.handlePointerEnter}
          onPointerLeaveBox={unboxing.handlePointerLeave}
          onToggleOpenBox={unboxing.handleToggleOpen}
          onCloseBox={unboxing.handleClose}
          onInspectItem={unboxing.handleInspectItem}
          onFocusChangeBox={unboxing.handleFocusChange}
          onOrderPersonal={() => orderFlow.startOrderFor(catalog.activeEdition.id, 'personal')}
          onOrderCorporate={() => orderFlow.startOrderFor(catalog.activeEdition.id, 'corporate')}
        />

        {/* Chapter 02: Hồn Việt · Ý Nghĩa Món Quà */}
        <HeritageStorySection />

        {/* Chapter 03: Sắc Xuân · Bộ Sưu Tập 4 Sắc Hộp */}
        <CollectionGallerySection
          editions={catalog.editions}
          activeEdition={catalog.activeEdition}
          activeSpecialties={catalog.activeEditionSpecialties}
          onSelectEdition={catalog.selectEdition}
          onPrevEdition={catalog.selectPrevEdition}
          onNextEdition={catalog.selectNextEdition}
          onOrderEdition={(id) => orderFlow.startOrderFor(id, 'personal')}
        />

        {/* Chapter 04: Mở Lộc · Bên Trong Hộp Quà (Scroll-Driven + 3D GLB) */}
        <ScrollUnboxingSection
          editions={catalog.editions}
          edition={catalog.activeEdition}
          specialties={catalog.activeEditionSpecialties}
          isMotionActive={isMotionActive}
          onSelectEdition={catalog.selectEdition}
          onOrderEdition={() => orderFlow.startOrderFor(catalog.activeEdition.id, 'personal')}
        />

        {/* Chapter 05: Phong Vị · Đặc Sản Ba Miền */}
        <RegionalSpecialtiesSection
          specialties={catalog.filteredSpecialties}
          selectedRegion={catalog.selectedRegion}
          onSelectRegion={catalog.setSelectedRegion}
        />

        {/* Chapter 06: Tết Việt · Phong Tục Và Đoàn Viên */}
        <TraditionsSection />

        {/* Chapter 07: Trao Lộc · Đặt Quà & Quà Doanh Nghiệp */}
        <ClosingOrderSection
          editions={catalog.editions}
          form={orderFlow.form}
          fieldErrors={orderFlow.fieldErrors}
          isSubmitting={orderFlow.isSubmitting}
          confirmation={orderFlow.confirmation}
          recentOrders={orderFlow.recentOrders}
          pricingSummary={orderFlow.pricingSummary}
          onUpdateField={orderFlow.updateField}
          onSubmit={orderFlow.submit}
          onResetConfirmation={orderFlow.resetConfirmation}
        />
      </main>

      <ToastHost toasts={orderFlow.toasts} onDismiss={orderFlow.dismissToast} />

      {VisualSceneEditor && (
        <Suspense fallback={null}>
          <VisualSceneEditor config={config} onChangeQuality={setQuality} />
        </Suspense>
      )}
    </div>
  );
};

export default App;
