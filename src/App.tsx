import React, { lazy, Suspense, useEffect, useMemo } from 'react';
import { seasonalEngine } from '@animation/index';
import { computeOrderPricing } from '@/services/orderService';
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

// Strictly Lazy-Loaded Interactive Order Letter Dialog (0 letter fonts/assets loaded in Hero!)
const OrderLetterDialog = lazy(() =>
  import('@/ui/letter/OrderLetterDialog').then((m) => ({ default: m.OrderLetterDialog })),
);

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
    isMotionActive,
  );
  const orderFlow = useOrderFlow();
  const closingPricing = useMemo(
    () => computeOrderPricing(catalog.activeEdition.id, orderFlow.form.orderType, orderFlow.form.quantity),
    [catalog.activeEdition.id, orderFlow.form.orderType, orderFlow.form.quantity],
  );

  useScrollReveal(isMotionActive);

  // Pause background Hero WebGL/Canvas2D engine while opaque OrderLetterDialog covers the viewport;
  // resumes cleanly on close without restarting entrance or jumping timeline!
  useEffect(() => {
    seasonalEngine.setExternalOverlayPaused(orderFlow.isDialogOpen);
    return () => seasonalEngine.setExternalOverlayPaused(false);
  }, [orderFlow.isDialogOpen]);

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
          subscribeVisualProgress={unboxing.subscribeVisualProgress}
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

        {/* Chapter 07: Trao Lộc · Mời Mở Thư Đặt Quà (#dat-qua, không còn form cũ) */}
        <ClosingOrderSection
          editions={catalog.editions}
          activeEditionId={catalog.activeEdition.id}
          quantity={orderFlow.form.quantity}
          recentOrders={orderFlow.recentOrders}
          pricingSummary={closingPricing}
          onSelectEdition={(id) => {
            catalog.selectEdition(id);
            orderFlow.updateField('editionId', id);
          }}
          onOpenPersonalLetter={(id) => orderFlow.startOrderFor(id, 'personal')}
          onOpenCorporateLetter={(id) => orderFlow.startOrderFor(id, 'corporate')}
        />
      </main>

      {/* Single Lazy-Loaded Order Letter Dialog mounted only when opened (0 Hero font/asset preload!) */}
      {orderFlow.isDialogOpen && (
        <Suspense fallback={null}>
          <OrderLetterDialog
            isOpen={orderFlow.isDialogOpen}
            isMotionActive={isMotionActive}
            editions={catalog.editions}
            form={orderFlow.form}
            fieldErrors={orderFlow.fieldErrors}
            storageError={orderFlow.storageError}
            isSubmitting={orderFlow.isSubmitting}
            confirmation={orderFlow.confirmation}
            pricingSummary={orderFlow.pricingSummary}
            onUpdateField={orderFlow.updateField}
            onSubmit={orderFlow.submit}
            onResetConfirmation={orderFlow.resetConfirmation}
            onClose={orderFlow.closeDialog}
          />
        </Suspense>
      )}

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
