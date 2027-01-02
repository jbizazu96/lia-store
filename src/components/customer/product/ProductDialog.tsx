"use client";

import {useState} from "react";
import Image from "next/image";
import Link from "next/link";
import {ChevronRight, CircleCheckBig, Clock, ImageOff, Minus, Plus} from "lucide-react";
import {StoreProducts} from "@/components/customer/store/StoreProducts";
import {Dialog, mainButton} from "@/components/customer/ui/Dialog";
import {LongText} from "@/components/customer/ui/LongText";
import {SaleBadge} from "@/components/customer/ui/ProductTile";
import {Row} from "@/components/customer/ui/Row";
import {ProductPrice} from "@/components/ui/ProductPrice";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useProductDetails} from "@/hooks/useProductDetails";
import type {useStoreCart} from "@/hooks/useStoreCart";
import {lineTotal} from "@/services/product/lineTotal";
import {promotionService} from "@/services/promotion/promotionService";
import type {Product} from "@/types/product";
import {formatProductName} from "@/utils/productDisplay";
import {resolveStoreKind} from "../../../../shared/config/storeKinds";
import {initialMenuSelections, missingRequiredGroups, pickedMenuChoices, type MenuSelections} from "../../../../shared/product/menuSelections";
import {saleEnd} from "../../../../shared/product/saleEnd";
import {stockNote} from "../../../../shared/product/stockNote";
import {suggestionRows} from "../../../../shared/product/suggestionRows";
import {isPurchasable, type StoreCatalog} from "../../../../shared/store/storeCatalog";
import {choicesExtraPrice} from "../../../../shared/types/optionGroup";
import type {Store} from "../../../../shared/types/store";
import {MenuItemOptionsPicker} from "./MenuItemOptionsPicker";

interface ProductDialogProps {
  productId: string;
  /* What the page already has of it. */
  known: Product | null;
  catalog: Omit<StoreCatalog, "store"> & {store: Pick<Store, "id" | "name" | "storeKind">};
  cart: ReturnType<typeof useStoreCart>;
  /* Where the store's own page isn't behind the pop-up. */
  showsStore?: boolean;
  onClose: () => void;
}

/* What someone chose for one product. Another product starts again. */
interface Picked {
  id: string;
  quantity: number;
  selections: MenuSelections | null;
  note: string;
  showsMissing: boolean;
}
const nothing = (id: string): Picked => ({id, quantity: 1, selections: null, note: "", showsMissing: false});

/** "$0.24/oz", to compare two sizes. */
function unitPrice({size}: Product, price: number): string {
  if (!size?.unit || !(size.value > 1)) return "";
  const each = price / size.value;
  return each >= 0.01 ? `$${each.toFixed(2)}/${size.unit}` : "";
}

/** A product over the page: a grocery's details with others like it, or a dish with its choices. */
export function ProductDialog({productId, known, catalog: {store, categories, onSale}, cart, showsStore = false, onClose}: ProductDialogProps) {
  const {product: found, pictures, ready, gone, failed, retry} = useProductDetails(productId, known);
  const {showSuccess} = useSuccessToast();
  const [state, setState] = useState(() => nothing(productId));
  const picked = state.id === productId ? state : nothing(productId);
  const pick = (changes: Partial<Picked>) => setState({...picked, ...changes});

  const product = found?.storeId === store.id ? found : null;
  if (!product) {
    return (
      <Dialog title={failed ? "This didn't load" : gone || found ? "Not available anymore" : "Loading"} onClose={onClose}>
        {failed ? <><p className="mt-2 text-slate-600">Check your internet, then try again.</p><button type="button" onClick={retry} className={`${mainButton} mt-5 w-full`}>Try again</button></>
          : gone || found ? <p className="mt-2 text-slate-600">{store.name.trim()} doesn&apos;t have this right now.</p>
            : <div role="status" aria-label="Loading the product" className="mt-4 h-72 animate-pulse rounded-2xl bg-stone-100" />}
      </Dialog>
    );
  }

  const restaurant = resolveStoreKind(store.storeKind) === "restaurant";
  const name = formatProductName(product.name);
  const groups = restaurant ? product.optionGroups ?? [] : [];
  const selections = picked.selections ?? initialMenuSelections(groups);
  const missing = missingRequiredGroups(groups, selections);
  const stillToPick = missing.reduce((count, group) => count + group.minSelections - (selections[group.id]?.length ?? 0), 0);
  const choices = pickedMenuChoices(groups, selections);
  const price = promotionService.getDiscountedPrice(product.price, product.promotion);
  const offer = promotionService.getOffer(product);
  const ends = saleEnd(product);
  const buyable = isPurchasable(product);
  const inCart = restaurant ? 0 : cart.quantityOf(product.id);
  const most = Math.max(0, product.stock - inCart);
  const quantity = Math.min(picked.quantity, Math.max(1, most));
  const total = lineTotal({price: price + choicesExtraPrice(choices), quantity, choices, buyOneGetOne: promotionService.isBuyOneGetOne(product.promotion)});
  const size = product.size?.value ? `${product.size.value} ${product.size.unit}` : "";
  const facts = [product.brand, size, unitPrice(product, price)].filter(Boolean).join(" • ");
  const stock = restaurant ? null : stockNote(product.stock);
  const fresh = !restaurant && categories.find(({id}) => id === product.category)?.freshnessEligible;
  const rows = restaurant ? [] : suggestionRows(product, categories, onSale);

  const add = async () => {
    if (missing.length) {
      pick({showsMissing: true});
      document.getElementById(`option-group-${missing[0].id}`)?.scrollIntoView({behavior: "smooth", block: "start"});
      return;
    }
    if (!await cart.addSeveral(product, quantity, choices, product.allowSpecialInstructions && restaurant ? picked.note.trim() : "")) return;
    showSuccess(`${quantity > 1 ? `${quantity} × ` : ""}${name} added to cart.`);
    onClose();
  };
  const words = !buyable ? restaurant ? "Sold out" : "Not available"
    : most === 0 ? `All ${product.stock} are in your cart`
      : stillToPick ? `Make ${stillToPick} required ${stillToPick === 1 ? "choice" : "choices"}`
        : `Add to cart • $${total.toFixed(2)}`;

  const priceLine = (
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <ProductPrice price={price} className="!text-2xl !font-bold text-slate-900" />
      {price < product.price && <s className="text-slate-500">${product.price.toFixed(2)}</s>}
      {offer && <SaleBadge>{offer}</SaleBadge>}
    </p>
  );
  const saleEnds = ends && <p className="flex items-center gap-1.5 text-sm font-semibold text-orange-800"><Clock className="h-4 w-4 shrink-0" aria-hidden="true" />{ends}</p>;
  const from = showsStore && <Link href={`/store/${store.id}`} className="inline-flex max-w-full items-center gap-0.5 rounded text-sm font-semibold text-slate-900 underline decoration-slate-300 underline-offset-4 outline-none hover:decoration-slate-900 focus-visible:ring-2 focus-visible:ring-orange-600"><span className="truncate">{store.name.trim()}</span><ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" /></Link>;

  return (
    <Dialog
      title={name}
      onClose={onClose}
      ownTitle
      wide={!restaurant}
      page={productId}
      buttons={(
        <div className="flex w-full items-center gap-3">
          {buyable && most > 0 && (
            <div role="group" aria-label="How many" className="flex h-12 shrink-0 items-center rounded-full bg-stone-100">
              <button type="button" onClick={() => pick({quantity: quantity - 1})} disabled={quantity <= 1} aria-label="One less" className={step}><Minus className="h-[18px] w-[18px]" /></button>
              <span aria-live="polite" className="min-w-7 text-center font-bold tabular-nums">{quantity}</span>
              <button type="button" onClick={() => pick({quantity: quantity + 1})} disabled={quantity >= most} aria-label="One more" className={step}><Plus className="h-[18px] w-[18px]" /></button>
            </div>
          )}
          <button type="button" onClick={() => void add()} disabled={!buyable || most === 0 || (restaurant && !ready)} className={`${mainButton} min-w-0 flex-1 !px-4 ${restaurant ? "" : "md:ml-auto md:max-w-sm"}`}><span className="truncate">{words}</span></button>
        </div>
      )}
    >
      {restaurant ? (
        <div className="space-y-4">
          <div className="space-y-2 pr-12">
            <h2 className="text-balance text-[26px] font-bold leading-8 tracking-tight">{name}</h2>
            {from}
            {priceLine}
            {saleEnds}
          </div>
          {product.description && <LongText key={productId} text={product.description.trim()} lines={3} className="text-slate-600" />}
          {pictures.length > 0 && <Pictures key={productId} urls={pictures} name={name} dish />}
          {ready ? (groups.length > 0 || product.allowSpecialInstructions) && (
            <div className="pt-3">
              <MenuItemOptionsPicker
                groups={groups}
                selections={selections}
                onSelectionsChange={(next) => pick({selections: next})}
                allowSpecialInstructions={product.allowSpecialInstructions === true}
                specialInstructions={picked.note}
                onSpecialInstructionsChange={(note) => pick({note})}
                showMissing={picked.showsMissing}
                disabled={!buyable}
              />
            </div>
          ) : failed
            ? <p className="text-[15px] text-slate-600">The choices didn&apos;t load. <button type="button" onClick={retry} className="font-semibold text-slate-900 underline underline-offset-4">Try again</button></p>
            : <div role="status" aria-label="Loading the choices" className="h-32 animate-pulse rounded-2xl bg-stone-100" />}
        </div>
      ) : (
        <>
          <div className="grid gap-x-9 gap-y-5 md:grid-cols-2 md:pt-3">
            <Pictures key={productId} urls={pictures} name={name} />
            <div className="min-w-0 space-y-3 md:pr-10 md:pt-3">
              <h2 className="text-balance text-[26px] font-bold leading-8 tracking-tight">{name}</h2>
              {from}
              {priceLine}
              {facts && <p className="text-[15px] text-slate-600">{facts}</p>}
              {saleEnds}
              {stock && buyable && <p className={`flex items-center gap-2 text-sm font-semibold ${stock.low ? "text-orange-800" : "text-emerald-800"}`}><span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${stock.low ? "bg-orange-600" : "bg-emerald-600"}`} />{stock.text}</p>}
              {inCart > 0 && <p className="text-sm font-medium text-slate-600">{inCart} in your cart already</p>}
              {fresh && <p className="flex items-center gap-2 text-sm font-medium text-emerald-800"><CircleCheckBig className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />Freshness guaranteed or your money back</p>}
              {product.description && (
                <section className="border-t border-slate-200 pt-4">
                  <h3 className="text-lg font-bold tracking-tight">Details</h3>
                  <div className="mt-1"><LongText key={productId} text={product.description.trim()} lines={6} className="text-slate-700" /></div>
                </section>
              )}
            </div>
          </div>
          {rows.length > 0 && (
            <div className="mt-9 space-y-8">
              {rows.map(({id, title, products}) => <Row key={id} title={title}><StoreProducts products={products} cart={cart} inRow /></Row>)}
            </div>
          )}
        </>
      )}
    </Dialog>
  );
}

const step = "flex h-12 w-11 items-center justify-center rounded-full text-slate-900 outline-none transition hover:bg-stone-200 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-600 disabled:text-slate-400 disabled:hover:bg-transparent";

/* One picture large, and the others small below it. */
function Pictures({urls, name, dish = false}: {urls: string[]; name: string; dish?: boolean}) {
  const [shown, setShown] = useState(0);
  const url = urls[shown] ?? urls[0];
  return (
    <div className="min-w-0">
      <div className={`relative overflow-hidden rounded-2xl ${dish ? "aspect-[16/10] bg-stone-100" : "aspect-[4/3] bg-white md:aspect-square"}`}>
        {url
          ? <Image src={url} alt={name} fill sizes={dish ? "580px" : "(max-width: 768px) 92vw, 420px"} className={dish ? "object-cover" : "object-contain p-2"} />
          : <ImageOff className="absolute inset-0 m-auto h-10 w-10 text-slate-300" aria-hidden="true" />}
      </div>
      {urls.length > 1 && (
        <div className="mt-3 flex justify-center gap-2.5">
          {urls.map((each, index) => (
            <button key={each} type="button" onClick={() => setShown(index)} aria-label={`Picture ${index + 1} of ${urls.length}`} aria-pressed={index === shown} className={`relative h-14 w-14 overflow-hidden rounded-xl border bg-white outline-none transition focus-visible:ring-2 focus-visible:ring-orange-600 ${index === shown ? "border-slate-900" : "border-slate-200 hover:border-slate-400"}`}>
              <Image src={each} alt="" fill sizes="56px" className={dish ? "object-cover" : "object-contain p-1"} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
