"use client";

import {useState, type FormEvent} from "react";
import {Gift, LoaderCircle, Percent, Tag} from "lucide-react";
import {SaleProducts} from "@/components/store/promotions/SaleProducts";
import {focusRing, FormCard, FormField, inputClass, SwitchField} from "@/components/store/StoreFormFields";
import {DateInput} from "@/components/ui/DateInput";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useStoreWording} from "@/hooks/useStoreWording";
import type {StoreSaleChoices} from "@/services/store/storeSaleClientService";
import {STORE_SALE_LIMITS, storeSaleStatus, type StoreSale} from "@/types/storeSale";
import {formatMoney} from "@/utils/formatMoney";
import {datesProblem, fromLocalInput, timeZoneNote, toLocalInput} from "@/utils/homeBanners";
import {formatProductName} from "@/utils/productDisplay";
import {offerOf, offerProblem, saleIdeas, saleOfferText, salePrice, startsLater, tooCheapFor, type SaleIdea, type SaleInput, type SaleOffer} from "@/utils/storeSales";

const OFFERS = [
  {value: "percent", label: "Percent off", detail: "20% off the price", icon: Percent},
  {value: "dollars", label: "Dollars off", detail: "$2 off the price", icon: Tag},
  {value: "bogo", label: "Buy 1, get 1 free", detail: "Every second one is free", icon: Gift},
] as const;

interface SaleFormProps {
  choices: StoreSaleChoices;
  /** The sale to change, or one to use again. */
  from: StoreSale | null;
  isNew: boolean;
  /** Chosen from the start, when the store comes from a product. */
  productId: string | null;
  /** Should throw when saving fails. */
  onSave: (sale: SaleInput) => Promise<void>;
}

export function SaleForm({choices, from, isNew, productId, onSave}: SaleFormProps) {
  const wording = useStoreWording();
  const {confirm} = useConfirmation();
  const started = !isNew && from !== null && storeSaleStatus(from, choices.loadedAt) === "live";
  const [idea, setIdea] = useState<SaleIdea | null>(null);
  const [name, setName] = useState(from?.name ?? "");
  const [offer, setOffer] = useState<SaleOffer>(from ? offerOf(from) : "percent");
  const [value, setValue] = useState(String(from?.discountPercentage ?? from?.discountAmount ?? ""));
  const [productIds, setProductIds] = useState(() => {
    const known = new Set(choices.products.filter((product) => !product.saleId || (!isNew && product.saleId === from?.id)).map(({id}) => id));
    return (from?.productIds ?? (productId ? [productId] : [])).filter((id) => known.has(id));
  });
  const [starts, setStarts] = useState(isNew ? "" : toLocalInput(from?.startsAt ?? null));
  const [ends, setEnds] = useState(isNew ? "" : toLocalInput(from?.endsAt ?? null));
  /* Customers are told once, so afterwards there is nothing to choose. */
  const told = !isNew && from !== null && ["sent", "skipped", "nobody"].includes(from.news);
  const [tell, setTell] = useState(isNew || from?.news === "waiting");
  const [errors, setErrors] = useState<{name?: string; value?: string; products?: string; ends?: string}>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const products = choices.products.filter(({id}) => productIds.includes(id));
  const example = products.find(({price}) => offer === "bogo" ? price > 0 : salePrice(price, offer, value) < price);

  const pick = (next: SaleIdea) => {
    const dates = next.dates(new Date());
    setIdea(next);
    setName(next.name);
    setOffer(next.offer);
    setValue(next.value ?? "");
    setStarts(dates.starts && dates.starts > new Date() ? toLocalInput(dates.starts.toISOString()) : "");
    setEnds(toLocalInput(dates.ends?.toISOString() ?? null));
    setErrors({});
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const wrongValue = offerProblem(offer, value);
    const cheap = tooCheapFor(products, offer, value);
    const wrongDates = datesProblem(starts, ends, true);
    const next = {
      ...(name.trim() ? {} : {name: "Give the sale a name."}),
      ...(wrongValue ? {value: wrongValue} : {}),
      ...(!products.length ? {products: `Choose at least one ${wording.item}.`}
        : products.length > STORE_SALE_LIMITS.products ? {products: `Choose up to ${STORE_SALE_LIMITS.products}.`}
          : cheap ? {products: `$${Number(value).toFixed(2)} off is too much for ${formatProductName(cheap.name)}, which costs ${formatMoney(cheap.price)}. Leave it out or take off less.`} : {}),
      ...(wrongDates ? {ends: wrongDates} : {}),
    };
    setErrors(next);
    setError("");
    const problem = Object.keys(next)[0];
    if (problem) {
      document.getElementById(`sale-${problem}`)?.focus();
      return;
    }
    const sale: SaleInput = {
      name: name.trim(),
      type: offer === "bogo" ? "bogo" : "discount",
      discountPercentage: offer === "percent" ? Number(value) : null,
      discountAmount: offer === "dollars" ? Math.round(Number(value) * 100) / 100 : null,
      productIds: products.map(({id}) => id),
      /* The field has no seconds, so an unchanged time keeps its saved value. */
      startsAt: !isNew && starts === toLocalInput(from?.startsAt ?? null) ? from?.startsAt ?? null : fromLocalInput(starts),
      endsAt: !isNew && ends === toLocalInput(from?.endsAt ?? null) ? from?.endsAt ?? null : fromLocalInput(ends),
      tellCustomers: tell,
    };
    if (!started) {
      const later = startsLater(sale);
      const agreed = await confirm({
        title: later ? "Plan this sale?" : "Start this sale now?",
        message: `${saleOfferText(sale)} on ${products.length} ${products.length === 1 ? wording.item : wording.items}. Your ${wording.business} pays for the discount. ${later ? "It starts by itself on its date." : "Customers see it in the app right away."}`,
        confirmLabel: later ? "Plan sale" : "Start sale",
        cancelLabel: "Not yet",
      });
      if (!agreed) return;
    }
    setSaving(true);
    try {
      await onSave(sale);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The sale could not be saved. Please try again.");
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={(event) => void save(event)}>
      <fieldset disabled={saving} className="min-w-0 space-y-5">
        {isNew && !from && (
          <FormCard title="Pick an idea" description="LIA fills in the form for you. Change anything you like.">
            <div className="flex flex-wrap gap-2">
              {saleIdeas(wording.kind).map((option) => (
                <button key={option.name} type="button" aria-pressed={idea === option} onClick={() => pick(option)} className={`h-11 rounded-full border px-4 text-sm font-medium transition-colors ${focusRing} ${idea === option ? "border-orange-500 bg-orange-50 text-orange-800" : "border-slate-200 bg-white text-slate-800 hover:border-orange-300 hover:bg-orange-50"}`}>{option.name}</button>
              ))}
            </div>
          </FormCard>
        )}

        <FormCard title="What customers get">
          <FormField id="sale-name" label="Name of the sale" hint="Customers see it in the message about this sale." error={errors.name}>
            {(control) => <input {...control} value={name} maxLength={STORE_SALE_LIMITS.name} placeholder="Weekend sale" onChange={(event) => { setName(event.target.value); setErrors({...errors, name: undefined}); }} className={inputClass} />}
          </FormField>
          <div role="radiogroup" aria-label="Kind of offer" className="grid gap-2 sm:grid-cols-3">
            {OFFERS.map(({value: option, label, detail, icon: Icon}) => (
              <label key={option} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-3.5 text-sm transition-colors hover:border-orange-300 has-[:checked]:border-orange-500 has-[:checked]:bg-orange-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-orange-500">
                <input type="radio" name="sale-offer" checked={offer === option} onChange={() => { if (option !== "bogo" && offer !== option) setValue(""); setOffer(option); setErrors({...errors, value: undefined, products: undefined}); }} className="sr-only" />
                <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-orange-600" />
                <span><span className="block font-medium text-slate-900">{label}</span><span className="block text-slate-500">{detail}</span></span>
              </label>
            ))}
          </div>
          {offer !== "bogo" && (
            <FormField id="sale-value" label="How much off?" error={errors.value}>
              {(control) => (
                <span className="relative block sm:max-w-44">
                  <span aria-hidden="true" className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-sm text-slate-500 ${offer === "percent" ? "right-4" : "left-4"}`}>{offer === "percent" ? "%" : "$"}</span>
                  <input {...control} inputMode={offer === "percent" ? "numeric" : "decimal"} autoComplete="off" value={value} placeholder={offer === "percent" ? "20" : "2.00"} onChange={(event) => { setValue(event.target.value); setErrors({...errors, value: undefined, products: undefined}); }} className={`${inputClass} tabular-nums ${offer === "dollars" ? "!pl-8" : "!pr-9"}`} />
                </span>
              )}
            </FormField>
          )}
          {example && (
            <p className="rounded-xl bg-orange-50 p-3.5 text-sm text-slate-800">
              {offer === "bogo"
                ? <>For 2 of {formatProductName(example.name)}, customers pay <strong>{formatMoney(example.price)}</strong> in place of {formatMoney(example.price * 2)}.{wording.kind === "restaurant" && " Extras are still paid on both."}</>
                : <>{formatProductName(example.name)} costs <strong>{formatMoney(salePrice(example.price, offer, value))}</strong> in place of {formatMoney(example.price)}.</>}
            </p>
          )}
        </FormCard>

        <FormCard title={`Which ${wording.items}`}>
          <SaleProducts
            products={choices.products}
            categories={choices.categories}
            saleId={isNew ? null : from?.id ?? null}
            saleNames={new Map(choices.sales.map((sale) => [sale.id, sale.name]))}
            chosen={productIds}
            offer={offer}
            value={value}
            wording={wording}
            error={errors.products}
            onChange={(ids) => { setProductIds(ids); setErrors({...errors, products: undefined}); }}
          />
        </FormCard>

        <FormCard title="When" description={`Prices change by themselves at these times. ${timeZoneNote()}`}>
          <div className="grid gap-5 lg:grid-cols-2">
            <FormField id="sale-starts" label="Starts" optional hint={started ? "It already started." : "Leave empty to start now."}>
              {(control) => <DateInput {...control} type="datetime-local" disabled={started} value={starts} onChange={(event) => { setStarts(event.target.value); setErrors({...errors, ends: undefined}); }} className={inputClass} />}
            </FormField>
            <FormField id="sale-ends" label="Ends" optional hint="Leave empty to keep it on until you end it." error={errors.ends}>
              {(control) => <DateInput {...control} type="datetime-local" value={ends} onChange={(event) => { setEnds(event.target.value); setErrors({...errors, ends: undefined}); }} className={inputClass} />}
            </FormField>
          </div>
          {!told && <SwitchField label="Tell customers nearby" description={`One message a few minutes after it starts, to customers you can deliver to. Your ${wording.business} can send one every ${STORE_SALE_LIMITS.newsEveryDays} days.`} checked={tell} onChange={setTell} />}
        </FormCard>

        {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}
        <button type="submit" className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 sm:h-11 sm:w-auto ${focusRing}`}>
          {saving && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} {isNew ? "Save sale" : "Save changes"}
        </button>
      </fieldset>
    </form>
  );
}
