import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import {getAdminStoreSales} from "@/services/store/storeSaleClientService";
import {DEFAULT_PROMOTION_LAYOUT, type HomePromotion, type HomePromotionLayout} from "@/types/homePromotion";

export interface LoadedBanners {
  banners: HomePromotion[];
  layout: HomePromotionLayout;
  /** When they were loaded, to tell which ones customers see. */
  loadedAt: number;
}

export async function getHomeBanners(): Promise<LoadedBanners> {
  const {promotions, layout = DEFAULT_PROMOTION_LAYOUT} = await adminWorkspaceClientService.getHomePromotions();
  return {banners: promotions, layout, loadedAt: Date.now()};
}

/** What customers see on Home now: every promotion, and the first sales that are on. */
export async function getHomeNow() {
  const [banners, {sales, nextCursor}] = await Promise.all([getHomeBanners(), getAdminStoreSales({status: "live"})]);
  return {...banners, sales, moreSales: nextCursor !== null};
}

export async function getTopCard() {
  return {...await adminWorkspaceClientService.getHomeTopCard(), loadedAt: Date.now()};
}

export async function getTopCardStores() {
  return (await adminWorkspaceClientService.getHomeTopCard()).stores;
}

export function saveHomeBanner({id, ...banner}: HomePromotion) {
  return adminWorkspaceClientService.saveHomePromotion(id, banner);
}
