import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {HomePromotion} from "@/types/homePromotion";

export interface LoadedBanners {
  banners: HomePromotion[];
  /** When they were loaded, to tell which ones customers see. */
  loadedAt: number;
}

export async function getHomeBanners(): Promise<LoadedBanners> {
  const {promotions} = await adminWorkspaceClientService.getHomePromotions();
  return {banners: promotions, loadedAt: Date.now()};
}

export async function getTopCardStores() {
  return (await adminWorkspaceClientService.getHomeTopCard()).stores;
}

export function saveHomeBanner({id, ...banner}: HomePromotion) {
  return adminWorkspaceClientService.saveHomePromotion(id, banner);
}
