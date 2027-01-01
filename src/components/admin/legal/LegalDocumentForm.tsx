"use client";

import {useState, type FormEvent, type ReactNode} from "react";
import {LoaderCircle} from "lucide-react";
import {AdminFormCard} from "@/components/admin/AdminFormCard";
import {LegalDates} from "@/components/legal/LegalDates";
import {LegalText} from "@/components/legal/LegalText";
import {focusRing, FormField, inputClass, SwitchField} from "@/components/store/StoreFormFields";
import {DateInput} from "@/components/ui/DateInput";
import {useUnsavedChanges} from "@/hooks/useUnsavedChanges";
import type {LegalDocumentInput} from "@/services/legal/adminLegalDocumentsClientService";
import {legalDateLabel, legalDay, legalPage, today, versionLabel} from "@/utils/legalDocuments";

type Errors = Partial<Record<"title" | "effective" | "content", string>>;

interface LegalDocumentFormProps {
  initial: LegalDocumentInput;
  /** Set for a document LIA doesn't have yet, which needs an audience. */
  isNewDocument: boolean;
  /** Set for a version that isn't saved yet. */
  isNew: boolean;
  /** Returns the problem with a title, if any. */
  checkTitle?: (title: string) => string | undefined;
  /** Should throw when saving fails. */
  onSave: (draft: LegalDocumentInput) => Promise<void>;
  /** Buttons for a saved draft. They get a function that saves any changes first, and resolves to false if it can't. */
  side?: (saveChanges: () => Promise<boolean>, saving: boolean) => ReactNode;
}

const VIEWS = [{value: "write", label: "Write"}, {value: "preview", label: "Preview"}] as const;

export function LegalDocumentForm({initial, isNewDocument, isNew, checkTitle, onSave, side}: LegalDocumentFormProps) {
  const [title, setTitle] = useState(initial.title);
  const [audience, setAudience] = useState(initial.audience);
  const [effective, setEffective] = useState(legalDay(initial.effectiveDate));
  const [summary, setSummary] = useState(initial.changeSummary);
  const [content, setContent] = useState(initial.content);
  const [asks, setAsks] = useState(initial.requiresAcceptance);
  const [view, setView] = useState<"write" | "preview">("write");
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const page = legalPage(initial.documentKey);
  /* The server trims text, so spaces at the ends are not a change. */
  const changed = title.trim() !== initial.title.trim() || audience !== initial.audience || effective !== legalDay(initial.effectiveDate) ||
    summary.trim() !== initial.changeSummary.trim() || content.trim() !== initial.content.trim() || asks !== initial.requiresAcceptance;
  useUnsavedChanges(changed && !saving);

  const save = async (): Promise<boolean> => {
    const titleProblem = title.trim() ? checkTitle?.(title.trim()) : "Enter a title.";
    const next: Errors = {
      ...(titleProblem ? {title: titleProblem} : {}),
      ...(effective ? {} : {effective: "Choose a date."}),
      ...(content.trim() ? {} : {content: "Write the document first."}),
    };
    setErrors(next);
    setError("");
    const problem = Object.keys(next)[0];
    if (problem) {
      setView("write");
      window.requestAnimationFrame(() => document.getElementById(`legal-${problem}`)?.focus());
      return false;
    }
    setSaving(true);
    try {
      await onSave({...initial, title: title.trim(), audience, effectiveDate: legalDateLabel(effective), lastUpdated: legalDateLabel(today()), changeSummary: summary.trim(), content: content.trim(), requiresAcceptance: asks});
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The draft could not be saved. Please try again.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void save();
  };

  return (
    <div className={side ? "grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]" : ""}>
      {side && <div className="lg:sticky lg:top-20 lg:order-last">{side(async () => !changed || save(), saving)}</div>}
      <form noValidate onSubmit={submit} className="min-w-0 space-y-5">
        <fieldset disabled={saving} className="min-w-0 space-y-5">
          <AdminFormCard title="About this version">
            <FormField id="legal-title" label="Title" error={errors.title}>
              {(control) => <input {...control} value={title} maxLength={160} onChange={(event) => { setTitle(event.target.value); setErrors({...errors, title: undefined}); }} className={inputClass} />}
            </FormField>
            {isNewDocument && (
              <FormField id="legal-audience" label="Who it’s for">
                {(control) => (
                  <select {...control} value={audience} onChange={(event) => setAudience(event.target.value)} className={inputClass}>
                    <option value="customer">Customers</option>
                    <option value="store">Stores</option>
                    <option value="driver">Drivers</option>
                  </select>
                )}
              </FormField>
            )}
            <FormField id="legal-effective" label="In effect from" hint={page ? "Shown to readers. The text itself changes as soon as you publish." : undefined} error={errors.effective}>
              {(control) => <DateInput {...control} type="date" value={effective} onChange={(event) => { setEffective(event.target.value); setErrors({...errors, effective: undefined}); }} wrapperClassName="sm:max-w-56" className={inputClass} />}
            </FormField>
            <FormField id="legal-summary" label="What changed" optional hint="Only your team sees this.">
              {(control) => <textarea {...control} rows={3} maxLength={1000} value={summary} onChange={(event) => setSummary(event.target.value)} className={`${inputClass} !h-auto py-3 leading-6`} />}
            </FormField>
            {page?.canAskCustomers && <SwitchField label="Customers must accept this version" description="They can’t keep using LIA until they do. Turn it off for small fixes." checked={asks} onChange={setAsks} />}
          </AdminFormCard>

          <section aria-labelledby="legal-text-heading" className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="legal-text-heading" className="text-lg font-semibold text-slate-900">Text</h2>
              <div role="group" aria-label="Write or preview" className="flex rounded-xl bg-slate-100 p-1">
                {VIEWS.map(({value, label}) => (
                  <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)} className={`h-9 rounded-lg px-4 text-sm font-semibold transition-colors ${view === value ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"} ${focusRing}`}>{label}</button>
                ))}
              </div>
            </div>
            <div className="mt-5">
              {view === "write" ? (
                <FormField id="legal-content" label="Document text" hint="Leave an empty line between paragraphs. Start a heading with a number, like “1. Returns”." error={errors.content}>
                  {(control) => <textarea {...control} rows={22} maxLength={200_000} value={content} onChange={(event) => { setContent(event.target.value); setErrors({...errors, content: undefined}); }} className={`${inputClass} !h-auto py-3 leading-7`} />}
                </FormField>
              ) : content.trim() ? (
                <>
                  <LegalDates effectiveDate={effective ? legalDateLabel(effective) : "Not chosen"} lastUpdated={changed ? legalDateLabel(today()) : initial.lastUpdated} version={initial.version || "Version 1"} />
                  <LegalText content={content} />
                </>
              ) : <p className="py-10 text-center text-sm text-slate-500">Nothing to preview yet.</p>}
            </div>
          </section>
        </fieldset>

        {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <button type="submit" disabled={saving || (!isNew && !changed)} className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-50 sm:h-11 ${focusRing}`}>
            {saving && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} Save draft
          </button>
          <p className="text-sm text-slate-500">{isNew ? "Nobody sees a draft until you publish it." : changed ? "You have changes that aren’t saved." : `${versionLabel(initial.version)} is saved.`}</p>
        </div>
      </form>
    </div>
  );
}
