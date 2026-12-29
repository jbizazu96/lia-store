"use client";

import Link from "next/link";
import {usePathname, useSearchParams} from "next/navigation";
import {CategoriesTab} from "@/components/admin/catalog/CategoriesTab";
import {SizesTab} from "@/components/admin/catalog/SizesTab";
import {StockAlertsTab} from "@/components/admin/catalog/StockAlertsTab";
import {TaxTypesTab} from "@/components/admin/catalog/TaxTypesTab";
import {useAdminAccess} from "@/context/AdminAccessContext";

const TABS = [
  {value: "categories", label: "Categories", Content: CategoriesTab},
  {value: "sizes", label: "Sizes", Content: SizesTab},
  {value: "tax", label: "Tax types", Content: TaxTypesTab},
  {value: "stock", label: "Stock alerts", Content: StockAlertsTab},
];

export function AdminCatalogView() {
  const pathname = usePathname();
  const requested = useSearchParams().get("tab");
  const {value: active, Content} = TABS.find((tab) => tab.value === requested) ?? TABS[0];
  const writable = useAdminAccess().canWrite("product_categories");

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Catalog management</h1>
        <p className="mt-1 text-sm text-slate-500">What stores can choose from when they add products</p>
      </header>
      <nav aria-label="Catalog sections" className="-mx-4 overflow-x-auto border-b border-slate-200 px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        <ul className="flex gap-1">
          {TABS.map(({value, label}) => (
            <li key={value}>
              <Link
                href={value === "categories" ? pathname : `${pathname}?tab=${value}`}
                scroll={false}
                aria-current={value === active ? "page" : undefined}
                className={`flex h-12 items-center whitespace-nowrap border-b-2 px-3 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:px-4 ${value === active ? "border-orange-600 text-orange-700" : "border-transparent text-slate-600 hover:text-slate-900"}`}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <Content writable={writable} />
    </div>
  );
}
