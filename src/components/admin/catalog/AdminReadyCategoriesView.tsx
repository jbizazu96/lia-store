"use client";

import {useState} from "react";
import {useRouter} from "next/navigation";
import {Check} from "lucide-react";
import {BackLink} from "@/components/admin/BackLink";
import {primaryButton, Spinner} from "@/components/admin/catalog/CatalogParts";
import {CategoryTile} from "@/components/admin/catalog/CategoryTile";
import {LoadFailed, requestCardClass} from "@/components/admin/requests/RequestParts";
import {Segments} from "@/components/admin/Segments";
import {focusRing, FormField, inputClass} from "@/components/store/StoreFormFields";
import {CATEGORY_IDEAS, type CategoryIdea, type CategoryIdeaGroup} from "@/config/categoryIdeas";
import type {StoreKind} from "@/config/storeKinds";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {useUnsavedChanges} from "@/hooks/useUnsavedChanges";
import {getAdminCatalog} from "@/services/admin/adminCatalogService";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminCatalog} from "@/types/adminCatalog";
import {missingIdeas, usualTaxType} from "@/utils/adminCatalog";

const LIST_HREF = "/product-categories";
const KINDS = [{value: "grocery", label: "Groceries"}, {value: "restaurant", label: "Restaurants"}] as const;
/* A few at a time, so LIA's server isn't asked for everything at once. */
const AT_ONCE = 3;

const pictureOf = ({picture}: CategoryIdea) => `/images/categories/${picture}.webp`;
const countText = (count: number) => `${count} ${count === 1 ? "category" : "categories"}`;

async function pictureFile(idea: CategoryIdea): Promise<File> {
  const response = await fetch(pictureOf(idea));
  if (!response.ok) throw new Error("The picture could not be loaded.");
  return new File([await response.blob()], `${idea.picture}.webp`, {type: "image/webp"});
}

interface Result {
  added: string[];
  withoutPicture: string[];
  failed: {name: string; why: string}[];
}

function IdeaGroup({group, catalog, chosen, taxType, onChoose, onTax}: {
  group: CategoryIdeaGroup;
  catalog: AdminCatalog;
  chosen: ReadonlySet<string>;
  taxType: string;
  onChoose: (names: string[], choose: boolean) => void;
  onTax: (id: string) => void;
}) {
  const names = group.ideas.map(({name}) => name);
  const all = names.every((name) => chosen.has(name));
  return (
    <section aria-labelledby={`ideas-${group.id}`} className={`p-5 sm:p-6 ${requestCardClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={`ideas-${group.id}`} className="text-lg font-semibold text-slate-900">{group.title}</h2>
        <button type="button" onClick={() => onChoose(names, !all)} className={`min-h-9 rounded-lg px-2 text-sm font-semibold text-orange-700 hover:text-orange-800 ${focusRing}`}>{all ? "Choose none" : `Choose all ${names.length}`}</button>
      </div>
      <div className="mt-4 max-w-md">
        <FormField id={`ideas-tax-${group.id}`} label="Tax type for these" hint={taxType ? "You can change it later for each category." : "Without one, stores can’t sell in these categories yet."}>
          {(control) => (
            <select {...control} value={taxType} onChange={(event) => onTax(event.target.value)} className={inputClass}>
              <option value="">Choose later</option>
              {catalog.taxTypes.filter(({isActive}) => isActive).map(({id, name}) => <option key={id} value={id}>{name}</option>)}
            </select>
          )}
        </FormField>
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {group.ideas.map((idea) => (
          <li key={idea.name} className="min-w-0">
            <label className="relative flex h-full cursor-pointer justify-center rounded-2xl border border-slate-200 px-2 pb-3.5 pt-5 transition-colors hover:border-orange-300 has-[:checked]:border-orange-500 has-[:checked]:bg-orange-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-orange-500 has-[:focus-visible]:ring-offset-2">
              <input type="checkbox" checked={chosen.has(idea.name)} onChange={(event) => onChoose([idea.name], event.target.checked)} className="peer sr-only" />
              <span aria-hidden="true" className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white text-transparent peer-checked:border-orange-600 peer-checked:bg-orange-600 peer-checked:text-white"><Check className="h-3.5 w-3.5" strokeWidth={3} /></span>
              <CategoryTile name={idea.name} image={pictureOf(idea)} local />
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ReadyCategories({catalog, reload}: {catalog: AdminCatalog; reload: () => Promise<unknown>}) {
  const router = useRouter();
  const {showSuccess} = useSuccessToast();
  const [kind, setKind] = useState<StoreKind>("grocery");
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [taxTypes, setTaxTypes] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState<{done: number; total: number} | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const groups = missingIdeas(CATEGORY_IDEAS, catalog.categories);
  const shown = groups.filter((group) => group.kind === kind && group.ideas.length > 0);
  const taxOf = (group: CategoryIdeaGroup) =>
    taxTypes[group.id] ?? usualTaxType(CATEGORY_IDEAS.find(({id}) => id === group.id) ?? group, catalog.categories, catalog.taxTypes);
  const toAdd = groups.flatMap((group) => group.ideas.filter(({name}) => chosen.has(name)).map((idea) => ({idea, kind: group.kind, taxType: taxOf(group)})));
  const withoutTax = toAdd.filter(({taxType}) => !taxType).length;
  useUnsavedChanges(progress !== null);

  const choose = (names: string[], add: boolean) => setChosen((current) => {
    const next = new Set(current);
    names.forEach((name) => add ? next.add(name) : next.delete(name));
    return next;
  });

  const addAll = async () => {
    const outcome: Result = {added: [], withoutPicture: [], failed: []};
    const waiting = [...toAdd];
    setResult(null);
    setProgress({done: 0, total: toAdd.length});
    await Promise.all(Array.from({length: AT_ONCE}, async () => {
      for (let item = waiting.shift(); item; item = waiting.shift()) {
        const {idea, taxType} = item;
        try {
          const {id} = await adminWorkspaceClientService.createProductCategory({
            name: idea.name, storeKinds: [item.kind], freshnessEligible: false,
            allowedTaxCategoryIds: taxType ? [taxType] : [], defaultTaxCategoryId: taxType || null,
          });
          outcome.added.push(idea.name);
          try {
            await adminWorkspaceClientService.uploadProductCategoryIcon(id, await pictureFile(idea));
          } catch (reason) {
            console.error("Failed to add a category's picture:", reason);
            outcome.withoutPicture.push(idea.name);
          }
        } catch (reason) {
          outcome.failed.push({name: idea.name, why: reason instanceof Error ? reason.message : "Please try again."});
        }
        setProgress((current) => current && {...current, done: current.done + 1});
      }
    }));
    setProgress(null);
    if (outcome.added.length > 0) showSuccess(`${countText(outcome.added.length)} added.`);
    if (outcome.failed.length === 0 && outcome.withoutPicture.length === 0) return router.push(LIST_HREF);
    setResult(outcome);
    setChosen(new Set(outcome.failed.map(({name}) => name)));
    await reload();
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <fieldset disabled={progress !== null} className="min-w-0 space-y-5">
        <legend className="sr-only">Ready categories</legend>
        <Segments label="Who the categories are for" options={KINDS} value={kind} onChange={setKind} />
        {shown.length > 0
          ? shown.map((group) => <IdeaGroup key={group.id} group={group} catalog={catalog} chosen={chosen} taxType={taxOf(group)} onChoose={choose} onTax={(id) => setTaxTypes((current) => ({...current, [group.id]: id}))} />)
          : <p className={`px-6 py-14 text-center font-semibold text-slate-900 ${requestCardClass}`}>LIA already has all of these.</p>}
      </fieldset>
      <aside className={`p-5 max-lg:sticky max-lg:bottom-4 max-lg:shadow-lg sm:p-6 lg:top-20 lg:sticky ${requestCardClass}`}>
        <h2 aria-live="polite" className="text-lg font-semibold text-slate-900">{progress ? `Adding ${progress.done} of ${progress.total}…` : toAdd.length === 0 ? "Nothing chosen yet" : `${countText(toAdd.length)} chosen`}</h2>
        {progress ? (
          <>
            <progress aria-label="Categories added" value={progress.done} max={progress.total} className="mt-3 h-2 w-full overflow-hidden rounded-full accent-orange-600" />
            <p className="mt-2 text-sm text-slate-600">Keep this page open until it is done.</p>
          </>
        ) : <p className="mt-1 text-sm text-slate-600">{withoutTax > 0 ? `${withoutTax} without a tax type. Stores can’t sell in ${withoutTax === 1 ? "it" : "them"} yet.` : "Stores can use them as soon as they are added."}</p>}
        {result && (
          <div role="alert" className="mt-4 max-h-60 space-y-2 overflow-y-auto rounded-xl bg-red-50 p-3 text-sm text-red-900">
            {result.failed.map(({name, why}) => <p key={name}><span className="font-semibold">{name}</span> wasn’t added. {why}</p>)}
            {result.withoutPicture.length > 0 && <p>Added without a picture: {result.withoutPicture.join(", ")}. Open them in the list to add one.</p>}
          </div>
        )}
        <button type="button" disabled={progress !== null || toAdd.length === 0} onClick={() => void addAll()} className={`${primaryButton} mt-4 w-full`}>{progress && <Spinner />} {toAdd.length > 0 ? `Add ${countText(toAdd.length)}` : "Add categories"}</button>
      </aside>
    </div>
  );
}

/** Categories most stores and restaurants need, to pick from instead of typing them. */
export function AdminReadyCategoriesView() {
  const canWrite = useAdminAccess().canWrite("product_categories");
  const {application: catalog, failed, reload} = useApplicationReview(getAdminCatalog);
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <BackLink href={LIST_HREF} label="All categories" />
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Ready categories</h1>
        <p className="mt-1 text-sm text-slate-600">Tick the ones you want. What LIA already has is left out.</p>
      </header>
      {!canWrite ? <p className={`p-6 text-sm text-slate-700 ${requestCardClass}`}>Your account can only view categories.</p>
        : catalog ? <ReadyCategories catalog={catalog} reload={reload} />
        : failed ? <LoadFailed text="This page didn’t load. Check your connection and try again." onRetry={() => void reload()} />
        : <div role="status" aria-label="Loading categories" className="h-96 animate-pulse rounded-3xl bg-slate-200/60 motion-reduce:animate-none" />}
    </div>
  );
}
