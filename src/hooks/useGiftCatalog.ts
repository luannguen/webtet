import { useCallback, useMemo, useState } from 'react';
import { catalogService } from '@/services/catalogService';
import type { EditionSlug, GiftEditionDTO, RegionalSpecialtyDTO, VietnamRegion } from '@/services/types';

export function useGiftCatalog(initialEdition: EditionSlug = 'son-son') {
  const [selectedEditionId, setSelectedEditionId] = useState<EditionSlug>(initialEdition);
  const [selectedRegion, setSelectedRegion] = useState<VietnamRegion | 'all'>('all');

  const editions = useMemo<GiftEditionDTO[]>(() => {
    const res = catalogService.listEditions();
    return res.ok ? res.data : [];
  }, []);

  const activeEdition = useMemo<GiftEditionDTO>(() => {
    const res = catalogService.getEditionById(selectedEditionId);
    if (res.ok) return res.data;
    return editions[0];
  }, [selectedEditionId, editions]);

  const activeEditionSpecialties = useMemo<RegionalSpecialtyDTO[]>(() => {
    const res = catalogService.getSpecialtiesForEdition(selectedEditionId);
    return res.ok ? res.data : [];
  }, [selectedEditionId]);

  const filteredSpecialties = useMemo<RegionalSpecialtyDTO[]>(() => {
    const res = catalogService.listSpecialties(selectedRegion);
    return res.ok ? res.data : [];
  }, [selectedRegion]);

  const selectEdition = useCallback((id: EditionSlug) => {
    setSelectedEditionId(id);
  }, []);

  const selectNextEdition = useCallback(() => {
    const idx = editions.findIndex((e) => e.id === selectedEditionId);
    if (idx >= 0 && editions.length > 0) {
      setSelectedEditionId(editions[(idx + 1) % editions.length].id);
    }
  }, [editions, selectedEditionId]);

  const selectPrevEdition = useCallback(() => {
    const idx = editions.findIndex((e) => e.id === selectedEditionId);
    if (idx >= 0 && editions.length > 0) {
      setSelectedEditionId(editions[(idx - 1 + editions.length) % editions.length].id);
    }
  }, [editions, selectedEditionId]);

  return {
    editions,
    activeEdition,
    activeEditionSpecialties,
    filteredSpecialties,
    selectedEditionId,
    selectedRegion,
    selectEdition,
    selectNextEdition,
    selectPrevEdition,
    setSelectedRegion,
  };
}
