"use client";

import {useRef, useState, type ReactNode} from "react";
import {BadgeDollarSign, Pencil, Plus, SearchX, Trash2} from "lucide-react";
import {ApplyTaxCard} from "@/components/admin/catalog/ApplyTaxCard";
import {Badge, EmptyList, iconButton, ListSkeleton, listClass, primaryButton, SearchBox, Spinner} from "@/components/admin/catalog/CatalogParts";
import {TaxTypeDialog} from "@/components/admin/catalog/TaxTypeDialog";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {LoadFailed} from "@/components/admin/requests/RequestParts";
import {StorePagination} from "@/components/store/StorePagination";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {getAdminCatalog} from "@/services/admin/adminCatalogService";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {ProductTaxClassification} from "@/types/productTaxClassification";
import {matchesText} from "@/utils/adminCatalog";
import {listPage} from "@/utils/listPage";

const PAGE_SIZE = 15;

export function TaxTypesTab({writable, children}: {writable: boolean; children: ReactNode}) {
  const {confirm} = useConfirmation();
  const {application: catalog, failed, busy, error, setError, reload, run} = useApplicationReview(getAdminCatalog);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<ProductTaxClassification | "new" | null>(null);
  const [requestedPage, setRequestedPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);

  const shown = (catalog?.taxTypes ?? []).filter((type) => matchesText([type.name, type.description, type.stripeTaxCode], search));
  const current = listPage(shown, requestedPage, PAGE_SIZE);
  const usedBy = (id: string) => (catalog?.categories ?? []).filter((category) => category.allowedTaxCategoryIds.includes(id)).map((category) => category.name);

  const goToPage = (page: number) => {
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  const showProblem = (message: string) => {
    setError(message);
    topRef.current?.scrollIntoView({block: "start"});
  };

  const remove = async (type: ProductTaxClassification) => {
    const categories = usedBy(type.id);
    if (categories.length > 0) {
      showProblem(`${type.name} is used by ${categories.join(", ")}. Take it out of ${categories.length === 1 ? "that category" : "those categories"} first, or turn it off.`);
      return;
    }
    const agreed = await confirm({title: `Delete ${type.name}?`, message: "This can’t be undone. If a product still uses it, LIA won’t delete it.", confirmLabel: "Delete tax type", cancelLabel: "Keep it", destructive: true});
    if (agreed) await run(type.id, () => adminWorkspaceClientService.deleteProductTaxClassification(type.id), "Tax type deleted.");
  };

  return (
    <>
      <OrangeTop
        label="Catalog"
        title={!catalog ? "Tax types" : `${catalog.taxTypes.length} ${catalog.taxTypes.length === 1 ? "tax type" : "tax types"}`}
        text="They tell Stripe how much sales tax to charge on each product."
      />
      {children}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="min-w-0 flex-1"><SearchBox label="Search tax types" placeholder="Name, description or Stripe code" value={search} onChange={(value) => { setSearch(value); setRequestedPage(1); }} /></div>
        {writable && <button type="button" disabled={!catalog} onClick={() => setEditing("new")} className={`${primaryButton} shrink-0`}><Plus aria-hidden="true" className="h-4 w-4" /> Add tax type</button>}
      </div>
      <div ref={topRef} className="scroll-mt-20 space-y-5 md:scroll-mt-20">
        {failed && <LoadFailed text="The tax types didn’t load. Check your connection and try again." onRetry={() => void reload()} />}
        {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}
        {!catalog ? !failed && <ListSkeleton label="Loading tax types" /> : current.items.length === 0
          ? <EmptyList icon={search ? SearchX : BadgeDollarSign} title={search ? "No matching tax types" : "No tax types yet"} note={search ? "Try another word or code." : "Stores can’t sell products until you add one."} />
          : (
            <ul className={listClass}>
              {current.items.map((type) => {
                const categories = usedBy(type.id);
                return (
                  <li key={type.id} className="flex items-start gap-2 px-4 py-5 sm:px-6">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h3 className="min-w-0 break-words font-semibold text-slate-900">{type.name}</h3>
                        {!type.isActive && <Badge color="bg-slate-200 text-slate-800">Off</Badge>}
                        {type.requiresStoreConfirmation && <Badge color="bg-amber-100 text-amber-900">Store confirms</Badge>}
                      </div>
                      <p className="mt-1 break-words text-sm leading-6 text-slate-600">{type.description}</p>
                      {categories.length > 0 ? (
                        <p className="mt-2.5 flex flex-wrap items-center gap-1.5 text-sm text-slate-600">Used by {categories.map((name) => <span key={name} className="rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-medium text-orange-900">{name}</span>)}</p>
                      ) : <p className="mt-2 text-sm text-slate-600">Not used by any category</p>}
                      <p className="mt-2 text-xs text-slate-500">Stripe code {type.stripeTaxCode}</p>
                    </div>
                    {writable && (
                      <div className="-mr-2 -mt-2 flex shrink-0">
                        <button type="button" disabled={busy !== ""} onClick={() => setEditing(type)} aria-label={`Edit ${type.name}`} className={`${iconButton} hover:bg-slate-100 hover:text-slate-900`}><Pencil aria-hidden="true" className="h-4 w-4" /></button>
                        <button type="button" disabled={busy !== ""} onClick={() => void remove(type)} aria-label={`Delete ${type.name}`} className={`${iconButton} hover:bg-red-50 hover:text-red-700`}>{busy === type.id ? <Spinner /> : <Trash2 aria-hidden="true" className="h-4 w-4" />}</button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        {shown.length > PAGE_SIZE && <StorePagination label="Tax type pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={shown.length} hasNext={current.hasNext} disabled={false} onPrevious={() => goToPage(current.page - 1)} onNext={() => goToPage(current.page + 1)} />}
      </div>
      {writable && catalog && catalog.taxTypes.length > 0 && <ApplyTaxCard />}
      {editing && <TaxTypeDialog taxType={editing === "new" ? null : editing} onSaved={reload} onClose={() => setEditing(null)} />}
    </>
  );
}
