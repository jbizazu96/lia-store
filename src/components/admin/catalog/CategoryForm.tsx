"use client";

import {useEffect, useState, type FormEvent} from "react";
import Image from "next/image";
import Link from "next/link";
import {ImagePlus} from "lucide-react";
import {AdminFormCard} from "@/components/admin/AdminFormCard";
import {primaryButton, Spinner} from "@/components/admin/catalog/CatalogParts";
import {CategoryTile} from "@/components/admin/catalog/CategoryTile";
import {requestCardClass} from "@/components/admin/requests/RequestParts";
import {FieldError, focusRing, FormField, inputClass, SwitchField} from "@/components/store/StoreFormFields";
import {categoryStoreKinds, STORE_KINDS, type StoreKind} from "@/config/storeKinds";
import type {AdminCategory} from "@/types/adminCatalog";
import type {ProductTaxClassification} from "@/types/productTaxClassification";
import {defaultTaxTypeFor, pictureProblem} from "@/utils/adminCatalog";

export type CategoryInput = Required<Omit<AdminCategory, "id" | "iconUrl">>;

interface CategoryFormProps {
  /** Null for a new category. */
  category: AdminCategory | null;
  taxTypes: ProductTaxClassification[];
  writable: boolean;
  /** Should throw when saving fails. */
  onSave: (input: CategoryInput, picture: File | null) => Promise<void>;
}

const KIND_TEXT: Record<StoreKind, {label: string; note: string}> = {
  grocery: {label: "Grocery stores", note: "Such as Produce or Snacks"},
  restaurant: {label: "Restaurants", note: "Such as Starters or Drinks"},
};
const choiceClass = "flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5 text-sm transition-colors hover:bg-slate-50 has-[:checked]:border-orange-300 has-[:checked]:bg-orange-50/60 has-[:disabled]:cursor-default";

export function CategoryForm({category, taxTypes, writable, onSave}: CategoryFormProps) {
  const active = taxTypes.filter((type) => type.isActive);
  const removed = taxTypes.filter((type) => !type.isActive && category?.allowedTaxCategoryIds.includes(type.id));
  const [name, setName] = useState(category?.name ?? "");
  const [picture, setPicture] = useState<{file: File; url: string} | null>(null);
  const [kinds, setKinds] = useState<StoreKind[]>(category ? categoryStoreKinds(category.storeKinds) : ["grocery"]);
  const [fresh, setFresh] = useState(category?.freshnessEligible ?? false);
  /* The server refuses types that are off, so they are left out here. */
  const [allowed, setAllowed] = useState(active.filter((type) => category?.allowedTaxCategoryIds.includes(type.id)).map((type) => type.id));
  const [preferred, setPreferred] = useState(category?.defaultTaxCategoryId ?? null);
  const [errors, setErrors] = useState<{name?: string; picture?: string; kinds?: string}>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const defaultId = defaultTaxTypeFor(allowed, preferred);

  useEffect(() => () => { if (picture) URL.revokeObjectURL(picture.url); }, [picture]);

  const choosePicture = (file: File | undefined) => {
    if (!file) return;
    const problem = pictureProblem(file);
    setErrors({...errors, picture: problem || undefined});
    if (!problem) setPicture({file, url: URL.createObjectURL(file)});
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const next = {
      ...(name.trim().length < 2 ? {name: "Enter a name with at least 2 letters."} : {}),
      ...(kinds.length === 0 ? {kinds: "Choose at least one."} : {}),
    };
    setErrors(next);
    setError("");
    if (next.name || next.kinds) {
      document.getElementById(next.name ? "category-name" : "category-kind-grocery")?.focus();
      return;
    }
    setSaving(true);
    try {
      await onSave({name: name.trim(), storeKinds: kinds, freshnessEligible: fresh, allowedTaxCategoryIds: allowed, defaultTaxCategoryId: defaultId}, picture?.file ?? null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The category could not be saved. Please try again.");
      setSaving(false);
    }
  };

  const image = picture?.url || category?.iconUrl;

  return (
    <form noValidate onSubmit={(event) => void save(event)} className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <fieldset disabled={!writable || saving} className="min-w-0 space-y-5">
        <AdminFormCard title="Name and picture">
          <FormField id="category-name" label="Name" error={errors.name}>
            {(control) => <input {...control} value={name} maxLength={100} placeholder="Snacks" onChange={(event) => { setName(event.target.value); setErrors({...errors, name: undefined}); }} className={inputClass} />}
          </FormField>
          <div>
            <label className={`flex items-center gap-4 rounded-xl border border-dashed border-slate-300 p-3.5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-orange-500 ${writable ? "cursor-pointer hover:border-orange-400 hover:bg-orange-50/40" : ""}`}>
              <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-slate-500">
                {image ? <Image src={image} alt="" fill sizes="64px" unoptimized={Boolean(picture)} className="object-contain p-1" /> : <ImagePlus aria-hidden="true" className="h-6 w-6" />}
              </span>
              <span className="min-w-0 text-sm">
                <span className="block font-semibold text-slate-900">{!writable ? "Picture" : image ? "Change picture" : "Add a picture"}</span>
                <span className="mt-0.5 block text-slate-500">JPG, PNG, WebP or AVIF, up to 3 MB</span>
              </span>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" aria-describedby={errors.picture ? "picture-error" : undefined} className="sr-only" onChange={(event) => { choosePicture(event.target.files?.[0]); event.target.value = ""; }} />
            </label>
            {errors.picture && <FieldError id="picture-error">{errors.picture}</FieldError>}
          </div>
        </AdminFormCard>

        <AdminFormCard title="Who can use it" description={category ? "Products already in this category stay in it." : undefined}>
          <div>
            <div className="grid gap-3 lg:grid-cols-2">
              {STORE_KINDS.map((kind) => (
                <label key={kind} className={choiceClass}>
                  <input id={`category-kind-${kind}`} type="checkbox" checked={kinds.includes(kind)} onChange={() => { setKinds(STORE_KINDS.filter((item) => item === kind ? !kinds.includes(kind) : kinds.includes(item))); setErrors({...errors, kinds: undefined}); }} className="mt-0.5 h-4 w-4 accent-orange-600" />
                  <span><span className="block font-medium text-slate-900">{KIND_TEXT[kind].label}</span><span className="mt-0.5 block text-slate-500">{KIND_TEXT[kind].note}</span></span>
                </label>
              ))}
            </div>
            {errors.kinds && <FieldError id="kinds-error">{errors.kinds}</FieldError>}
          </div>
          <SwitchField label="Freshness guarantee" description="Customers see LIA’s freshness promise on these products." checked={fresh} onChange={setFresh} />
        </AdminFormCard>

        <AdminFormCard title="Sales tax" description="Pick one tax type and LIA uses it for every product here. Pick more and each store chooses for its product.">
          {removed.length > 0 && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-950">{removed.map((type) => type.name).join(", ")} {removed.length === 1 ? "is" : "are"} turned off and will be removed when you save.</p>}
          {active.length === 0 ? (
            <p className="text-sm text-slate-600">There are no tax types yet. <Link href="/product-categories?tab=tax" className={`rounded font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>Add one first</Link></p>
          ) : (
            <div className="space-y-3">
              {active.map((type) => (
                <label key={type.id} className={choiceClass}>
                  <input type="checkbox" checked={allowed.includes(type.id)} onChange={() => setAllowed(allowed.includes(type.id) ? allowed.filter((id) => id !== type.id) : [...allowed, type.id])} className="mt-0.5 h-4 w-4 shrink-0 accent-orange-600" />
                  <span className="min-w-0"><span className="block break-words font-medium text-slate-900">{type.name}</span><span className="mt-0.5 line-clamp-2 text-slate-500">{type.description}</span></span>
                </label>
              ))}
            </div>
          )}
          {active.length > 0 && allowed.length === 0 && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-950">Without a tax type, stores can’t put products in this category on sale.</p>}
          {allowed.length > 1 && (
            <FormField id="category-default" label="Usual tax type" hint="Stores still confirm the right one for each product.">
              {(control) => <select {...control} value={defaultId ?? ""} onChange={(event) => setPreferred(event.target.value)} className={inputClass}>{active.filter((type) => allowed.includes(type.id)).map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}</select>}
            </FormField>
          )}
        </AdminFormCard>
      </fieldset>
      <aside className={`p-5 text-center sm:p-6 lg:sticky lg:top-20 ${requestCardClass}`}>
        <h2 className="text-lg font-semibold text-slate-900">In the app</h2>
        <div className="mt-5 flex justify-center"><CategoryTile name={name.trim()} image={image || undefined} local={Boolean(picture)} /></div>
        <p className={`mt-5 rounded-2xl px-3.5 py-2.5 text-sm ${allowed.length > 0 ? "bg-green-50 text-green-900" : "bg-amber-50 text-amber-950"}`}>
          {allowed.length === 0 ? "Stores can’t sell in it yet. Pick a tax type." : kinds.length === 0 ? "Choose who can use it." : `${kinds.length > 1 ? "Grocery stores and restaurants" : KIND_TEXT[kinds[0]].label} can sell in it.`}
        </p>
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">{error}</p>}
        {writable && <button type="submit" disabled={saving} className={`${primaryButton} mt-5 w-full`}>{saving && <Spinner />} {category ? "Save changes" : "Add category"}</button>}
      </aside>
    </form>
  );
}
