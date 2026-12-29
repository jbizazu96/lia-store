"use client";

/*
  Product card for the store workspace: photo, price, stock and quick actions.
*/

import {useRef, useState} from "react";
import Image from "next/image";
import Link from "next/link";
import {Archive, Copy, Loader2, MoreVertical, Package, Pencil, Star} from "lucide-react";
import {useDismissOnOutsideInteraction} from "@/hooks/useDismissOnOutsideInteraction";
import {useStoreWording} from "@/hooks/useStoreWording";
import {productImageSelector} from "@/services/product/productImageSelector";
import {promotionService} from "@/services/promotion/promotionService";
import type {Product} from "@/types/product";
import {formatMoney} from "@/utils/formatMoney";
import {formatProductName} from "@/utils/productDisplay";

interface ProductCardProps {
  product: Product;
  onToggleActive: (id: string, current: boolean) => void;
  onToggleFeatured: (id: string, current: boolean) => void;
  onDelete: (id: string) => void;
  onDuplicate?: (product: Product) => void;
  mutating?: boolean;
  selected?: boolean;
  onSelectionChange?: (selected: boolean) => void;
  readOnly?: boolean;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-orange-500";
const menuItemClass = "flex min-h-11 w-full items-center gap-2.5 px-3.5 text-left text-sm font-medium outline-none transition-colors";
const badgeClass = "max-w-full truncate rounded-full px-2 py-0.5 text-xs font-semibold";

export function ProductCard({
  product,
  onToggleActive,
  onToggleFeatured,
  onDelete,
  onDuplicate,
  mutating = false,
  selected = false,
  onSelectionChange,
  readOnly = false,
}: ProductCardProps) {
  const wording = useStoreWording();
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useDismissOnOutsideInteraction(menuRef, showMenu, () => setShowMenu(false));

  const name = formatProductName(product.name);
  const editHref = `/store/products/${product.id}`;
  const salePrice = promotionService.getDiscountedPrice(product.price, product.promotion);
  const isOnSale = salePrice < product.price;
  const hasPromotion = promotionService.isActive(product.promotion);
  const isOutOfStock = product.stock <= 0;
  const isLowStock = !isOutOfStock && product.stock <= (product.lowStockThreshold ?? 10);
  const optionCount = wording.countsStock ? 0 : product.optionGroupIds?.length ?? 0;
  const imageFailed = product.imageStatus === "failed";
  const imageProcessing = Boolean(product.imageStatus) && !["ready", "none", "failed"].includes(product.imageStatus ?? "");

  const stockLabel = isOutOfStock
    ? wording.outOfStock
    : wording.countsStock
      ? `${product.stock.toLocaleString("en-US")} in stock`
      : isLowStock ? wording.lowStock : wording.inStock;
  const stockTone = isOutOfStock ? "font-semibold text-red-700" : isLowStock ? "font-semibold text-amber-700" : "text-slate-500";

  const photo = product.imageUrl ? (
    <Image
      src={productImageSelector.getUrl(product, "card")}
      alt=""
      fill
      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 240px"
      className={`object-contain p-4 transition-transform duration-200 motion-safe:group-hover:scale-[1.03] ${isOutOfStock || !product.isAvailable ? "opacity-50 grayscale" : ""}`}
    />
  ) : (
    <Package aria-hidden="true" className="absolute inset-0 m-auto h-10 w-10 text-slate-300" />
  );

  return (
    <article
      aria-label={name}
      className={`group relative flex h-full flex-col rounded-2xl border bg-white transition-[border-color,box-shadow] hover:shadow-md ${
        selected ? "border-orange-500 ring-1 ring-orange-500" : "border-slate-200/80 hover:border-slate-300"
      }`}
    >
      <div className="relative aspect-square overflow-hidden rounded-t-2xl border-b border-slate-100 bg-white">
        {readOnly ? photo : <Link href={editHref} tabIndex={-1} aria-hidden="true" className="absolute inset-0">{photo}</Link>}
        <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex flex-wrap gap-1">
          {!product.isAvailable && <span className={`${badgeClass} bg-slate-800 text-white`}>Inactive</span>}
          {hasPromotion
            ? <span className={`${badgeClass} bg-orange-600 text-white`}>{promotionService.getLabel(product.promotion)}</span>
            : isOnSale && <span className={`${badgeClass} bg-orange-600 text-white`}>Sale</span>}
          {imageFailed && <span className={`${badgeClass} bg-red-600 text-white`}>Image failed</span>}
          {imageProcessing && <span className={`${badgeClass} bg-slate-100 text-slate-700`}>Image processing</span>}
        </div>
      </div>

      {!readOnly && onSelectionChange && (
        <label className="absolute left-1 top-1 z-10 flex h-11 w-11 cursor-pointer items-center justify-center">
          <input
            type="checkbox"
            checked={selected}
            onChange={(event) => onSelectionChange(event.target.checked)}
            aria-label={`Select ${name}`}
            className="h-5 w-5 cursor-pointer rounded accent-orange-600"
          />
        </label>
      )}

      {!readOnly && (
        <div ref={menuRef} className="absolute right-1.5 top-1.5 z-20">
          <button
            type="button"
            onClick={() => setShowMenu((current) => !current)}
            disabled={mutating}
            aria-label={`Actions for ${name}`}
            aria-expanded={showMenu}
            className={`flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 ${focusRing}`}
          >
            <MoreVertical aria-hidden="true" className="h-5 w-5" />
          </button>
          {showMenu && (
            <div className="absolute right-0 top-11 w-36 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
              <Link href={editHref} className={`${menuItemClass} text-slate-700 hover:bg-slate-50 focus-visible:bg-slate-100`}>
                <Pencil aria-hidden="true" className="h-4 w-4" /> Edit
              </Link>
              {onDuplicate && (
                <button type="button" onClick={() => {onDuplicate(product); setShowMenu(false);}} className={`${menuItemClass} text-slate-700 hover:bg-slate-50 focus-visible:bg-slate-100`}>
                  <Copy aria-hidden="true" className="h-4 w-4" /> Duplicate
                </button>
              )}
              <button type="button" onClick={() => {onDelete(product.id); setShowMenu(false);}} className={`${menuItemClass} border-t border-slate-100 text-red-700 hover:bg-red-50 focus-visible:bg-red-50`}>
                <Archive aria-hidden="true" className="h-4 w-4" /> Archive
              </button>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-1 flex-col p-3.5">
        <h3 title={name} className="line-clamp-2 min-h-10 text-sm font-medium leading-5 text-slate-900">
          {readOnly ? name : <Link href={editHref} className={`rounded hover:text-orange-700 ${focusRing}`}>{name}</Link>}
        </h3>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-1.5">
          <span className={`text-base font-bold tabular-nums ${isOnSale ? "text-red-700" : "text-slate-900"}`}>{formatMoney(isOnSale ? salePrice : product.price)}</span>
          {isOnSale && <span className="text-xs tabular-nums text-slate-500 line-through">{formatMoney(product.price)}</span>}
          {wording.showsSize && product.size && product.size.value > 0 && <span className="text-xs text-slate-500">{product.size.value} {product.size.unit}</span>}
        </p>
        <p className={`mt-1 text-xs ${stockTone}`}>
          {stockLabel}
          {optionCount > 0 && <span className="font-normal text-slate-500"> · {optionCount} option group{optionCount === 1 ? "" : "s"}</span>}
        </p>
        {!readOnly && imageFailed && <Link href={editHref} className={`mt-2 rounded text-xs font-semibold text-red-700 underline ${focusRing}`}>Retry image upload</Link>}

        {!readOnly && (
          <div className="mt-auto flex items-center justify-between pt-3">
            <button
              type="button"
              role="switch"
              aria-checked={product.isAvailable}
              aria-label={`${name} is active`}
              onClick={() => onToggleActive(product.id, product.isAvailable)}
              disabled={mutating}
              className={`-ml-1 inline-flex min-h-10 items-center gap-2 rounded-lg px-1 text-xs font-medium text-slate-700 ${focusRing}`}
            >
              <span aria-hidden="true" className={`relative h-5 w-9 rounded-full transition-colors ${product.isAvailable ? "bg-orange-600" : "bg-slate-300"}`}>
                <span className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${product.isAvailable ? "translate-x-4" : ""}`} />
              </span>
              {product.isAvailable ? "Active" : "Inactive"}
            </button>
            <button
              type="button"
              aria-pressed={product.featured}
              aria-label={`Feature ${name}`}
              title={product.featured ? "Remove from featured" : "Add to featured"}
              onClick={() => onToggleFeatured(product.id, product.featured)}
              disabled={mutating}
              className={`-mr-1.5 flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-orange-50 ${product.featured ? "text-orange-600" : "text-slate-400 hover:text-orange-600"} ${focusRing}`}
            >
              <Star aria-hidden="true" className={`h-5 w-5 ${product.featured ? "fill-current" : ""}`} />
            </button>
          </div>
        )}
      </div>

      {mutating && (
        <div role="status" className="absolute inset-0 z-30 flex items-center justify-center gap-2 rounded-2xl bg-white/75 text-sm font-semibold text-slate-700">
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> Saving…
        </div>
      )}
    </article>
  );
}
