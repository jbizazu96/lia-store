"use client";

import {useState, type FormEvent} from "react";
import {LoaderCircle} from "lucide-react";
import {reviewCardClass} from "@/components/admin/review/ReviewParts";
import {focusRing, FormField, inputClass} from "@/components/store/StoreFormFields";
import type {DeliveryZoneDraft} from "@/types/deliveryZone";
import {MAX_ZONE_MILES, parseZipCodes, US_STATES, ZONE_TIME_ZONES} from "@/utils/deliveryZones";

interface ZoneFormProps {
  initial: DeliveryZoneDraft;
  writable: boolean;
  isNew?: boolean;
  /** Should throw when saving fails. */
  onSave: (draft: DeliveryZoneDraft) => Promise<void>;
}

const areaClass = `${inputClass} !h-auto min-h-24 py-3 leading-6`;

/** The name, distance, time zone and ZIP codes of a delivery zone. */
export function ZoneForm({initial, writable, isNew = false, onSave}: ZoneFormProps) {
  const [name, setName] = useState(initial.name);
  const [state, setState] = useState(initial.primaryStateCode);
  const [timeZone, setTimeZone] = useState(initial.timeZone);
  const [miles, setMiles] = useState(String(initial.maximumRouteMiles));
  const [note, setNote] = useState(initial.description);
  const [zipText, setZipText] = useState(initial.postalCodes.join(", "));
  const [placeText, setPlaceText] = useState(initial.placeIds.join("\n"));
  const [errors, setErrors] = useState<{name?: string; miles?: string; zips?: string}>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const {zipCodes, invalid} = parseZipCodes(zipText);
  const placeIds = [...new Set(placeText.split(/\n+/).map((value) => value.trim()).filter(Boolean))];
  const draft: DeliveryZoneDraft = {
    name: name.trim(),
    description: note.trim(),
    primaryStateCode: state,
    timeZone,
    maximumRouteMiles: Number(miles),
    isActive: initial.isActive,
    postalCodes: zipCodes,
    placeIds,
  };
  const changed = isNew || invalid.length > 0 || JSON.stringify(draft) !== JSON.stringify(initial);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const radius = Number(miles);
    const next = {
      ...(draft.name.length < 3 ? {name: "Enter a name with at least 3 letters."} : {}),
      ...(!Number.isInteger(radius) || radius < 1 || radius > MAX_ZONE_MILES ? {miles: `Enter a whole number from 1 to ${MAX_ZONE_MILES}.`} : {}),
      ...(invalid.length > 0 ? {zips: `Check ${invalid.slice(0, 3).join(", ")}. A ZIP code has 5 digits.`} : {}),
    };
    setErrors(next);
    setError("");
    const firstProblem = next.name ? "zone-name" : next.miles ? "zone-miles" : next.zips ? "zone-zips" : "";
    if (firstProblem) {
      document.getElementById(firstProblem)?.focus();
      return;
    }
    setSaving(true);
    try {
      await onSave(draft);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The zone could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={(event) => void save(event)} aria-labelledby="details-heading" className={reviewCardClass}>
      <h2 id="details-heading" className="text-base font-semibold text-slate-900">Zone details</h2>
      <fieldset disabled={!writable || saving} className="mt-5 min-w-0 space-y-5">
        <FormField id="zone-name" label="Name" error={errors.name}>
          {(control) => <input {...control} value={name} maxLength={80} placeholder="Iowa City Area" onChange={(event) => { setName(event.target.value); setErrors({...errors, name: undefined}); }} className={inputClass} />}
        </FormField>
        <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
          <FormField id="zone-state" label="Main state">
            {(control) => <select {...control} value={state} onChange={(event) => setState(event.target.value)} className={inputClass}>{US_STATES.map((code) => <option key={code}>{code}</option>)}</select>}
          </FormField>
          <FormField id="zone-time" label="Time zone">
            {(control) => <select {...control} value={timeZone} onChange={(event) => setTimeZone(event.target.value)} className={inputClass}>{ZONE_TIME_ZONES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>}
          </FormField>
        </div>
        <FormField id="zone-miles" label="Longest delivery, in miles" hint={`Driving distance from the store to the customer, up to ${MAX_ZONE_MILES}.`} error={errors.miles}>
          {(control) => <input {...control} type="number" inputMode="numeric" min={1} max={MAX_ZONE_MILES} value={miles} onChange={(event) => { setMiles(event.target.value); setErrors({...errors, miles: undefined}); }} className={`${inputClass} max-w-36`} />}
        </FormField>
        <FormField id="zone-zips" label="ZIP codes" optional hint={`${zipCodes.length > 0 ? `${zipCodes.length} added. ` : ""}Separate them with commas or spaces. LIA checks ZIP codes before city names.`} error={errors.zips}>
          {(control) => <textarea {...control} inputMode="text" value={zipText} placeholder="52240, 52241, 52317" onChange={(event) => { setZipText(event.target.value); setErrors({...errors, zips: undefined}); }} className={areaClass} />}
        </FormField>
        <FormField id="zone-note" label="Note for admins" optional>
          {(control) => <textarea {...control} value={note} maxLength={300} onChange={(event) => setNote(event.target.value)} className={areaClass} />}
        </FormField>
        <details open={initial.placeIds.length > 0 || undefined} className="group rounded-xl border border-slate-200 px-4">
          <summary className="cursor-pointer rounded py-3 text-sm font-medium text-slate-700 outline-none focus-visible:ring-2 focus-visible:ring-orange-500">Google place IDs</summary>
          <div className="pb-4">
            <FormField id="zone-places" label="One place ID per line" optional hint="Only needed when Google gives an address a different city name.">
              {(control) => <textarea {...control} value={placeText} placeholder="ChIJ…" onChange={(event) => setPlaceText(event.target.value)} className={areaClass} />}
            </FormField>
          </div>
        </details>
      </fieldset>
      {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-800">{error}</p>}
      {writable && changed && (
        <button type="submit" disabled={saving} className={`mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 sm:h-11 sm:w-auto ${focusRing}`}>
          {saving && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} {isNew ? "Add zone" : "Save changes"}
        </button>
      )}
    </form>
  );
}
