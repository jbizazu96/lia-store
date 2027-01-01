"use client";

import {useState, type FormEvent, type ReactNode} from "react";
import {AdminFormCard} from "@/components/admin/AdminFormCard";
import {primaryButton, Spinner} from "@/components/admin/catalog/CatalogParts";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {LoadFailed} from "@/components/admin/requests/RequestParts";
import {FormField, inputClass} from "@/components/store/StoreFormFields";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";

interface StockPolicy {lowStockThreshold: number; inventoryEmailsPerDay: number}

const MAX_THRESHOLD = 100_000;
const EMAIL_CHOICES = ["No emails", "1 a day", "2 a day", "3 a day", "4 a day"];

/** The rule in words, with the numbers in the form. */
function example(threshold: string, emails: number): string {
  const limit = Number(threshold);
  if (threshold.trim() === "" || !Number.isInteger(limit) || limit < 0) return "Enter a number to see what the rule does.";
  if (limit === 0) return "No product is marked low, and stores get no emails about it.";
  const mark = `A product is marked low once ${limit === 1 ? "only 1 is" : `${limit.toLocaleString("en-US")} or fewer are`} left.`;
  return `${mark} ${emails === 0 ? "Stores see it on their site, without an email." : `Its store gets an email, at most ${emails === 1 ? "once" : `${emails} times`} a day.`}`;
}

function StockForm({policy, writable, onSaved}: {policy: StockPolicy; writable: boolean; onSaved: () => Promise<void>}) {
  const {showSuccess} = useSuccessToast();
  const [threshold, setThreshold] = useState(String(policy.lowStockThreshold));
  const [emails, setEmails] = useState(policy.inventoryEmailsPerDay);
  const [saving, setSaving] = useState(false);
  const [thresholdError, setThresholdError] = useState("");
  const [error, setError] = useState("");
  const changed = threshold !== String(policy.lowStockThreshold) || emails !== policy.inventoryEmailsPerDay;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const lowStockThreshold = Number(threshold);
    if (threshold.trim() === "" || !Number.isInteger(lowStockThreshold) || lowStockThreshold < 0 || lowStockThreshold > MAX_THRESHOLD) {
      setThresholdError("Enter a whole number from 0 to 100,000.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const {productsUpdated} = await adminWorkspaceClientService.saveProductCatalogPolicy({lowStockThreshold, inventoryEmailsPerDay: emails});
      showSuccess(productsUpdated > 0 ? `Saved. ${productsUpdated.toLocaleString("en-US")} products updated.` : "Stock alerts saved.");
      await onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The stock alerts could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={(event) => void save(event)}>
      <AdminFormCard title="The rule" description="Stores can’t change it.">
        <fieldset disabled={!writable || saving} className="grid min-w-0 gap-5 lg:grid-cols-2">
          <FormField id="stock-threshold" label="Low stock starts at" hint="A product with this many left, or fewer, is marked low. Enter 0 to turn this off." error={thresholdError}>
            {(control) => <input {...control} type="number" inputMode="numeric" min={0} max={MAX_THRESHOLD} value={threshold} onChange={(event) => { setThreshold(event.target.value); setThresholdError(""); }} className={inputClass} />}
          </FormField>
          <FormField id="stock-emails" label="Low stock emails" hint="Each email lists all of a store’s low products together.">
            {(control) => <select {...control} value={emails} onChange={(event) => setEmails(Number(event.target.value))} className={inputClass}>{EMAIL_CHOICES.map((label, count) => <option key={label} value={count}>{label}</option>)}</select>}
          </FormField>
        </fieldset>
        <div className="rounded-2xl bg-orange-50 p-4 text-sm text-orange-950">
          <p className="font-semibold">What happens</p>
          <p className="mt-1">{example(threshold, emails)}</p>
        </div>
        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
        {writable && changed && <button type="submit" disabled={saving} className={`${primaryButton} w-full sm:w-auto`}>{saving && <Spinner />} Save changes</button>}
      </AdminFormCard>
    </form>
  );
}

const fetchPolicy = () => adminWorkspaceClientService.getProductCatalogPolicy();

export function StockAlertsTab({writable, children}: {writable: boolean; children: ReactNode}) {
  const {application: policy, failed, reload} = useApplicationReview<StockPolicy>(fetchPolicy);
  return (
    <>
      <OrangeTop
        label="Catalog"
        title={!policy ? "Stock alerts" : policy.lowStockThreshold === 0 ? "Stock alerts are off" : `Low stock starts at ${policy.lowStockThreshold.toLocaleString("en-US")}`}
        text="One rule for every store, so they know when to fill their shelves."
      />
      {children}
      {failed && <LoadFailed text="The stock alerts didn’t load. Check your connection and try again." onRetry={() => void reload()} />}
      {policy
        ? <StockForm key={JSON.stringify(policy)} policy={policy} writable={writable} onSaved={reload} />
        : !failed && <div role="status" aria-label="Loading stock alerts" className="h-72 animate-pulse rounded-3xl bg-slate-200/50 motion-reduce:animate-none" />}
    </>
  );
}
