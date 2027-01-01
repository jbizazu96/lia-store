"use client";

import {useRef, useState, type ReactNode} from "react";
import Link from "next/link";
import {ListTree, Plus, SearchX} from "lucide-react";
import {Badge, CatalogHelp, EmptyList, KIND_BADGE, primaryButton, SearchBox, secondaryButton} from "@/components/admin/catalog/CatalogParts";
import {CategoryTile} from "@/components/admin/catalog/CategoryTile";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {LoadFailed, requestCardClass} from "@/components/admin/requests/RequestParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {CATEGORY_IDEAS} from "@/config/categoryIdeas";
import {categoryStoreKinds, STORE_KINDS, type StoreKind} from "@/config/storeKinds";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {getAdminCatalog, lastAdminCatalog} from "@/services/admin/adminCatalogService";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminCategory} from "@/types/adminCatalog";
import {categoryTaxSummary, matchesText, missingIdeas} from "@/utils/adminCatalog";
import {listPage} from "@/utils/listPage";

const PAGE_SIZE = 15;
const BASE = "/product-categories";

function CategoryCard({category, tax}: {category: AdminCategory; tax: string | null}) {
  return (
    <Link href={`${BASE}/${encodeURIComponent(category.id)}`} className={`group flex h-full flex-col items-center p-4 text-center transition-colors hover:border-orange-300 ${requestCardClass} ${tax ? "" : "!border-amber-300"} ${focusRing}`}>
      <CategoryTile name={category.name} image={category.iconUrl} />
      <span className="mt-2.5 flex flex-wrap justify-center gap-1">
        {categoryStoreKinds(category.storeKinds).map((kind) => <Badge key={kind} color={KIND_BADGE[kind].color}>{KIND_BADGE[kind].label}</Badge>)}
        {category.freshnessEligible && <Badge color="bg-green-100 text-green-800">Fresh</Badge>}
      </span>
      {tax
        ? <span className="mt-2.5 block max-w-full break-words text-xs text-slate-600">{tax}</span>
        : <span className="mt-2.5 block rounded-xl bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900">Needs a tax type</span>}
    </Link>
  );
}

export function CategoriesTab({writable, children}: {writable: boolean; /** The choice between the catalog's parts. */ children: ReactNode}) {
  const {showSuccess} = useSuccessToast();
  const {application: catalog, failed, busy, error, setError, reload} = useApplicationReview(getAdminCatalog, lastAdminCatalog);
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<StoreKind | "all">("all");
  const [requestedPage, setRequestedPage] = useState(1);
  const [finding, setFinding] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const all = catalog?.categories ?? [];
  const missing = missingIdeas(CATEGORY_IDEAS, all).reduce((total, {ideas}) => total + ideas.length, 0);
  const taxOf = (category: AdminCategory) => categoryTaxSummary(category, catalog?.taxTypes ?? []);
  const toFix = all.filter((category) => !taxOf(category));
  const fixed = (category: AdminCategory) => taxOf(category) ? 1 : 0;
  /* The ones stores can't sell in come first. */
  const found = all.filter((category) => matchesText([category.name], search)).sort((a, b) => fixed(a) - fixed(b));
  const ofKind = (value: StoreKind) => found.filter((category) => categoryStoreKinds(category.storeKinds).includes(value));
  const shown = kind === "all" ? found : ofKind(kind);
  const current = listPage(shown, requestedPage, PAGE_SIZE);

  const goToPage = (page: number) => {
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  const findMissing = async () => {
    setFinding(true);
    setError("");
    try {
      const {created} = await adminWorkspaceClientService.importProductCategories();
      showSuccess(created === 0 ? "Nothing is missing." : created === 1 ? "1 category added." : `${created} categories added.`);
      if (created > 0) await reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "LIA could not check the products. Please try again.");
    } finally {
      setFinding(false);
    }
  };

  return (
    <>
      <OrangeTop
        label="Catalog"
        title={!catalog ? "Categories" : toFix.length > 0 ? `${toFix.length} ${toFix.length === 1 ? "category needs" : "categories need"} a tax type` : `${all.length} ${all.length === 1 ? "category" : "categories"}`}
        text={toFix.length > 0 ? "Stores can’t sell in a category until it has one." : "Stores sort their products in these, and customers see them in the app."}
        action={!writable ? null : toFix.length > 0 ? {href: `${BASE}/${encodeURIComponent(toFix[0].id)}`, label: `Fix ${toFix[0].name}`} : {href: `${BASE}/add_category`, label: "Add a category"}}
      />
      {children}
      {failed && <LoadFailed text="The categories didn’t load. Check your connection and try again." onRetry={() => void reload()} />}
      {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}
      {!catalog ? !failed && (
        <div role="status" aria-label="Loading categories" className="grid animate-pulse grid-cols-2 gap-4 motion-reduce:animate-none sm:grid-cols-3 lg:grid-cols-5">{Array.from({length: 10}, (_, index) => <div key={index} className="h-44 rounded-3xl bg-slate-200/60" />)}</div>
      ) : (
        <>
          <section aria-label="Find a category" className={`space-y-4 p-4 sm:p-5 ${requestCardClass}`}>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="min-w-0 flex-1"><SearchBox label="Search categories" placeholder="Category name" value={search} onChange={(value) => { setSearch(value); setRequestedPage(1); }} /></div>
              {writable && <Link href={`${BASE}/add_category`} className={`${primaryButton} shrink-0`}><Plus aria-hidden="true" className="h-4 w-4" /> Add category</Link>}
            </div>
            <FilterTabs
              label="Filter categories by business"
              tabs={[{value: "all", label: "All", count: found.length}, ...STORE_KINDS.map((value) => ({...KIND_BADGE[value], value, count: ofKind(value).length}))]}
              value={kind}
              onChange={(value) => { setKind(value as StoreKind | "all"); setRequestedPage(1); }}
            />
          </section>
          <div ref={topRef} className="scroll-mt-20 space-y-5">
            {current.items.length > 0
              ? <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">{current.items.map((category) => <li key={category.id} className="min-w-0"><CategoryCard category={category} tax={taxOf(category)} /></li>)}</ul>
              : <EmptyList icon={search ? SearchX : ListTree} title={search ? "No matching categories" : "No categories yet"} note={search ? "Try another name." : "Add one so stores can sort their products."} />}
            {shown.length > PAGE_SIZE && (
              <StorePagination label="Category pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={shown.length} hasNext={current.hasNext} disabled={false} onPrevious={() => goToPage(current.page - 1)} onNext={() => goToPage(current.page + 1)} />
            )}
          </div>
          {writable && missing > 0 && (
            <section aria-labelledby="ready-heading" className={`flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 ${requestCardClass}`}>
              <div className="min-w-0">
                <h2 id="ready-heading" className="text-lg font-semibold text-slate-900">{missing} ready {missing === 1 ? "category" : "categories"} to add</h2>
                <p className="mt-0.5 text-sm text-slate-600">For groceries and restaurants, each with a picture. Pick the ones you want.</p>
              </div>
              <Link href={`${BASE}/ready_categories`} className={`${secondaryButton} shrink-0`}>See ready categories</Link>
            </section>
          )}
          {writable && <CatalogHelp id="missing-heading" title="Is a category missing?" text="LIA can look through every product and add any category it finds." button="Check products" busyButton="Checking…" busy={finding} disabled={busy !== ""} onClick={() => void findMissing()} />}
        </>
      )}
    </>
  );
}
