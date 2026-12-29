"use client";
/* eslint-disable @next/next/no-img-element -- the photo has a private link that stops working after 10 minutes */

import {useState} from "react";
import {ImageOff} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";

/** The customer's photo. iPhone photos and old links may not open here. */
export function ClaimPhoto({url, onReload}: {url: string; onReload: () => void}) {
  const [brokenUrl, setBrokenUrl] = useState("");
  const link = `rounded font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`;

  if (brokenUrl === url) return (
    <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
      <ImageOff aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" />
      <p>This photo can’t be shown here. <a href={url} target="_blank" rel="noreferrer" className={link}>Open it</a> or <button data-admin-read-action type="button" onClick={onReload} className={link}>load it again</button>.</p>
    </div>
  );
  return (
    <a href={url} target="_blank" rel="noreferrer" aria-label="Open the customer’s photo" className={`block overflow-hidden rounded-xl bg-slate-100 ${focusRing}`}>
      <img src={url} alt="Sent by the customer with this claim" onError={() => setBrokenUrl(url)} className="mx-auto max-h-96 w-full object-contain" />
    </a>
  );
}
