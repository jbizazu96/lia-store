import Image from "next/image";
import {ImageIcon} from "lucide-react";
import {promotionService} from "@/services/promotion/promotionService";
import type {ProductFormData} from "@/types/productForm";
import type {Promotion} from "@/types/promotion";
import {formatMoney} from "@/utils/formatMoney";
import {formatProductName} from "@/utils/productDisplay";

interface ProductPreviewCardProps {
  data: ProductFormData;
  /** The sale it is in. */
  promotion?: Promotion | null;
  imageUrl: string;
  itemLabel: string;
  showsSize: boolean;
}

/** Rough preview of the customer's product card, updated while typing. */
export function ProductPreviewCard({data, promotion, imageUrl, itemLabel, showsSize}: ProductPreviewCardProps) {
  const salePrice = promotionService.getDiscountedPrice(data.price, promotion);
  const offer = promotionService.getOffer({price: data.price, promotion});
  const isOnSale = salePrice < data.price;

  return (
    <section aria-label="Preview" className="rounded-2xl border border-slate-200/80 bg-white p-5">
      <h3 className="text-base font-semibold text-slate-900">Preview</h3>
      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200">
        <div className="relative aspect-[4/3] border-b border-slate-100 bg-white">
          {imageUrl
            ? <Image src={imageUrl} alt="" fill sizes="320px" className="object-contain p-4" />
            : <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-50 text-sm text-slate-500"><ImageIcon aria-hidden="true" className="h-8 w-8 text-slate-300" /> Your photo</span>}
          {offer && (
            <span className="absolute left-3 top-3 rounded-full bg-orange-600 px-2.5 py-1 text-xs font-semibold text-white">{offer}</span>
          )}
        </div>
        <div className="p-4">
          <p className={`line-clamp-2 font-medium ${data.name.trim() ? "text-slate-900" : "text-slate-400"}`}>{data.name.trim() ? formatProductName(data.name) : `${itemLabel} name`}</p>
          <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
            <span className={`text-lg font-bold tabular-nums ${isOnSale ? "text-red-700" : data.price > 0 ? "text-slate-900" : "text-slate-400"}`}>{formatMoney(isOnSale ? salePrice : data.price)}</span>
            {isOnSale && <span className="text-sm tabular-nums text-slate-500 line-through">{formatMoney(data.price)}</span>}
            {showsSize && data.size && <span className="text-sm text-slate-500">{data.size.value} {data.size.unit}</span>}
          </p>
        </div>
      </div>
    </section>
  );
}
