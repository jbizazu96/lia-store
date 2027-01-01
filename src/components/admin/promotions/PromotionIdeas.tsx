"use client";

import {useState} from "react";
import {AdminFormCard} from "@/components/admin/AdminFormCard";
import {bannerBackground, BannerPicture} from "@/components/admin/promotions/BannerParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {PROMOTION_IDEAS, type PromotionIdea} from "@/utils/promotionIdeas";
import {PROMOTION_PICTURES} from "../../../../shared/config/promotionLooks";

/** Ready promotions. Picking one fills in the form; picking another starts over. */
export function PromotionIdeas({picked, onPick}: {picked: PromotionIdea | null; onPick: (idea: PromotionIdea) => void}) {
  const [open, setOpen] = useState(true);
  if (picked && !open) {
    return (
      <section aria-label="Ready promotion" className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200/80 bg-white p-4 sm:px-5">
        <p className="text-sm text-slate-600">Filled in from <span className="font-semibold text-slate-900">{picked.name}</span>. Change anything you like.</p>
        <button type="button" onClick={() => setOpen(true)} className={`h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 ${focusRing}`}>Pick another</button>
      </section>
    );
  }
  return (
    <AdminFormCard title="Pick a promotion" description="LIA fills in the form for you. Or write your own title below.">
      {PROMOTION_IDEAS.map(({group, ideas}) => (
        <div key={group}>
          <h3 className="mb-2 text-sm font-medium text-slate-700">{group}</h3>
          <div className="flex flex-wrap gap-2">
            {ideas.map((idea) => (
              <button
                key={idea.name}
                type="button"
                aria-pressed={picked === idea}
                onClick={() => { onPick(idea); setOpen(false); }}
                className={`flex min-h-11 items-center gap-2.5 rounded-xl border py-1.5 pl-1.5 pr-3.5 text-left text-sm font-medium text-slate-800 transition-colors ${picked === idea ? "border-orange-400 bg-orange-50" : "border-slate-200 hover:bg-slate-50"} ${focusRing}`}
              >
                <span aria-hidden="true" style={bannerBackground(idea.theme ?? PROMOTION_PICTURES[idea.picture].theme)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"><BannerPicture picture={idea.picture} className="h-6 w-6" /></span>
                {idea.name}
              </button>
            ))}
          </div>
        </div>
      ))}
    </AdminFormCard>
  );
}
