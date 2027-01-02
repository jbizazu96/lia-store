"use client";

import Image from "next/image";
import {ImageOff, Minus, Plus, Trash2} from "lucide-react";
import {ProductLink} from "@/components/customer/product/ProductLink";
import {ProductPrice} from "@/components/ui/ProductPrice";
import {promotionService} from "@/services/promotion/promotionService";
import type {Product} from "@/types/product";
import {formatProductName} from "@/utils/productDisplay";
import {getProductImageUrl} from "../../../../shared/product/productImageSelector";
import {isPurchasable} from "../../../../shared/store/storeCatalog";

interface StepperProps {
  name: string;
  quantity: number;
  most?: number;
  onAdd: () => void;
  onChange: (quantity: number) => void;
}

const stepButton = "flex h-9 w-9 items-center justify-center rounded-full text-slate-900 transition hover:bg-stone-100 disabled:text-slate-300 disabled:hover:bg-transparent";

/** The white "+", which opens into − 2 + once the product is in the cart. */
export function Stepper({name, quantity, most = 99, onAdd, onChange}: StepperProps) {
  if (quantity === 0) {
    return <button type="button" onClick={onAdd} aria-label={`Add ${name} to the cart`} className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-900 shadow-md ring-1 ring-black/5 transition hover:scale-105 hover:text-orange-700"><Plus className="h-5 w-5" /></button>;
  }
  return (
    <div className="flex items-center rounded-full bg-white shadow-md ring-1 ring-black/5">
      <button type="button" onClick={() => onChange(quantity - 1)} aria-label={quantity === 1 ? `Remove ${name} from the cart` : `One less ${name}`} className={stepButton}>
        {quantity === 1 ? <Trash2 className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
      </button>
      <span aria-live="polite" className="min-w-6 text-center text-sm font-bold tabular-nums text-slate-900">{quantity}</span>
      <button type="button" onClick={() => onChange(quantity + 1)} disabled={quantity >= most} aria-label={`One more ${name}`} className={stepButton}><Plus className="h-4 w-4" /></button>
    </div>
  );
}

export function SaleBadge({children}: {children: string}) {
  return <span className="inline-block rounded-md bg-orange-50 px-1.5 py-0.5 text-xs font-semibold text-orange-800">{children}</span>;
}

interface ProductTileProps {
  product: Product;
  quantity: number;
  onAdd: (product: Product) => void;
  onQuantity: (productId: string, quantity: number) => void;
  /* Its width in a row; a grid gives its own. */
  className?: string;
}

const Price = ({product}: {product: Product}) => {
  const price = promotionService.getDiscountedPrice(product.price, product.promotion);
  return (
    <p className="flex flex-wrap items-baseline gap-x-1.5">
      <ProductPrice price={price} className="!font-bold text-slate-900" />
      {price < product.price && <s className="text-xs text-slate-500">${product.price.toFixed(2)}</s>}
    </p>
  );
};

/** A product of a grocery store: picture, price, name, and the "+". */
export function ProductTile({product, quantity, onAdd, onQuantity, className = ""}: ProductTileProps) {
  const name = formatProductName(product.name);
  const image = getProductImageUrl(product, "card");
  const offer = promotionService.getOffer(product);
  return (
    <article className={`relative ${className}`}>
      <ProductLink product={product} className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2">
        <div className="relative aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-white transition group-hover:border-slate-300 group-hover:shadow-md">
          {image
            ? <Image src={image} alt="" fill sizes="(max-width: 640px) 45vw, 220px" className="object-contain p-3 mix-blend-multiply transition duration-300 group-hover:scale-[1.03]" />
            : <ImageOff className="absolute inset-0 m-auto h-8 w-8 text-slate-300" aria-hidden="true" />}
        </div>
        <div className="mt-2 space-y-0.5">
          <Price product={product} />
          <h3 className="line-clamp-2 text-sm font-medium leading-5 text-slate-900">{name}</h3>
          {Boolean(product.size?.value) && <p className="text-xs text-slate-500">{product.size?.value} {product.size?.unit}</p>}
          {offer && <SaleBadge>{offer}</SaleBadge>}
        </div>
      </ProductLink>
      {/* As high as the picture, so that the button sits in its corner. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex aspect-square items-end justify-end p-2">
        {isPurchasable(product)
          ? <div className="pointer-events-auto"><Stepper name={name} quantity={quantity} most={product.stock} onAdd={() => onAdd(product)} onChange={(next) => onQuantity(product.id, next)} /></div>
          : <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 shadow-sm ring-1 ring-black/5">Not available</span>}
      </div>
    </article>
  );
}

/** A restaurant's dish. It may need choices, so it always opens first. */
export function DishTile({product, className = ""}: {product: Product; className?: string}) {
  const image = getProductImageUrl(product, "card");
  const offer = promotionService.getOffer(product);
  return (
    <ProductLink product={product} className={`group flex min-h-32 overflow-hidden rounded-2xl border border-slate-200 bg-white outline-none transition hover:border-slate-300 hover:shadow-md focus-visible:ring-2 focus-visible:ring-orange-600 ${className}`}>
      <div className="min-w-0 flex-1 space-y-1 p-4">
        <h3 className="line-clamp-2 font-semibold leading-5 text-slate-900">{formatProductName(product.name)}</h3>
        {product.description && <p className="line-clamp-2 text-sm leading-5 text-slate-600">{product.description}</p>}
        <Price product={product} />
        {isPurchasable(product) ? offer && <SaleBadge>{offer}</SaleBadge> : <p className="text-xs font-semibold text-slate-500">Not available</p>}
      </div>
      <div className="relative w-32 shrink-0 bg-stone-100">
        {image && <Image src={image} alt="" fill sizes="128px" className="object-cover" />}
        {isPurchasable(product) && <span aria-hidden="true" className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-900 shadow-md ring-1 ring-black/5 group-hover:text-orange-700"><Plus className="h-5 w-5" /></span>}
      </div>
    </ProductLink>
  );
}
