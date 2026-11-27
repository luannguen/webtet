import { GIFT_EDITIONS, REGIONAL_SPECIALTIES } from './catalogData';
import {
  ErrorCodes,
  failure,
  success,
  type EditionSlug,
  type GiftEditionDTO,
  type RegionalSpecialtyDTO,
  type Result,
  type VietnamRegion,
} from './types';

export const catalogService = {
  listEditions(): Result<GiftEditionDTO[]> {
    return success([...GIFT_EDITIONS]);
  },

  getEditionById(id: EditionSlug): Result<GiftEditionDTO> {
    const found = GIFT_EDITIONS.find((item) => item.id === id);
    if (!found) {
      return failure('Không tìm thấy phiên bản hộp quà này.', ErrorCodes.NOT_FOUND);
    }
    return success(found);
  },

  listSpecialties(region?: VietnamRegion | 'all'): Result<RegionalSpecialtyDTO[]> {
    if (!region || region === 'all') {
      return success([...REGIONAL_SPECIALTIES]);
    }
    return success(REGIONAL_SPECIALTIES.filter((s) => s.region === region));
  },

  getSpecialtiesForEdition(editionId: EditionSlug): Result<RegionalSpecialtyDTO[]> {
    const editionRes = this.getEditionById(editionId);
    if (!editionRes.ok) return editionRes;
    const set = new Set(editionRes.data.includedSpecialtyIds);
    return success(REGIONAL_SPECIALTIES.filter((s) => set.has(s.id)));
  },
};
