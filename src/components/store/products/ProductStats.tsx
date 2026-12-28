"use client";

/*
  Headline product numbers. Counts that can be filtered live in ProductStatusTabs.
*/

import {Boxes, CircleDollarSign, Package, PackageX, Star} from "lucide-react";
import {useStoreWording} from "@/hooks/useStoreWording";
import type {StoreProductStats} from "@/hooks/useStoreProducts";
import {formatMoney} from "@/utils/formatMoney";

export function ProductStats({stats}: {stats: StoreProductStats}) {
  const wording = useStoreWording();
  const number = (value: number) => value.toLocaleString("en-US");

  const cards = wording.countsStock
    ? [
      {label: `Total ${wording.items}`, value: number(stats.totalProducts), icon: Package},
      {label: "Units in stock", value: number(stats.totalStock), icon: Boxes},
      {label: "Inventory value", value: formatMoney(stats.totalValue), icon: CircleDollarSign},
      {label: "Featured", value: number(stats.featuredProducts), icon: Star},
    ]
    : [
      {label: `Total ${wording.items}`, value: number(stats.totalProducts), icon: Package},
      {label: wording.outOfStock, value: number(stats.outOfStockProducts), icon: PackageX},
      {label: "Featured", value: number(stats.featuredProducts), icon: Star},
    ];

  return (
    <dl className={`grid grid-cols-2 gap-3 sm:gap-4 ${cards.length === 4 ? "lg:grid-cols-4" : "sm:grid-cols-3"}`}>
      {cards.map((card) => (
        <div key={card.label} className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4">
          <span aria-hidden="true" className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 sm:flex">
            <card.icon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <dt className="text-sm text-slate-500">{card.label}</dt>
            <dd className="mt-0.5 break-words text-lg font-bold tabular-nums tracking-tight text-slate-900 sm:text-xl">{card.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
