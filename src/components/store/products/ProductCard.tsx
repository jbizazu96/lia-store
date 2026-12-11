"use client";

/*
  Compact product card with proper image fit.
  Shows stock with color indicators and quick action buttons.
*/

import {
  productImageSelector,
} from "@/services/product/productImageSelector";
import {
  promotionService,
} from "@/services/promotion/promotionService";
import {useEffect, useRef, useState} from "react";
import {motion, AnimatePresence} from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import {useStoreWording} from "@/hooks/useStoreWording";
import {
  Edit2,
  Trash2,
  Star,
  Package,
  DollarSign,
  MoreVertical,
  Copy,
} from "lucide-react";
import type {
  Product,
} from "@/types/product";
import {
  formatProductName,
} from "@/utils/productDisplay";

interface ProductCardProps {
  product: Product;
  onToggleActive: (id: string, current: boolean) => void;
  onToggleFeatured: (id: string, current: boolean) => void;
  onDelete: (id: string) => void;
  onDuplicate?: (product: Product) => void;
  categoryName?: string;
  mutating?: boolean;
  selected?: boolean;
  onSelectionChange?: (selected: boolean) => void;
  readOnly?: boolean;
}

export function ProductCard({
  product,
  onToggleActive,
  onToggleFeatured,
  onDelete,
  onDuplicate,
  categoryName,
  mutating = false,
  selected = false,
  onSelectionChange,
  readOnly = false,
}: ProductCardProps) {
  const wording = useStoreWording();
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showMenu) return;

    const closeMenu = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    const closeOnScroll = () => setShowMenu(false);

    document.addEventListener("pointerdown", closeMenu);
    window.addEventListener("scroll", closeOnScroll, true);

    return () => {
      document.removeEventListener("pointerdown", closeMenu);
      window.removeEventListener("scroll", closeOnScroll, true);
    };
  }, [showMenu]);

  // Format price
  const formatPrice = (price: number) => {
    return `$${price.toFixed(2)}`;
  };

  // Check if product is on sale
  const discountedProductPrice = promotionService.getDiscountedPrice(
    product.price,
    product.promotion
  );
  const isOnSale = discountedProductPrice < product.price;
  const hasActivePromotion = promotionService.isActive(product.promotion);
  const isOutOfStock = product.stock <= 0;
  const lowStockThreshold = product.lowStockThreshold ?? 10;

  // Get stock color based on quantity
  const getStockColor = (stock: number) => {
    if (stock > lowStockThreshold) return "bg-green-500 text-white";
    if (stock > 0) return "bg-orange-500 text-white";
    return "bg-red-500 text-white";
  };

  // Get stock label
  const getStockLabel = (stock: number) => {
    if (stock > lowStockThreshold) return wording.inStock;
    if (stock > 0) return wording.lowStock;
    return wording.outOfStock;
  };

  // Toggle menu
  const toggleMenu = () => setShowMenu(!showMenu);

  return (
    <motion.div
      initial={{opacity: 0, scale: 0.95}}
      animate={{opacity: 1, scale: 1}}
      whileHover={{y: -2}}
      className={`relative overflow-visible rounded-xl border shadow-sm transition hover:shadow-md ${isOutOfStock ? "border-slate-300 bg-slate-100 opacity-70" : "border-gray-100 bg-white"}`}
    >
      {/* Image - Fixed ratio with object-cover */}
      <div className={`relative w-full aspect-square overflow-visible rounded-t-xl ${isOutOfStock ? "bg-slate-200" : "bg-gray-50"}`}>
        {!readOnly && onSelectionChange && <label className="absolute bottom-1.5 right-1.5 z-30 flex h-8 w-8 items-center justify-center rounded-full bg-white shadow"><input type="checkbox" checked={selected} onChange={(event) => onSelectionChange(event.target.checked)} className="h-4 w-4 accent-orange-500" aria-label={`Select ${product.name}`} /></label>}
        {product.imageUrl ? (
          <Image
            src={productImageSelector.getUrl(
              product,
              "card"
            )}
            alt={formatProductName(product.name)}
            fill
            className={`object-contain p-2 ${isOutOfStock ? "grayscale" : ""}`}
            sizes="(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 20vw"
            priority={false}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-10 h-10 text-gray-300" />
          </div>
        )}

        {/* Product status badges */}
        <div className="absolute left-1.5 top-1.5 z-10 flex max-w-[70%] flex-wrap gap-1">
          {product.featured && (
            <div className="flex items-center gap-0.5 rounded-full bg-yellow-400 px-1.5 py-0.5 text-[10px] font-bold text-white">
              <Star className="h-2.5 w-2.5 fill-white" />
              Featured
            </div>
          )}

          {isOnSale && (
            <div className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
              Sale
            </div>
          )}

          {hasActivePromotion && (
            <div className="max-w-[100px] truncate rounded-full bg-orange-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {promotionService.getLabel(product.promotion)}
            </div>
          )}
          {product.imageStatus && product.imageStatus !== "ready" && product.imageStatus !== "none" && (
            <div className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold text-white ${product.imageStatus === "failed" ? "bg-red-600" : "bg-sky-600"}`}>
              {product.imageStatus === "failed" ? "Image failed" : "Image processing"}
            </div>
          )}
        </div>

        {/* Stock Badge - Bottom Left with color */}
        <div className={`absolute bottom-1.5 left-1.5 px-1.5 py-0.5 text-[10px] font-medium rounded-full flex items-center gap-1 ${getStockColor(product.stock)}`}>
          <Package className="w-2.5 h-2.5" />
          {wording.countsStock && <>
          <span>{product.stock}</span>
          <span className="opacity-80">•</span>
          </>}
          <span>{getStockLabel(product.stock)}</span>
        </div>

        {/* Three-dot Menu */}
        {!readOnly && <div ref={menuRef} className="absolute right-1.5 top-1.5 z-30">
          <button
            onClick={toggleMenu}
            disabled={mutating}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-md backdrop-blur-sm transition hover:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-1"
            aria-label={`${wording.Item} actions`}
            aria-expanded={showMenu}
          >
            <MoreVertical className="h-5 w-5 text-gray-700" />
          </button>

          <AnimatePresence>
            {showMenu && (
              <motion.div
                initial={{opacity: 0, scale: 0.95, y: -5}}
                animate={{opacity: 1, scale: 1, y: 0}}
                exit={{opacity: 0, scale: 0.95, y: -5}}
                className="absolute right-0 top-10 z-50 w-44 rounded-xl border border-gray-200 bg-white py-1.5 shadow-xl"
              >
                <Link
                  href={`/store/products/${product.id}`}
                  className="flex min-h-10 items-center gap-2 px-3 py-2 text-sm text-gray-700 transition hover:bg-gray-50"
                  onClick={() => setShowMenu(false)}
                >
                  <Edit2 className="h-4 w-4" />
                  Edit
                </Link>
                <button
                  onClick={() => {
                    onDuplicate?.(product);
                    setShowMenu(false);
                  }}
                  className="flex min-h-10 w-full items-center gap-2 px-3 py-2 text-sm text-gray-700 transition hover:bg-gray-50"
                >
                  <Copy className="h-4 w-4" />
                  Duplicate
                </button>
                <div className="border-t border-gray-100 my-0.5" />
                <button
                  onClick={() => {
                    onDelete(product.id);
                    setShowMenu(false);
                  }}
                  className="flex min-h-10 w-full items-center gap-2 px-3 py-2 text-sm text-red-600 transition hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Archive
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>}
      </div>

      {/* Info - Compact */}
      <div className="p-2.5">
        {/* Name & Category */}
        <div className="mb-1">
          <h3 className="font-semibold text-gray-800 text-xs truncate">
            {formatProductName(product.name)}
          </h3>
          <p className="text-[10px] text-gray-500 truncate">{categoryName || product.category}{!wording.countsStock && (product.optionGroupIds?.length ?? 0) > 0 ? ` · ${product.optionGroupIds?.length} option group${product.optionGroupIds?.length === 1 ? "" : "s"}` : ""}</p>
        </div>

        {/* Price & Size */}
        <div className="flex items-center gap-1.5 mb-1.5">
          <div className="flex items-center gap-0.5">
            <DollarSign className="w-2.5 h-2.5 text-gray-400" />
            {isOnSale ? (
              <>
                <span className="text-xs font-bold text-green-600">
                  {formatPrice(discountedProductPrice)}
                </span>
                <span className="text-[9px] text-gray-400 line-through">
                  {formatPrice(product.price)}
                </span>
              </>
            ) : (
              <span className="text-xs font-bold text-gray-800">
                {formatPrice(product.price)}
              </span>
            )}
          </div>
          {product.size &&
             product.size.value > 0 && (
            <span className="text-[9px] text-gray-500">
              {product.size.value}{product.size.unit}
            </span>
          )}
        </div>

        {/* Quick Actions - Two buttons side by side */}
        {!readOnly && <div className="flex items-center gap-1 pt-1 border-t border-gray-100">
          {/* Active/Inactive Button */}
          <button
            onClick={() => onToggleActive(product.id, product.isAvailable)}
            disabled={mutating}
            className={`flex-1 text-[10px] font-medium px-1.5 py-1 rounded-full transition ${
              product.isAvailable
                ? "bg-green-100 text-green-700 hover:bg-green-200"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
            aria-label={product.isAvailable ? `Deactivate ${wording.item}` : `Activate ${wording.item}`}
          >
            {product.isAvailable ? "Active" : "Inactive"}
          </button>
          
          {/* Feature Button */}
          <button
            onClick={() => onToggleFeatured(product.id, product.featured)}
            disabled={mutating}
            className={`flex-1 text-[10px] font-medium px-1.5 py-1 rounded-full transition flex items-center justify-center gap-0.5 ${
              product.featured
                ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-200"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
            aria-label={product.featured ? "Remove from featured" : "Add to featured"}
          >
            <Star className={`w-2.5 h-2.5 ${product.featured ? "fill-yellow-500" : ""}`} />
            {product.featured ? "Featured" : "Feature"}
          </button>

        </div>}
        {!readOnly && product.imageStatus === "failed" && <Link href={`/store/products/${product.id}`} className="mt-2 block rounded-full bg-red-50 px-2 py-1 text-center text-[10px] font-semibold text-red-700">Retry image upload</Link>}
      </div>
      {mutating && <div className="absolute inset-0 z-40 flex items-center justify-center rounded-xl bg-white/60 text-xs font-semibold text-gray-700 backdrop-blur-[1px]">Saving…</div>}
    </motion.div>
  );
}
