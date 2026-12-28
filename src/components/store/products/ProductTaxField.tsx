import {CheckCircle2} from "lucide-react";
import {FieldError} from "@/components/store/StoreFormFields";

export interface TaxClassificationOption {
  id: string;
  name: string;
  description: string;
}

interface ProductTaxFieldProps {
  id: string;
  options: TaxClassificationOption[];
  automatic: TaxClassificationOption | undefined;
  needsChoice: boolean;
  selectedId: string | null;
  loading: boolean;
  loadError: string;
  error?: string;
  item: string;
  listedLabel: string;
  onSelect: (id: string) => void;
}

/** Tax type for the chosen category: picked by LIA, or confirmed by the store. */
export function ProductTaxField({id, options, automatic, needsChoice, selectedId, loading, loadError, error, item, listedLabel, onSelect}: ProductTaxFieldProps) {
  const errorId = `${id}-message`;

  const renderBody = () => {
    if (loading) return <p className="text-sm text-slate-500">Loading tax options…</p>;
    if (loadError) return <p className="text-sm font-medium text-red-700">{loadError}</p>;
    if (options.length === 0) {
      return (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm leading-6 text-amber-900">
          LIA still needs to set up tax for this category. Until then, you can save this {item} with “{listedLabel}” turned off.
        </p>
      );
    }
    if (!needsChoice) {
      return (
        <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3.5">
          <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
          <div className="text-sm">
            <p className="font-medium text-slate-900">{automatic?.name}</p>
            <p className="mt-0.5 text-slate-600">Set by LIA for this category. Nothing to do here.</p>
          </div>
        </div>
      );
    }
    return (
      <>
        <p className="mb-3 text-sm text-slate-500">Pick the one that best describes this {item}, so sales tax is right.</p>
        <div className="space-y-2">
          {options.map((option) => (
            <label key={option.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${selectedId === option.id ? "border-orange-500 bg-orange-50/60" : "border-slate-200 bg-white hover:border-slate-300"}`}>
              <input type="radio" name="taxCategoryId" checked={selectedId === option.id} onChange={() => onSelect(option.id)} className="mt-0.5 h-4 w-4 shrink-0 accent-orange-600" />
              <span className="text-sm">
                <span className="block font-medium text-slate-900">{option.name}</span>
                <span className="mt-0.5 block text-slate-500">{option.description}</span>
              </span>
            </label>
          ))}
        </div>
      </>
    );
  };

  return (
    <fieldset id={id} tabIndex={-1} aria-describedby={error ? errorId : undefined} className="min-w-0 outline-none">
      <legend className="mb-1.5 text-sm font-medium text-slate-700">Tax type</legend>
      {renderBody()}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </fieldset>
  );
}
