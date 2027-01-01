"use client";

import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {CategoriesTab} from "@/components/admin/catalog/CategoriesTab";
import {SizesTab} from "@/components/admin/catalog/SizesTab";
import {StockAlertsTab} from "@/components/admin/catalog/StockAlertsTab";
import {TaxTypesTab} from "@/components/admin/catalog/TaxTypesTab";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {useAdminAccess} from "@/context/AdminAccessContext";

const TABS = [
  {value: "categories", label: "Categories", Content: CategoriesTab},
  {value: "sizes", label: "Sizes", Content: SizesTab},
  {value: "tax", label: "Tax types", Content: TaxTypesTab},
  {value: "stock", label: "Stock alerts", Content: StockAlertsTab},
];

/** What stores choose from when they add products. Each part says at the top how it stands. */
export function AdminCatalogView() {
  const router = useRouter();
  const pathname = usePathname();
  const requested = useSearchParams().get("tab");
  const {value: active, Content} = TABS.find((tab) => tab.value === requested) ?? TABS[0];
  const writable = useAdminAccess().canWrite("product_categories");

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Content writable={writable}>
        <FilterTabs label="Catalog sections" tabs={TABS} value={active} onChange={(value) => router.push(value === "categories" ? pathname : `${pathname}?tab=${value}`, {scroll: false})} />
      </Content>
    </div>
  );
}
