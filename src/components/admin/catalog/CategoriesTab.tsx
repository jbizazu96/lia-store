"use client";

import {useRef, useState} from "react";
import Image from "next/image";
import Link from "next/link";
import {AlertCircle, ChevronRight, ListTree, Plus, SearchX} from "lucide-react";
import {Badge, EmptyList, KIND_BADGE, ListSkeleton, listClass, LoadProblem, primaryButton, SearchBox, secondaryButton, Spinner} from "@/components/admin/catalog/CatalogParts";
import {StorePagination} from "@/components/store/StorePagination";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {categoryStoreKinds, STORE_KINDS, type StoreKind} from "@/config/storeKinds";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {getAdminCatalog, lastAdminCatalog} from "@/services/admin/adminCatalogService";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminCategory} from "@/types/adminCatalog";
import {categoryTaxSummary, matchesText} from "@/utils/adminCatalog";
import {listPage} from "@/utils/listPage";

const PAGE_SIZE = 15;
const BASE = "/product-categories";

function CategoryRow({category, tax}: {category: AdminCategory; tax: string | null}) {
  return (
    <Link href={`${BASE}/${encodeURIComponent(category.id)}`} className="group flex items-center gap-3 px-4 py-4 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:gap-4 sm:px-5">
      <span aria-hidden="true" className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-orange-50 text-orange-600">
        {category.iconUrl ? <Image src={category.iconUrl} alt="" fill sizes="48px" className="object-contain p-1" /> : <ListTree className="h-5 w-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="min-w-0 break-words text-sm font-semibold text-slate-900">{category.name}</span>
          {categoryStoreKinds(category.storeKinds).map((kind) => <Badge key={kind} color={KIND_BADGE[kind].color}>{KIND_BADGE[kind].label}</Badge>)}
          {category.freshnessEligible && <Badge color="bg-green-100 text-green-800">Fresh</Badge>}
        </span>
        {tax
          ? <span className="mt-1 block break-words text-sm text-slate-500">{tax}</span>
          : <span className="mt-1 flex items-start gap-1.5 text-sm font-medium text-amber-800"><AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /> Needs a tax type before stores can sell in it</span>}
      </span>
      <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
    </Link>
  );
}

export function CategoriesTab({writable}: {writable: boolean}) {
  const {showSuccess} = useSuccessToast();
  const {application: catalog, failed, busy, error, setError, reload} = useApplicationReview(getAdminCatalog, lastAdminCatalog);
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<StoreKind | "all">("all");
  const [requestedPage, setRequestedPage] = useState(1);
  const [finding, setFinding] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const found = (catalog?.categories ?? []).filter((category) => matchesText([category.name], search));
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
    <div className="space-y-5">
      {failed && <LoadProblem message="The categories didn’t load. Check your connection and try again." onRetry={() => void reload()} />}
      {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}
      {!catalog ? !failed && <ListSkeleton label="Loading categories" /> : (
        <>
          <div className="space-y-3">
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
          </div>
          <div ref={topRef} className="scroll-mt-20 space-y-5 md:scroll-mt-20">
            {current.items.length > 0
              ? <ul className={listClass}>{current.items.map((category) => <li key={category.id}><CategoryRow category={category} tax={categoryTaxSummary(category, catalog.taxTypes)} /></li>)}</ul>
              : <EmptyList icon={search ? SearchX : ListTree} title={search ? "No matching categories" : "No categories yet"} note={search ? "Try another name." : "Add one so stores can sort their products."} />}
            {shown.length > PAGE_SIZE && (
              <StorePagination label="Category pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={shown.length} hasNext={current.hasNext} disabled={false} onPrevious={() => goToPage(current.page - 1)} onNext={() => goToPage(current.page + 1)} />
            )}
          </div>
          {writable && (
            <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Is a category missing?</h2>
                <p className="mt-0.5 text-sm text-slate-500">LIA can look through every product and add any category it finds.</p>
              </div>
              <button type="button" disabled={finding || busy !== ""} onClick={() => void findMissing()} className={`${secondaryButton} shrink-0`}>{finding && <Spinner />} {finding ? "Checking…" : "Check products"}</button>
            </section>
          )}
        </>
      )}
    </div>
  );
}
