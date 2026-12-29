"use client";

import {useState, type FormEvent} from "react";
import {LoaderCircle} from "lucide-react";
import {reviewCardClass} from "@/components/admin/review/ReviewParts";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminDriverApplicationDetail} from "@/types/adminWorkspace";

interface DriverRadiusCardProps {
  driver: AdminDriverApplicationDetail;
  writable: boolean;
  onSaved: () => Promise<void>;
}

const miles = (count: number) => `${count} ${count === 1 ? "mile" : "miles"}`;

/** How far a driver may go. LIA can approve up to what the driver asked for. */
export function DriverRadiusCard({driver, writable, onSaved}: DriverRadiusCardProps) {
  const {showSuccess} = useSuccessToast();
  const {preferredRadiusMiles: requested, approvedRadiusMiles: approved} = driver.serviceArea;
  const [value, setValue] = useState(approved ? String(approved) : "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const editable = writable && requested !== null && driver.status !== "suspended";

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const radius = Number(value);
    if (!Number.isInteger(radius) || radius <= 0 || requested === null || radius > requested) {
      setError(`Enter a whole number of miles, up to ${requested}.`);
      return;
    }
    setSaving(true);
    setError("");
    try {
      await adminWorkspaceClientService.setDriverApprovedRadius(driver.id, radius);
      showSuccess("Delivery radius saved.");
      await onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The radius could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="radius-heading" className={reviewCardClass}>
      <h2 id="radius-heading" className="text-base font-semibold text-slate-900">Delivery radius</h2>
      <p className="mt-0.5 text-sm text-slate-500">
        {requested === null ? "The driver hasn’t asked for a radius yet." : `The driver asked for ${miles(requested)}. ${approved ? `LIA approved ${miles(approved)}.` : "LIA hasn’t approved a radius yet."}`}
      </p>
      {editable && (
        <form noValidate onSubmit={(event) => void save(event)} className="mt-4">
          <label htmlFor="approved-radius" className="block text-sm font-medium text-slate-700">Approved miles</label>
          <div className="mt-1.5 flex max-w-xs gap-3">
            <input id="approved-radius" type="number" inputMode="numeric" min={1} max={requested} value={value} disabled={saving} aria-invalid={error !== ""} aria-describedby={error ? "radius-error" : undefined} onChange={(event) => { setValue(event.target.value); setError(""); }} className={`${inputClass} min-w-0`} />
            <button type="submit" disabled={saving || value === "" || Number(value) === approved} className={`inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-50 sm:h-11 ${focusRing}`}>
              {saving && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} Save
            </button>
          </div>
          {error && <p id="radius-error" role="alert" className="mt-2 text-sm font-medium text-red-700">{error}</p>}
        </form>
      )}
    </section>
  );
}
