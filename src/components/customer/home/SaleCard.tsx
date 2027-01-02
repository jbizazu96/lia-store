import Image from "next/image";
import Link from "next/link";
import {SaleBadge} from "@/components/customer/ui/ProductTile";
import {promotionService} from "@/services/promotion/promotionService";
import type {CustomerStore} from "@/types/view-models/customerStore";
import {formatProductName} from "@/utils/productDisplay";
import {getProductImageUrl} from "../../../../shared/product/productImageSelector";
import {saleEnd} from "../../../../shared/product/saleEnd";
import type {StoreSaleCard} from "../../../../shared/store/storeCatalog";

/** One store's sale: who, how much off, until when, and two of its products. */
export function SaleCard({store, offer, products, className = ""}: StoreSaleCard<CustomerStore> & {className?: string}) {
  const logo = store.logoImageVariants?.small || store.logoUrl;
  const ends = new Set(products.map((product) => saleEnd(product)));
  /* A date only when it is the same for all of them. */
  const end = ends.size === 1 ? [...ends][0] : "";
  return (
    <Link href={`/store/${store.id}?show=sale`} className={`block rounded-3xl border border-slate-200 bg-white p-4 shadow-sm outline-none transition hover:border-slate-300 hover:shadow-md focus-visible:ring-2 focus-visible:ring-orange-600 ${className}`}>
      <span className="flex items-center gap-3">
        <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-stone-100 font-bold text-slate-400">
          {logo ? <Image src={logo} alt="" fill sizes="44px" className="object-cover" /> : store.name.trim().charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-slate-900">{store.name.trim()}</span>
          <span className="block truncate text-sm text-slate-600">{end || "On sale now"}</span>
        </span>
        <SaleBadge>{offer}</SaleBadge>
      </span>
      <span className={`mt-3.5 grid gap-3 ${products.length > 1 ? "grid-cols-2" : ""}`}>
        {products.slice(0, 2).map((product) => {
          const image = getProductImageUrl(product, "card");
          const price = promotionService.getDiscountedPrice(product.price, product.promotion);
          return (
            <span key={product.id} className="min-w-0">
              <span className="relative block h-[130px] overflow-hidden rounded-2xl bg-stone-50">
                {image && <Image src={image} alt="" fill sizes="200px" className="object-contain p-2 mix-blend-multiply" />}
              </span>
              <span className="mt-1.5 block text-sm"><b className="text-slate-900">${price.toFixed(2)}</b>{price < product.price && <s className="ml-1.5 text-xs text-slate-500">${product.price.toFixed(2)}</s>}</span>
              <span className="block truncate text-sm text-slate-600">{formatProductName(product.name)}</span>
            </span>
          );
        })}
      </span>
    </Link>
  );
}
