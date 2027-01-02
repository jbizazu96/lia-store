"use client";

import Link from "next/link";
import {BannerPicture} from "@/components/admin/promotions/BannerParts";
import {Row} from "@/components/customer/ui/Row";
import type {HomePromotion} from "@/types/homePromotion";
import {PROMOTION_COLORS} from "../../../../shared/config/promotionLooks";

const link = (promotion: HomePromotion) => promotion.storeIds.length ? `/home?promotion=${promotion.id}` : promotion.targetPath;

/** The admin's promotions: quiet cards, where only the picture has color. */
export function PromotionRow({promotions}: {promotions: HomePromotion[]}) {
  if (promotions.length === 0) return null;
  return (
    <Row label="Promotions" className="gap-4">
      {promotions.map((promotion) => {
        const {dark, bright} = PROMOTION_COLORS[promotion.theme];
        const href = link(promotion);
        return (
          <article key={promotion.id} className={`flex min-h-44 shrink-0 snap-start overflow-hidden rounded-3xl border border-slate-200 bg-white ${promotions.length === 1 ? "w-full" : "w-[88%] lg:w-[calc(50%-8px)]"}`}>
            <div style={{backgroundImage: `linear-gradient(135deg, ${bright}, ${dark})`}} className={`flex w-28 shrink-0 items-center justify-center overflow-hidden ${promotions.length === 1 ? "sm:w-64" : "sm:w-44"}`}>
              <BannerPicture moves picture={promotion.picture} className="h-20 w-20 sm:h-28 sm:w-28" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col items-start justify-center p-4 sm:px-7">
              <h3 className="line-clamp-2 text-balance text-lg font-bold leading-6 tracking-tight text-slate-900 sm:text-2xl sm:leading-8">{promotion.title}</h3>
              <p className="mt-1 line-clamp-3 text-sm leading-5 text-slate-700">{promotion.subtitle}</p>
              {href && href !== "/home" && <Link href={href} className="mt-3.5 inline-flex h-10 items-center rounded-full bg-stone-200/70 px-5 text-sm font-semibold text-slate-900 outline-none transition hover:bg-slate-900 hover:text-white focus-visible:ring-2 focus-visible:ring-orange-600">{promotion.ctaLabel}</Link>}
            </div>
          </article>
        );
      })}
    </Row>
  );
}
