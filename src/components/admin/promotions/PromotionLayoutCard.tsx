"use client";

import {useState} from "react";
import {focusRing, FormCard, FormField, inputClass} from "@/components/store/StoreFormFields";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import {PROMOTION_LAYOUT_LIMITS, type HomePromotionLayout} from "@/types/homePromotion";

const range = ([least, most]: readonly [number, number]) => Array.from({length: most - least + 1}, (_, index) => least + index);

function result({cardsPerRow}: HomePromotionLayout, live: number): string {
  if (live === 0) return "No promotions show now.";
  const rows = Math.ceil(live / cardsPerRow);
  const cards = live === 1 ? "1 promotion shows" : `${live} promotions show`;
  return `${cards} now, in ${rows === 1 ? "1 row" : `${rows} rows`}.${rows > 1 ? " The first is below “Stores near you”. The others are lower on the page." : ""}`;
}

interface PromotionLayoutCardProps {
  saved: HomePromotionLayout;
  /** How many promotions customers see now. */
  live: number;
  writable: boolean;
  onSaved: () => Promise<void>;
}

/** How fast the promotion cards take turns, and how many go in a row. */
export function PromotionLayoutCard({saved, live, writable, onSaved}: PromotionLayoutCardProps) {
  const {showSuccess} = useSuccessToast();
  const [layout, setLayout] = useState(saved);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const changed = layout.cardSeconds !== saved.cardSeconds || layout.cardsPerRow !== saved.cardsPerRow;

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await adminWorkspaceClientService.saveHomePromotionLayout(layout);
      showSuccess("Saved. Customers see it in the app now.");
      await onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "This could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormCard title="How the cards move" description="The cards in a row take turns by themselves. Customers can swipe them too.">
      <fieldset disabled={!writable || saving} className="grid min-w-0 gap-5 sm:grid-cols-2">
        <FormField id="layout-seconds" label="Change cards every">
          {(control) => (
            <select {...control} value={layout.cardSeconds} onChange={(event) => setLayout({...layout, cardSeconds: Number(event.target.value)})} className={inputClass}>
              {range(PROMOTION_LAYOUT_LIMITS.cardSeconds).map((seconds) => <option key={seconds} value={seconds}>{seconds} seconds</option>)}
            </select>
          )}
        </FormField>
        <FormField id="layout-row" label="Cards in one row">
          {(control) => (
            <select {...control} value={layout.cardsPerRow} onChange={(event) => setLayout({...layout, cardsPerRow: Number(event.target.value)})} className={inputClass}>
              {range(PROMOTION_LAYOUT_LIMITS.cardsPerRow).map((cards) => <option key={cards} value={cards}>{cards === 1 ? "1 card, without moving" : `${cards} cards`}</option>)}
            </select>
          )}
        </FormField>
      </fieldset>
      <p role="status" className="text-sm text-slate-600">{result(layout, live)}</p>
      {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
      {writable && changed && (
        <div className="flex gap-3">
          <button type="button" disabled={saving} onClick={() => void save()} className={`h-11 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>{saving ? "Saving…" : "Save changes"}</button>
          <button type="button" disabled={saving} onClick={() => { setLayout(saved); setError(""); }} className={`h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 ${focusRing}`}>Discard</button>
        </div>
      )}
    </FormCard>
  );
}
