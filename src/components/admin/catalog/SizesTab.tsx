"use client";

import {useRef, useState} from "react";
import {Pencil, Plus, Ruler, Trash2} from "lucide-react";
import {EmptyList, FormDialog, iconButton, ListSkeleton, listClass, LoadProblem, primaryButton, secondaryButton, Spinner} from "@/components/admin/catalog/CatalogParts";
import {FormField, inputClass} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {SizeUnit} from "@/types/adminCatalog";
import {codeFromName} from "@/utils/adminCatalog";
import {listPage} from "@/utils/listPage";

const PAGE_SIZE = 15;

function SizeDialog({size, onSaved, onClose}: {size: SizeUnit | null; onSaved: () => Promise<void>; onClose: () => void}) {
  const {showSuccess} = useSuccessToast();
  const [label, setLabel] = useState(size?.label ?? "");
  const [code, setCode] = useState(size?.id ?? "");
  const [codeTyped, setCodeTyped] = useState(size !== null);
  const [errors, setErrors] = useState<{label?: string; code?: string}>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    const cleanCode = codeFromName(code, 20);
    setErrors({...(label.trim() ? {} : {label: "Enter a name."}), ...(cleanCode ? {} : {code: "Enter a short code."})});
    if (!label.trim() || !cleanCode) return;
    setSaving(true);
    setError("");
    try {
      if (size) await adminWorkspaceClientService.updateProductSizeUnit(size.id, cleanCode, label.trim());
      else await adminWorkspaceClientService.createProductSizeUnit({id: cleanCode, label: label.trim()});
      showSuccess(size ? "Size saved." : "Size added.");
      onClose();
      await onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The size could not be saved. Please try again.");
      setSaving(false);
    }
  };

  return (
    <FormDialog title={size ? "Edit size" : "Add a size"} saving={saving} error={error} saveLabel={size ? "Save size" : "Add size"} onSubmit={() => void save()} onClose={onClose}>
      <FormField id="size-label" label="Name" error={errors.label}>
        {(control) => <input {...control} autoFocus value={label} maxLength={80} placeholder="Ounce (oz)" onChange={(event) => { setLabel(event.target.value); if (!codeTyped) setCode(codeFromName(event.target.value, 20)); setErrors({}); }} className={inputClass} />}
      </FormField>
      <FormField id="size-code" label="Short code" hint={size && code !== size.id ? "Products and carts that use this size will switch to the new code. Finished orders stay the same." : "Shown next to the number, like 12 oz."} error={errors.code}>
        {(control) => <input {...control} value={code} maxLength={20} placeholder="oz" onChange={(event) => { setCode(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")); setCodeTyped(true); setErrors({}); }} className={inputClass} />}
      </FormField>
    </FormDialog>
  );
}

const fetchSizes = async () => (await adminWorkspaceClientService.getProductSizeUnits()).units;

export function SizesTab({writable}: {writable: boolean}) {
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const {application: sizes, failed, busy, error, setError, reload, run} = useApplicationReview(fetchSizes);
  const [editing, setEditing] = useState<SizeUnit | "new" | null>(null);
  const [requestedPage, setRequestedPage] = useState(1);
  const [finding, setFinding] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const current = listPage(sizes ?? [], requestedPage, PAGE_SIZE);

  const goToPage = (page: number) => {
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  const remove = async (size: SizeUnit) => {
    const agreed = await confirm({title: `Delete ${size.label}?`, message: "Stores can’t choose it anymore. Products that already use it keep it until the store edits them.", confirmLabel: "Delete size", cancelLabel: "Keep size", destructive: true});
    if (agreed) await run(size.id, () => adminWorkspaceClientService.deleteProductSizeUnit(size.id), "Size deleted.");
  };

  const findMissing = async () => {
    setFinding(true);
    setError("");
    try {
      const {created} = await adminWorkspaceClientService.importProductSizeUnits();
      showSuccess(created === 0 ? "Nothing is missing." : created === 1 ? "1 size added." : `${created} sizes added.`);
      if (created > 0) await reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "LIA could not check the products. Please try again.");
    } finally {
      setFinding(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-600">The units stores can pick for a product, like ounce or pack.</p>
        {writable && <button type="button" disabled={!sizes} onClick={() => setEditing("new")} className={`${primaryButton} shrink-0`}><Plus aria-hidden="true" className="h-4 w-4" /> Add size</button>}
      </div>
      {failed && <LoadProblem message="The sizes didn’t load. Check your connection and try again." onRetry={() => void reload()} />}
      {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}
      {!sizes ? !failed && <ListSkeleton label="Loading sizes" /> : (
        <div ref={topRef} className="scroll-mt-20 space-y-5 md:scroll-mt-20">
          {sizes.length === 0 ? <EmptyList icon={Ruler} title="No sizes yet" note="Add one, or let LIA add the common ones below." /> : (
            <ul className={listClass}>
              {current.items.map((size) => (
                <li key={size.id} className="flex items-center gap-3 px-4 py-2.5 sm:px-5">
                  <span className="min-w-0 flex-1 py-1">
                    <span className="block break-words text-sm font-semibold text-slate-900">{size.label}</span>
                    <span className="block text-sm text-slate-500">Code: {size.id}</span>
                  </span>
                  {writable && (
                    <span className="flex">
                      <button type="button" disabled={busy !== ""} onClick={() => setEditing(size)} aria-label={`Edit ${size.label}`} className={`${iconButton} hover:bg-slate-100 hover:text-slate-900`}><Pencil aria-hidden="true" className="h-4 w-4" /></button>
                      <button type="button" disabled={busy !== ""} onClick={() => void remove(size)} aria-label={`Delete ${size.label}`} className={`${iconButton} hover:bg-red-50 hover:text-red-700`}>{busy === size.id ? <Spinner /> : <Trash2 aria-hidden="true" className="h-4 w-4" />}</button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {sizes.length > PAGE_SIZE && <StorePagination label="Size pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={sizes.length} hasNext={current.hasNext} disabled={false} onPrevious={() => goToPage(current.page - 1)} onNext={() => goToPage(current.page + 1)} />}
        </div>
      )}
      {writable && sizes && (
        <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Is a size missing?</h2>
            <p className="mt-0.5 text-sm text-slate-500">LIA can add the common sizes and any others your products use.</p>
          </div>
          <button type="button" disabled={finding || busy !== ""} onClick={() => void findMissing()} className={`${secondaryButton} shrink-0`}>{finding && <Spinner />} {finding ? "Checking…" : "Check products"}</button>
        </section>
      )}
      {editing && <SizeDialog size={editing === "new" ? null : editing} onSaved={reload} onClose={() => setEditing(null)} />}
    </div>
  );
}
