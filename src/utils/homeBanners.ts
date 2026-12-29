import type {HomePromotion} from "@/types/homePromotion";

export type BannerStatus = "live" | "scheduled" | "ended" | "off";
export type BannerDraft = Omit<HomePromotion, "id">;

/** What customers see now. Follows the server's own rule. */
export function bannerStatus(banner: Pick<HomePromotion, "isActive" | "startsAt" | "endsAt">, now = Date.now()): BannerStatus {
  if (!banner.isActive) return "off";
  if (banner.endsAt && new Date(banner.endsAt).getTime() <= now) return "ended";
  if (banner.startsAt && new Date(banner.startsAt).getTime() > now) return "scheduled";
  return "live";
}

/** A saved time as a date-and-time field shows it, in this device's time zone. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const two = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}T${two(date.getHours())}:${two(date.getMinutes())}`;
}

export function fromLocalInput(value: string): string | null {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime()) ? date.toISOString() : null;
}

/** The store or product page in a pasted link, or null. The app opens no other kind of page from a banner. */
export function pageFromLink(link: string): string | null {
  const path = link.trim().replace(/^https?:\/\/[^/]+/i, "").replace(/[?#].*$/, "").replace(/\/$/, "");
  return /^\/(store|product)\/[\w-]+$/.test(path) ? path : null;
}

/** The banners whose place changes when one moves up or down. */
export function movedBanners(banners: HomePromotion[], id: string, step: -1 | 1): HomePromotion[] {
  const from = banners.findIndex((banner) => banner.id === id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= banners.length) return [];
  const next = [...banners];
  [next[from], next[to]] = [next[to], next[from]];
  return next.flatMap((banner, position) => banner.position === position ? [] : [{...banner, position}]);
}
