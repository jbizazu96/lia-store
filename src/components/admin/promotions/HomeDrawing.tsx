import type {ReactNode} from "react";
import {Road} from "@/components/auth/AuthPage";
import {BannerPreview} from "@/components/admin/promotions/BannerParts";
import type {HomePromotion} from "@/types/homePromotion";
import type {AdminStoreSale} from "@/types/storeSale";
import {saleOfferText} from "@/utils/storeSales";

/** Where a part sits on Home. The same number is on its card beside the drawing. */
export function PartNumber({number, className = ""}: {number: number; className?: string}) {
  return <span aria-hidden="true" className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white ${className}`}>{number}</span>;
}

function Part({number, children}: {number: number; children: ReactNode}) {
  return <div className="relative">{children}<PartNumber number={number} className="absolute -right-2 -top-2 ring-4 ring-white" /></div>;
}

const grayBox = "rounded-2xl bg-slate-100";

/** The app's Home, drawn with the promotion and the sale customers see now. */
export function HomeDrawing({banner, sale}: {banner: HomePromotion | null; sale: AdminStoreSale | null}) {
  return (
    <div aria-hidden="true" className="mx-auto w-[300px] max-w-full select-none rounded-[2.75rem] border-[10px] border-slate-900 bg-white p-3 pb-6">
      <div className="space-y-4">
        <Part number={1}>
          <div className="relative h-36 overflow-hidden rounded-t-[1.75rem] rounded-b-2xl bg-orange-700 p-4 text-white">
            <svg viewBox="0 0 600 320" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-24 w-full"><Road /></svg>
            <span className="absolute -right-6 top-5 h-28 w-28 rounded-full bg-white" />
            <p className="relative mt-3 w-32 text-xl font-extrabold leading-6">A store nearby</p>
            <p className="relative mt-3 inline-block rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-orange-700">Shop now</p>
          </div>
        </Part>
        <div>
          <p className="text-sm font-bold text-slate-900">Stores near you</p>
          <div className="mt-2 flex gap-2 overflow-hidden"><span className={`h-20 w-44 shrink-0 ${grayBox}`} /><span className={`h-20 w-44 shrink-0 ${grayBox}`} /></div>
        </div>
        <Part number={2}>
          {banner
            ? <div style={{zoom: 0.68}}><BannerPreview banner={banner} /></div>
            : <p className="flex h-24 items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 text-sm font-medium text-slate-500">No card shows now</p>}
        </Part>
        <Part number={3}>
          {sale ? (
            <div className="rounded-2xl bg-orange-50 p-4">
              <p className="truncate text-xs font-semibold text-slate-700">{sale.storeName}</p>
              <p className="mt-0.5 truncate text-lg font-extrabold leading-6 text-orange-700">{saleOfferText(sale)}</p>
            </div>
          ) : <p className="flex h-20 items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 text-sm font-medium text-slate-500">No store has a sale now</p>}
        </Part>
      </div>
    </div>
  );
}
