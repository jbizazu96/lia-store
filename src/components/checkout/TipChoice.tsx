"use client";

import {useId} from "react";
import {TIP_CHOICES_CENTS} from "../../../shared/utils/tip";
import {textField} from "./CheckoutBox";

export interface Tip {
  choice: number | "other";
  typed: string;
}

interface TipChoiceProps {
  tip: Tip;
  /* Null when the typed amount can't be used. */
  cents: number | null;
  onChange: (tip: Tip) => void;
}

/** The driver's tip. */
export function TipChoice({tip, cents, onChange}: TipChoiceProps) {
  const id = useId();
  return (
    <div className="border-t border-slate-200 py-5">
      <div className="flex justify-between gap-4 text-[15px]"><h3 className="font-semibold">Driver tip</h3><p className="tabular-nums">${((cents ?? 0) / 100).toFixed(2)}</p></div>
      <div role="group" aria-label="Driver tip" className="mt-3 grid grid-cols-4 rounded-full bg-stone-200/70 p-1">
        {[...TIP_CHOICES_CENTS, "other" as const].map((choice) => (
          <button key={choice} type="button" aria-pressed={tip.choice === choice} onClick={() => onChange({...tip, choice})} className={`h-10 rounded-full text-sm font-semibold tabular-nums outline-none transition focus-visible:ring-2 focus-visible:ring-orange-600 ${tip.choice === choice ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>{choice === "other" ? "Other" : `$${(choice / 100).toFixed(2)}`}</button>
        ))}
      </div>
      {tip.choice === "other" && (
        <div className="mt-3">
          <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">Tip in dollars</label>
          <input id={id} type="text" inputMode="decimal" maxLength={7} placeholder="0.00" value={tip.typed} onChange={(event) => onChange({...tip, typed: event.target.value})} aria-invalid={cents === null} className={`${textField} h-11`} />
          {cents === null && <p className="mt-1.5 text-sm font-medium text-red-700">Enter a tip between $0 and $500.</p>}
        </div>
      )}
      <p className="mt-3 text-sm leading-5 text-slate-600">All of it goes to your driver.</p>
    </div>
  );
}
