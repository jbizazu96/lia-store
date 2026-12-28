"use client";

/*
|--------------------------------------------------------------------------
| Product Promotion Section
|--------------------------------------------------------------------------
|
| Promotion editor for ProductForm: type, discount, dates and the wording
| customers see. This component contains no Firestore logic.
|
*/

import {useState} from "react";
import {Gift, Tag, Trash2, Truck} from "lucide-react";
import {PRODUCT_PROMOTION_TYPES} from "@/config/productFormOptions";
import {promotionService} from "@/services/promotion/promotionService";
import type {Promotion} from "@/types/promotion";
import {formatMoney} from "@/utils/formatMoney";
import {FormField, SwitchField, focusRing, inputClass} from "@/components/store/StoreFormFields";

interface ProductPromotionSectionProps {
  promotion: Promotion | null;
  price: number;
  onChange: (promotion: Promotion | null) => void;
}

type PromotionDateField = "startsAt" | "endsAt";

const TYPE_DETAILS = {
  discount: {icon: Tag, description: "Lower the price"},
  bogo: {icon: Gift, description: "Two for one"},
  free_shipping: {icon: Truck, description: "No delivery fee"},
} as const;

function getLocalDateTimeParts(value: string | null | undefined): {date: string; time: string} {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return {date: "", time: ""};
  const pad = (number: number) => String(number).padStart(2, "0");
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}

export function ProductPromotionSection({promotion, price, onChange}: ProductPromotionSectionProps) {
  const [chosenUnit, setChosenUnit] = useState<"percent" | "amount" | null>(null);
  const discountUnit = promotion?.discountAmount !== undefined
    ? "amount"
    : promotion?.discountPercentage !== undefined ? "percent" : chosenUnit ?? "percent";

  const update = (updates: Partial<Promotion>) => {
    if (promotion) onChange({...promotion, ...updates});
  };

  const updateDate = (field: PromotionDateField, nextDate?: string, nextTime?: string) => {
    const current = getLocalDateTimeParts(promotion?.[field]);
    const date = nextDate ?? current.date;
    const time = (nextTime ?? current.time) || "00:00";
    update({[field]: date ? new Date(`${date}T${time}`).toISOString() : null});
  };

  const selectType = (type: Promotion["type"]) => {
    const labelFor = (value: Promotion["type"]) => PRODUCT_PROMOTION_TYPES.find((option) => option.value === value)?.label ?? "Promotion";
    /* A title the store has not changed follows the type. */
    const keepsTitle = promotion && promotion.title !== labelFor(promotion.type);
    onChange({
      id: promotion?.id ?? `promotion-${crypto.randomUUID()}`,
      title: keepsTitle ? promotion.title : labelFor(type),
      description: promotion?.description ?? "",
      imageUrl: promotion?.imageUrl ?? "",
      type,
      isActive: promotion?.isActive ?? true,
      startsAt: promotion?.startsAt ?? null,
      endsAt: promotion?.endsAt ?? null,
      discountPercentage: type === "discount" ? promotion?.discountPercentage : undefined,
      discountAmount: type === "discount" ? promotion?.discountAmount : undefined,
    });
  };

  const setDiscount = (unit: "percent" | "amount", value: number | undefined) => {
    setChosenUnit(unit);
    update({discountPercentage: unit === "percent" ? value : undefined, discountAmount: unit === "amount" ? value : undefined});
  };

  /* Ignores the dates and switch, so a scheduled sale still shows its price. */
  const salePrice = promotionService.getDiscountedPrice(price, promotion && {...promotion, isActive: true, startsAt: null, endsAt: null});

  return (
    <div className="space-y-5">
      <div role="group" aria-label="Promotion type" className="grid gap-2 sm:grid-cols-3">
        {PRODUCT_PROMOTION_TYPES.map((option) => {
          const {icon: Icon, description} = TYPE_DETAILS[option.value];
          const selected = promotion?.type === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => selectType(option.value)}
              className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${focusRing} ${selected ? "border-orange-500 bg-orange-50" : "border-slate-200 hover:border-orange-300 hover:bg-orange-50/60"}`}
            >
              <Icon aria-hidden="true" className={`h-5 w-5 shrink-0 ${selected ? "text-orange-600" : "text-slate-400"}`} />
              <span className="min-w-0 text-sm">
                <span className="block font-medium text-slate-900">{option.label}</span>
                <span className="block text-slate-500">{description}</span>
              </span>
            </button>
          );
        })}
      </div>

      {promotion && (
        <>
          {promotion.type === "discount" && (
            <div>
              <FormField id="promotion-discount" label="How much off?" hint={price > 0 && salePrice < price ? `Customers pay ${formatMoney(salePrice)} instead of ${formatMoney(price)}.` : undefined}>
                {(control) => (
                  <div className="flex max-w-sm gap-2">
                    <input
                      {...control}
                      type="number"
                      inputMode="decimal"
                      min="0"
                      max={discountUnit === "percent" ? 100 : undefined}
                      step="0.01"
                      value={(discountUnit === "percent" ? promotion.discountPercentage : promotion.discountAmount) ?? ""}
                      onChange={(event) => {
                        const value = Number.parseFloat(event.target.value);
                        setDiscount(discountUnit, Number.isFinite(value) ? value : undefined);
                      }}
                      onWheel={(event) => event.currentTarget.blur()}
                      placeholder={discountUnit === "percent" ? "20" : "5.00"}
                      className={inputClass}
                    />
                    <div role="group" aria-label="Discount in" className="flex shrink-0 rounded-xl bg-slate-100 p-1">
                      {(["percent", "amount"] as const).map((unit) => (
                        <button
                          key={unit}
                          type="button"
                          aria-pressed={discountUnit === unit}
                          aria-label={unit === "percent" ? "Percent" : "Dollars"}
                          onClick={() => {if (unit !== discountUnit) setDiscount(unit, undefined);}}
                          className={`w-11 rounded-lg text-sm font-semibold transition-colors ${focusRing} ${discountUnit === unit ? "bg-white text-orange-700 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                        >
                          {unit === "percent" ? "%" : "$"}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </FormField>
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField id="promotion-title" label="Promotion title">
              {(control) => <input {...control} type="text" value={promotion.title} onChange={(event) => update({title: event.target.value})} placeholder="e.g., Summer Sale" className={inputClass} />}
            </FormField>
            <FormField id="promotion-description" label="Description" optional>
              {(control) => <input {...control} type="text" value={promotion.description} onChange={(event) => update({description: event.target.value})} placeholder="A short line about the offer" className={inputClass} />}
            </FormField>
            {([
              {field: "startsAt", label: "Starts", hint: "Leave empty to start now."},
              {field: "endsAt", label: "Ends", hint: "Leave empty for no end date."},
            ] as const).map(({field, label, hint}) => {
              const value = getLocalDateTimeParts(promotion[field]);
              return (
                <FormField key={field} id={`promotion-${field}`} label={label} optional hint={hint}>
                  {(control) => (
                    <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2">
                      <input {...control} type="date" value={value.date} onChange={(event) => updateDate(field, event.target.value)} className={inputClass} />
                      <input type="time" aria-label={`${label} time`} disabled={!value.date} value={value.time} onChange={(event) => updateDate(field, undefined, event.target.value)} className={inputClass} />
                    </div>
                  )}
                </FormField>
              );
            })}
          </div>

          <div className="space-y-4 border-t border-slate-100 pt-5">
            <SwitchField label="Promotion is on" description="Turn it off to pause without losing these details." checked={promotion.isActive !== false} onChange={(isActive) => update({isActive})} />
            <button type="button" onClick={() => {setChosenUnit(null); onChange(null);}} className={`-ml-2 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-red-700 hover:bg-red-50 ${focusRing}`}>
              <Trash2 aria-hidden="true" className="h-4 w-4" /> Remove promotion
            </button>
          </div>
        </>
      )}
    </div>
  );
}
