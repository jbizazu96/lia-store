import {CalendarClock, CheckCircle, CircleOff, Gift, History, Percent, Tag, Truck, type LucideIcon} from "lucide-react";
import type {HomePromotionTheme} from "@/types/homePromotion";
import type {BannerDraft, BannerStatus} from "@/utils/homeBanners";

export const BANNER_STATUS: Record<BannerStatus, {label: string; color: string; icon: LucideIcon}> = {
  live: {label: "Showing now", color: "bg-green-100 text-green-800", icon: CheckCircle},
  scheduled: {label: "Scheduled", color: "bg-blue-100 text-blue-800", icon: CalendarClock},
  ended: {label: "Ended", color: "bg-amber-100 text-amber-900", icon: History},
  off: {label: "Off", color: "bg-slate-200 text-slate-800", icon: CircleOff},
};

/** The website banner's own colors and pictures; see PromoCarousel. */
export const BANNER_THEMES: Record<HomePromotionTheme, {label: string; color: string; icon: LucideIcon}> = {
  orange: {label: "Orange", color: "from-orange-500 to-orange-600", icon: Truck},
  green: {label: "Green", color: "from-green-500 to-green-600", icon: Percent},
  blue: {label: "Blue", color: "from-blue-500 to-blue-600", icon: Gift},
  purple: {label: "Purple", color: "from-purple-500 to-purple-600", icon: Tag},
};

export function BannerStatusBadge({status}: {status: BannerStatus}) {
  const {label, color} = BANNER_STATUS[status];
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${color}`}>{label}</span>;
}

/** The banner as customers see it on the website. */
export function BannerPreview({banner}: {banner: Pick<BannerDraft, "title" | "subtitle" | "ctaLabel" | "targetPath" | "theme">}) {
  const {color, icon: Icon} = BANNER_THEMES[banner.theme];
  return (
    <div className={`flex min-h-[120px] items-center gap-4 rounded-2xl bg-gradient-to-r p-5 text-white ${color}`}>
      <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/20"><Icon className="h-6 w-6" /></span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-lg font-bold leading-6">{banner.title || "Your title"}</span>
        <span className="mt-0.5 block break-words text-sm text-white/90">{banner.subtitle || "Your message"}</span>
      </span>
      {banner.targetPath !== null && <span className="max-w-[40%] shrink-0 break-words rounded-full bg-white/20 px-4 py-2 text-center text-sm font-semibold">{banner.ctaLabel || "Shop now"}</span>}
    </div>
  );
}
