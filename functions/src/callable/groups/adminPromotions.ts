import {groupCallables} from "../groupCallables";
import {
  deleteAdminHomePromotion,
  getAdminHomePromotions,
  getAdminHomeTopCard,
  saveAdminHomePromotion,
  saveAdminHomePromotionLayout,
  saveAdminHomeTopCard,
} from "../homePromotions";
import {getAdminStoreSales, setAdminStoreSale} from "../storeSales";

export const adminPromotions = groupCallables({
  deleteAdminHomePromotion,
  getAdminHomePromotions,
  getAdminHomeTopCard,
  saveAdminHomePromotion,
  saveAdminHomePromotionLayout,
  saveAdminHomeTopCard,
  getAdminStoreSales,
  setAdminStoreSale,
});
