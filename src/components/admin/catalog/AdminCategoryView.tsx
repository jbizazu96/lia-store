"use client";

import Link from "next/link";
import {useRouter} from "next/navigation";
import {ArrowLeft} from "lucide-react";
import {CategoryForm, type CategoryInput} from "@/components/admin/catalog/CategoryForm";
import {LoadProblem} from "@/components/admin/catalog/CatalogParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {getAdminCatalog} from "@/services/admin/adminCatalogService";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";

const LIST_HREF = "/admin/product-categories";

interface AdminCategoryViewProps {
  /** Null adds a new category. */
  categoryId: string | null;
  /** The category was added, but its picture did not upload. */
  pictureFailed?: boolean;
}

export function AdminCategoryView({categoryId, pictureFailed = false}: AdminCategoryViewProps) {
  const router = useRouter();
  const canWrite = useAdminAccess().canWrite("product_categories");
  const {showSuccess} = useSuccessToast();
  const {application: catalog, failed, reload} = useApplicationReview(getAdminCatalog);
  const category = catalog?.categories.find(({id}) => id === categoryId) ?? null;
  const ready = catalog && (category || (categoryId === null && canWrite));

  const save = async (input: CategoryInput, picture: File | null) => {
    if (categoryId === null) {
      const {id} = await adminWorkspaceClientService.createProductCategory(input);
      try {
        if (picture) await adminWorkspaceClientService.uploadProductCategoryIcon(id, picture);
      } catch (reason) {
        /* The category exists now, so trying to add it again would fail. */
        console.error("Failed to upload a category picture:", reason);
        router.replace(`${LIST_HREF}/${encodeURIComponent(id)}?picture=failed`);
        return;
      }
      showSuccess("Category added.");
    } else {
      if (picture) await adminWorkspaceClientService.uploadProductCategoryIcon(categoryId, picture);
      await adminWorkspaceClientService.updateProductCategory(categoryId, input);
      showSuccess("Category saved.");
    }
    router.push(LIST_HREF);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href={LIST_HREF} className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 transition-colors hover:text-orange-700 ${focusRing}`}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All categories
      </Link>
      {ready && (
        <>
          <h1 className="break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{category?.name ?? "Add a category"}</h1>
          {pictureFailed && <p role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">The category was added, but its picture didn’t upload. Choose the picture again and save.</p>}
          <CategoryForm category={category} taxTypes={catalog.taxTypes} writable={canWrite} onSave={save} />
        </>
      )}
      {failed && !catalog && <LoadProblem message="This page didn’t load. Check your connection and try again." onRetry={() => void reload()} />}
      {catalog && !ready && (
        <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
          <h1 className="text-lg font-semibold text-slate-900">{categoryId === null ? "You can’t add categories" : "This category doesn’t exist"}</h1>
          <p className="mt-1 text-sm text-slate-500">{categoryId === null ? "Your account can only view them." : "Go back and choose one from the list."}</p>
        </div>
      )}
      {!catalog && !failed && (
        <div role="status" aria-label="Loading category" className="animate-pulse space-y-5">
          <div className="h-9 w-60 max-w-full rounded-lg bg-slate-200/70" /><div className="h-56 rounded-2xl bg-slate-200/50" /><div className="h-56 rounded-2xl bg-slate-200/50" />
        </div>
      )}
    </div>
  );
}
