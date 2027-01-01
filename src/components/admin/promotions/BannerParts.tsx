import {useEffect, useRef} from "react";
import {CalendarClock, CheckCircle, CircleOff, History, type LucideIcon} from "lucide-react";
import type {HomePromotionPicture, HomePromotionTheme} from "@/types/homePromotion";
import type {BannerDraft, BannerStatus} from "@/utils/homeBanners";
import {PICTURE_SIZE, PROMOTION_COLORS, PROMOTION_PICTURES, type PictureShape} from "../../../../shared/config/promotionLooks";
import {MOTION_ROUND_MS, motionAt} from "../../../../shared/config/promotionMotion";

export const BANNER_STATUS: Record<BannerStatus, {label: string; color: string; icon: LucideIcon}> = {
  live: {label: "Showing now", color: "bg-green-100 text-green-800", icon: CheckCircle},
  scheduled: {label: "Scheduled", color: "bg-blue-100 text-blue-800", icon: CalendarClock},
  ended: {label: "Ended", color: "bg-amber-100 text-amber-900", icon: History},
  off: {label: "Off", color: "bg-slate-200 text-slate-800", icon: CircleOff},
};

export const BANNER_COLORS: Record<HomePromotionTheme, string> = {orange: "Orange", green: "Green", blue: "Blue", purple: "Purple"};

export const bannerBackground = (theme: HomePromotionTheme) => ({backgroundImage: `linear-gradient(110deg, ${PROMOTION_COLORS[theme].dark} 40%, ${PROMOTION_COLORS[theme].bright})`});

const paths = (shapes: PictureShape[]) => shapes.map(({d, fill = "none", stroke, width}) => <path key={d} d={d} fill={fill} stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />);

/** `moves` plays the same animation as the app, unless the device asks for less motion. */
export function BannerPicture({picture, className, moves = false}: {picture: HomePromotionPicture; className: string; moves?: boolean}) {
  const {still, moving, front = [], motion, origin} = PROMOTION_PICTURES[picture];
  const part = useRef<SVGGElement>(null);
  useEffect(() => {
    const group = part.current;
    if (!group || !moves || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const draw = (time: number) => {
      const {y, rotate, scaleX, scaleY, opacity} = motionAt(motion, (time % MOTION_ROUND_MS) / MOTION_ROUND_MS);
      group.setAttribute("transform", `translate(${origin.x} ${origin.y + y}) rotate(${rotate}) scale(${scaleX} ${scaleY}) translate(${-origin.x} ${-origin.y})`);
      group.setAttribute("opacity", String(opacity));
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      group.removeAttribute("transform");
      group.removeAttribute("opacity");
    };
  }, [moves, motion, origin]);
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${PICTURE_SIZE} ${PICTURE_SIZE}`} className={`overflow-visible ${className}`}>
      {paths(still)}
      <g ref={part}>{paths(moving)}</g>
      {paths(front)}
    </svg>
  );
}

export function BannerStatusBadge({status}: {status: BannerStatus}) {
  const {label, color} = BANNER_STATUS[status];
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${color}`}>{label}</span>;
}

/** The promotion as customers see it on the app's Home. `wide` fills the space it is in. */
export function BannerPreview({banner, wide = false}: {wide?: boolean; banner: Pick<BannerDraft, "title" | "subtitle" | "ctaLabel" | "targetPath" | "theme" | "picture">}) {
  return (
    <div style={bannerBackground(banner.theme)} className={`flex min-h-[172px] w-full ${wide ? "h-full" : "max-w-[380px]"} items-center gap-2.5 rounded-3xl p-[18px] pr-3.5 text-white`}>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-3 break-words text-[23px] font-extrabold leading-[26px] tracking-tight">{banner.title || "Your title"}</span>
        <span className="mt-1 line-clamp-5 break-words text-sm font-medium leading-[19px]">{banner.subtitle || "Your message"}</span>
        {banner.targetPath !== null && <span style={{color: PROMOTION_COLORS[banner.theme].dark}} className="mt-3 inline-block max-w-full truncate rounded-[14px] bg-white px-[18px] py-2.5 text-[15px] font-extrabold">{banner.ctaLabel || "Shop now"}</span>}
      </span>
      <BannerPicture moves picture={banner.picture} className="h-[120px] w-[120px] shrink-0" />
    </div>
  );
}
