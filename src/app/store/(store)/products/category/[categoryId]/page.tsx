"use client";

import {use, useEffect, useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {ArrowLeft, PackageOpen} from "lucide-react";
import {ProductCard} from "@/components/store/products/ProductCard";
import {ProductSearchField, ProductSortSelect} from "@/components/store/products/ProductFilters";
import {ProductPages} from "@/components/store/products/ProductPages";
import {ProductGridSkeleton, ProductsPageSkeleton} from "@/components/store/products/ProductSkeleton";
import {useStoreWorkspace} from "@/context/StoreWorkspaceContext";
import {useProductCategories} from "@/hooks/useProductCategories";
import {useStoreProductActions} from "@/hooks/useStoreProductActions";
import {useStoreProducts, type ProductSort} from "@/hooks/useStoreProducts";
import {useDebouncedValue} from "@/hooks/useDebouncedValue";
import {useStoreWording} from "@/hooks/useStoreWording";

interface StoreCategoryProductsPageProps {
  params: Promise<{categoryId: string}>;
}

function decodeCategoryId(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default function StoreCategoryProductsPage({params}: StoreCategoryProductsPageProps) {
  const {categoryId: encodedCategoryId} = use(params);
  const categoryId = decodeCategoryId(encodedCategoryId);
  const router = useRouter();
  const wording = useStoreWording();
  const {entry} = useStoreWorkspace();
  const readOnly = entry?.access.role === "staff" && entry.access.permissions.products === "read";
  const categories = useProductCategories();
  const [searchQuery, setSearchQuery] = useState("");
  const [sort, setSort] = useState<ProductSort>("name");
  const deferredSearchValue = useDebouncedValue(searchQuery.trim());
  const deferredSearch = deferredSearchValue.length >= 2 ? deferredSearchValue : "";
  const list = useStoreProducts({
    mode: "page",
    category: categoryId,
    search: deferredSearch,
    sort,
  });
  const {products, filteredCount, loading, switching, error, isAuthenticated, needsStoreSetup, refreshProducts} = list;
  const actions = useStoreProductActions(refreshProducts);

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) router.replace("/login");
    else if (needsStoreSetup) router.replace("/store/onboarding/owner");
  }, [isAuthenticated, loading, needsStoreSetup, router]);

  const category = categories.find((item) => item.id === categoryId);
  const categoryName = category?.name ?? products[0]?.category ?? "Category";

  if (loading) return <ProductsPageSkeleton />;
  if (!isAuthenticated || needsStoreSetup) return null;

  const renderResults = () => {
    if (error) {
      return (
        <section role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-800">
          <p>{error}</p>
          <button type="button" onClick={() => void refreshProducts()} className="mt-4 min-h-11 rounded-xl bg-red-600 px-4 font-semibold text-white hover:bg-red-700">Try again</button>
        </section>
      );
    }
    if (products.length === 0 && switching) return <ProductGridSkeleton />;
    if (products.length === 0) {
      return (
        <section className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
          <PackageOpen aria-hidden="true" className="mx-auto h-12 w-12 text-slate-300" />
          <h3 className="mt-4 font-semibold text-slate-900">{deferredSearch ? `No matching ${wording.items}` : `No ${wording.items} in this category`}</h3>
          <p className="mt-1 text-sm text-slate-500">{deferredSearch ? `Try a different ${wording.item} name.` : `${wording.Items} assigned to this category will appear here.`}</p>
        </section>
      );
    }
    return (
      <ProductPages list={list}>
        {products.map((product) => (
          <ProductCard
            key={product.id}
            readOnly={readOnly}
            product={product}
            onToggleActive={actions.toggleProductActive}
            onToggleFeatured={actions.toggleProductFeatured}
            onDelete={actions.deleteProduct}
            onDuplicate={actions.duplicateProduct}
            mutating={actions.isMutating(product.id)}
          />
        ))}
      </ProductPages>
    );
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header>
        <Link href="/store/products" className="inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 outline-none transition-colors hover:text-orange-700 focus-visible:ring-2 focus-visible:ring-orange-500">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All {wording.items}
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{categoryName}</h1>
        <p className="mt-1 text-sm text-slate-500">{filteredCount} {filteredCount === 1 ? wording.item : wording.items}</p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row">
        <ProductSearchField value={searchQuery} onChange={setSearchQuery} label={`Search ${categoryName}`} />
        <ProductSortSelect value={sort} onChange={setSort} disabled={Boolean(deferredSearch)} />
      </div>

      {actions.actionError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{actions.actionError}</p>}

      {renderResults()}
    </div>
  );
}
