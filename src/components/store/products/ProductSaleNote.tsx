import Link from "next/link";
import {ChevronRight, Tag} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import {promotionService} from "@/services/promotion/promotionService";
import type {Promotion} from "@/types/promotion";
import {formatOrderDate} from "@/utils/orderDisplay";

/** The sale a saved product is in, or the way to put it on sale. */
export function ProductSaleNote({productId, promotion}: {productId: string; promotion: Promotion | null | undefined}) {
  const over = !promotion || promotion.isActive === false || Boolean(promotion.endsAt && new Date(promotion.endsAt) <= new Date());
  /* From before sales had their own page. A new sale takes its place. */
  const old = !over && promotion.id.startsWith("promotion-");
  const on = promotionService.isActive(promotion);
  const date = (value: string) => formatOrderDate(new Date(value));
  return (
    <Link href={over || old ? `/store/promotions/new?product=${productId}` : `/store/promotions/${promotion.id}`} className={`group flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 transition-colors hover:border-orange-300 hover:bg-orange-50/60 ${focusRing}`}>
      <Tag aria-hidden="true" className="h-5 w-5 shrink-0 text-orange-600" />
      <span className="min-w-0 flex-1 text-sm">
        <span className="block font-medium text-slate-900">{over ? "Put it on sale" : `${promotion.title || "Sale"}: ${promotionService.getLabel(promotion)}`}</span>
        <span className="block text-slate-500">{over ? "Opens Promotions. Save your changes here first." : on ? promotion.endsAt ? `Ends ${date(promotion.endsAt)}` : "On now" : promotion.startsAt ? `Starts ${date(promotion.startsAt)}` : ""}</span>
      </span>
      <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
    </Link>
  );
}
