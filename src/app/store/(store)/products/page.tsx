"use client";

/*
|--------------------------------------------------------------------------
| Products Management Page
|--------------------------------------------------------------------------
|
| Loads products through useStoreProducts.
| Product writes go through productService.
| This page handles filtering, statistics, redirects, and rendering.
|
*/

import {useEffect, useMemo, useRef, useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {AlertCircle, ArrowRight, Download, ListChecks, Package, Plus, Upload, X} from "lucide-react";
import {PagedList} from "@/components/store/PagedList";
import {InventoryActivity} from "@/components/store/products/InventoryActivity";
import {ProductBulkBar} from "@/components/store/products/ProductBulkBar";
import {ProductCard} from "@/components/store/products/ProductCard";
import {ProductFilters} from "@/components/store/products/ProductFilters";
import {ProductPages} from "@/components/store/products/ProductPages";
import {ProductGridSkeleton, ProductsPageSkeleton} from "@/components/store/products/ProductSkeleton";
import {ProductStats} from "@/components/store/products/ProductStats";
import {ProductStatusTabs} from "@/components/store/products/ProductStatusTabs";
import {useStoreWorkspace} from "@/context/StoreWorkspaceContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useDebouncedValue} from "@/hooks/useDebouncedValue";
import {useProductCategories} from "@/hooks/useProductCategories";
import {useStoreProductActions} from "@/hooks/useStoreProductActions";
import {useStoreProducts, type ProductSort, type ProductStatusFilter} from "@/hooks/useStoreProducts";
import {useStoreWording} from "@/hooks/useStoreWording";
import {productService} from "@/services/product/productService";
import type {Product} from "@/types/product";

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2";
const secondaryButton = `inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;
const primaryButton = `inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-orange-700 ${focusRing}`;

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"' && quoted && line[index + 1] === '"') {value += '"'; index += 1;}
    else if (character === '"') quoted = !quoted;
    else if (character === "," && !quoted) {cells.push(value.trim()); value = "";}
    else value += character;
  }
  cells.push(value.trim());
  return cells;
}

export default function ProductsPage() {
  const {showSuccess} = useSuccessToast();
  const {entry} = useStoreWorkspace();
  const wording = useStoreWording();
  const readOnly = entry?.access.role === "staff" && entry.access.permissions.products === "read";
  const router = useRouter();
  const categories = useProductCategories();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<ProductStatusFilter>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkSaving, setBulkSaving] = useState(false);
  const [operationError, setOperationError] = useState("");
  const [sort, setSort] = useState<ProductSort>("name");
  const importInputRef = useRef<HTMLInputElement>(null);
  const [exporting, setExporting] = useState(false);
  const deferredSearchValue = useDebouncedValue(searchQuery.trim());
  const deferredSearch = deferredSearchValue.length >= 2 ? deferredSearchValue : "";
  const hasFilters = Boolean(deferredSearch) || categoryFilter !== "all" || statusFilter !== "all";
  /* The server sorts only when there is no search or status filter. */
  const sortDisabled = Boolean(deferredSearch) || statusFilter !== "all";
  const showsList = hasFilters || sort !== "name";

  const list = useStoreProducts(showsList ? {
    mode: "page",
    category: categoryFilter,
    status: statusFilter,
    search: deferredSearch,
    sort,
  } : {mode: "overview"});
  const {products, categories: categoryRows, stats, filteredCount, loading, switching, error, isAuthenticated, needsStoreSetup, refreshProducts, loadAllProducts} = list;
  const {
    toggleProductActive,
    toggleProductFeatured,
    deleteProduct,
    duplicateProduct,
    actionError,
    isMutating,
  } = useStoreProductActions(refreshProducts);

  const listTitle = useMemo(() => {
    if (deferredSearch) return "Search results";
    if (categoryFilter !== "all") return categories.find((item) => item.id === categoryFilter)?.name ?? wording.Items;
    return hasFilters ? `Filtered ${wording.items}` : `All ${wording.items}`;
  }, [categories, categoryFilter, deferredSearch, hasFilters, wording.Items, wording.items]);
  const clearFilters = () => {
    setSearchQuery("");
    setCategoryFilter("all");
    setStatusFilter("all");
    setSort("name");
  };
  const bulkAvailability = async (isAvailable: boolean) => {
    if (selectedIds.size === 0 || bulkSaving) return;
    try {
      setOperationError("");
      setBulkSaving(true);
      await productService.bulkUpdateAvailability([...selectedIds], isAvailable);
      setSelectedIds(new Set());
      await refreshProducts();
      showSuccess(`Selected ${wording.items} ${isAvailable ? "activated" : "deactivated"}.`);
    } catch (bulkError) {
      setOperationError(bulkError instanceof Error ? bulkError.message : `The selected ${wording.items} could not be updated.`);
    } finally { setBulkSaving(false); }
  };
  const exportProducts = async () => {
    setExporting(true);
    setOperationError("");
    try {
      const {products: all, complete} = await loadAllProducts();
      downloadCsv(all);
      if (!complete) setOperationError(`Only the first ${all.length.toLocaleString("en-US")} ${wording.items} were exported. Filter the list to export the rest.`);
    } catch (exportError) {
      console.error("Unable to export products:", exportError);
      setOperationError(`Your ${wording.items} could not be exported. Please try again.`);
    } finally {
      setExporting(false);
    }
  };
  const downloadCsv = (rows: Product[]) => {
    const quote = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const csv = [[`${wording.ItemTitle} ID`, wording.ItemTitle, "SKU", "Category", "Price", "Stock", "Active", "Featured", "Image status"], ...rows.map((product) => [product.id, product.name, product.sku, product.category, product.price, product.stock, product.isAvailable, product.featured, product.imageStatus ?? "none"])]
      .map((row) => row.map(quote).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], {type: "text/csv;charset=utf-8"}));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `${wording.inventory}-${new Date().toISOString().slice(0, 10)}.csv`; anchor.click(); URL.revokeObjectURL(url);
  };
  const importInventoryCsv = async (file: File) => {
    const lines = (await file.text()).split(/\r?\n/).filter(Boolean);
    const rows = lines.slice(1).map((line) => {
      const cells = parseCsvLine(line);
      return {productId: cells[0], price: cells[4] === "" ? undefined : Number(cells[4]), stock: cells[5] === "" ? undefined : Number(cells[5])};
    }).filter((row) => row.productId && Number.isFinite(row.price ?? 0) && Number.isFinite(row.stock ?? 0));
    if (rows.length === 0) {setOperationError(`No valid ${wording.inventory} rows were found in that file.`); return;}
    try {setBulkSaving(true); setOperationError(""); await productService.importInventory(rows); await refreshProducts(); showSuccess(`${rows.length} ${wording.items} updated.`);} catch (importError) {setOperationError(importError instanceof Error ? importError.message : `${wording.inventory.charAt(0).toUpperCase()}${wording.inventory.slice(1)} import failed.`);} finally {setBulkSaving(false); if (importInputRef.current) importInputRef.current.value = "";}
  };
  /*
  |--------------------------------------------------------------------------
  | Redirects
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (loading) {
      return;
    }

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    if (needsStoreSetup) {
      router.replace("/store/onboarding/owner");
    }
  }, [
    loading,
    isAuthenticated,
    needsStoreSetup,
    router,
  ]);

  if (loading) return <ProductsPageSkeleton />;
  if (!isAuthenticated || needsStoreSetup) return null;

  const errorPanel = (
    <section role="alert" className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
      <AlertCircle aria-hidden="true" className="mx-auto h-12 w-12 text-slate-300" />
      <p className="mt-4 text-slate-600">{error}</p>
      <button type="button" onClick={() => void refreshProducts()} className={`mt-5 ${primaryButton}`}>Try again</button>
    </section>
  );

  if (error && stats.totalProducts === 0) return errorPanel;

  const renderCard = (product: Product) => (
    <ProductCard
      key={product.id}
      readOnly={readOnly}
      product={product}
      onToggleActive={toggleProductActive}
      onToggleFeatured={toggleProductFeatured}
      onDelete={deleteProduct}
      onDuplicate={duplicateProduct}
      mutating={isMutating(product.id)}
      selected={selectedIds.has(product.id)}
      onSelectionChange={(selected) => setSelectedIds((current) => {
        const next = new Set(current);
        if (selected) next.add(product.id);
        else next.delete(product.id);
        return next;
      })}
    />
  );

  const renderResults = () => {
    if (error) return errorPanel;
    const isEmpty = showsList ? products.length === 0 : categoryRows.length === 0;
    if (isEmpty && switching) return <ProductGridSkeleton />;

    if (isEmpty) {
      return (
        <section className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
          <Package aria-hidden="true" className="mx-auto h-12 w-12 text-slate-300" />
          <h3 className="mt-4 font-semibold text-slate-900">No {wording.items} found</h3>
          <p className="mt-1 text-sm text-slate-500">
            {showsList ? "Try another search or filter." : `Add ${wording.items} so customers can order from your ${wording.business}.`}
          </p>
          {showsList
            ? <button type="button" onClick={clearFilters} className={`mt-5 ${secondaryButton}`}>Clear filters</button>
            : !readOnly && <Link href="/store/products/add" className={`mt-5 ${primaryButton}`}><Plus aria-hidden="true" className="h-4 w-4" /> Add your first {wording.item}</Link>}
        </section>
      );
    }

    if (showsList) {
      return (
        <section>
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">{listTitle}</h3>
              <p className="text-sm text-slate-500">{filteredCount.toLocaleString("en-US")} {filteredCount === 1 ? wording.item : wording.items}</p>
            </div>
            <button type="button" onClick={clearFilters} className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>
              <X aria-hidden="true" className="h-4 w-4" /> Clear filters
            </button>
          </div>
          <ProductPages list={list}>{products.map(renderCard)}</ProductPages>
        </section>
      );
    }

    return (
      <PagedList label="Category pages" items={categoryRows} pageSize={5}>
        {(rows) => <div aria-busy={switching} className="space-y-8">{rows.map((category) => (
          <section key={category.id} aria-label={category.name} className="min-w-0">
            <div className="mb-3 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-slate-900">{category.name}</h3>
                <p className="text-sm text-slate-500">{category.count} {category.count === 1 ? wording.item : wording.items}</p>
              </div>
              <Link href={`/store/products/category/${encodeURIComponent(category.id)}`} aria-label={`View all ${category.name}`} className={`inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>
                View all <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
            <div className="-mx-4 flex gap-3 overflow-x-auto overscroll-x-contain px-4 pb-3 pt-0.5 [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin] sm:mx-0 sm:gap-4 sm:px-0.5">
              {category.products.map((product) => <div key={product.id} className="w-44 shrink-0 sm:w-52">{renderCard(product)}</div>)}
            </div>
          </section>
        ))}</div>}
      </PagedList>
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{wording.catalog}</h1>
          <p className="mt-1 text-sm text-slate-500">Manage your {wording.business} {wording.inventory}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!readOnly && wording.countsStock && (
            <>
              <input
                ref={importInputRef}
                type="file"
                accept=".csv,text/csv"
                aria-label={`Import ${wording.inventory} CSV file`}
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void importInventoryCsv(file);
                }}
              />
              <button type="button" disabled={bulkSaving} onClick={() => importInputRef.current?.click()} title="Update prices and stock from a CSV file" className={`${secondaryButton} flex-1 sm:flex-none`}>
                <Upload aria-hidden="true" className="h-4 w-4" /> Import
              </button>
              <button type="button" disabled={exporting} onClick={() => void exportProducts()} title={`Download ${showsList ? `these ${wording.items}` : `all your ${wording.items}`} as a CSV file`} className={`${secondaryButton} flex-1 sm:flex-none`}>
                <Download aria-hidden="true" className="h-4 w-4" /> {exporting ? "Exporting…" : "Export"}
              </button>
            </>
          )}
          {wording.kind === "restaurant" && <Link href="/store/products/options" className={secondaryButton}><ListChecks aria-hidden="true" className="h-4 w-4" /> Option groups</Link>}
          {!readOnly && <Link href="/store/products/add" className={`${primaryButton} w-full whitespace-nowrap sm:w-auto`}><Plus aria-hidden="true" className="h-4 w-4" /> Add {wording.item}</Link>}
        </div>
      </header>

      <ProductStats stats={stats} />

      {readOnly && <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">You can view {wording.items} but not change them. Ask the {wording.business} owner for editing permission.</p>}
      {(operationError || actionError) && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /> {operationError || actionError}
        </p>
      )}

      <div className="space-y-3">
        <ProductStatusTabs stats={stats} value={statusFilter} onChange={setStatusFilter} />
        <ProductFilters
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          categoryFilter={categoryFilter}
          onCategoryChange={setCategoryFilter}
          sort={sort}
          onSortChange={setSort}
          sortDisabled={sortDisabled}
        />
      </div>

      {renderResults()}

      <InventoryActivity key={stats.totalStock} />

      {!readOnly && selectedIds.size > 0 && (
        <ProductBulkBar
          count={selectedIds.size}
          saving={bulkSaving}
          onActivate={() => void bulkAvailability(true)}
          onDeactivate={() => void bulkAvailability(false)}
          onClear={() => setSelectedIds(new Set())}
        />
      )}
    </div>
  );
}
