"use client";

import {useState, type FormEvent} from "react";
import {LoaderCircle, Plus, X} from "lucide-react";
import {reviewCardClass} from "@/components/admin/review/ReviewParts";
import {FieldError, focusRing, inputClass} from "@/components/store/StoreFormFields";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {DeliveryZone, DeliveryZoneCity} from "@/types/deliveryZone";
import {US_STATES} from "@/utils/deliveryZones";

interface ZoneCitiesCardProps {
  zone: DeliveryZone;
  writable: boolean;
  onSaved: () => Promise<void>;
}

/** The cities in a zone. Each one is saved as soon as it is added or removed. */
export function ZoneCitiesCard({zone, writable, onSaved}: ZoneCitiesCardProps) {
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const [name, setName] = useState("");
  const [state, setState] = useState(zone.primaryStateCode);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const save = async (key: string, action: () => Promise<unknown>, done: string) => {
    setBusy(key);
    setError("");
    try {
      await action();
      showSuccess(done);
      await onSaved();
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The city could not be saved. Please try again.");
      return false;
    } finally {
      setBusy("");
    }
  };

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const city = name.trim();
    if (city.length < 2) {
      setError("Enter a city name.");
      return;
    }
    /* Two names saved as one city would never match an address. */
    if (/[,;/&]|\sand\s/i.test(city)) {
      setError("Add one city at a time.");
      return;
    }
    if (await save("add", () => adminWorkspaceClientService.addDeliveryZoneCity(zone.id, city, state), `${city} added.`)) setName("");
  };

  const remove = async (city: DeliveryZoneCity) => {
    const agreed = await confirm({
      title: `Remove ${city.name}?`,
      message: "New addresses there won’t match this zone by city. Accounts already in the zone stay until you update them.",
      confirmLabel: "Remove city",
      cancelLabel: "Keep city",
      destructive: true,
    });
    if (agreed) await save(city.key, () => adminWorkspaceClientService.removeDeliveryZoneCity(zone.id, city.key), `${city.name} removed.`);
  };

  return (
    <section aria-labelledby="cities-heading" className={reviewCardClass}>
      <h2 id="cities-heading" className="text-base font-semibold text-slate-900">Cities <span className="font-normal tabular-nums text-slate-500">({zone.cities.length})</span></h2>
      <p className="mt-0.5 text-sm text-slate-500">A city can be in only one zone.</p>
      {writable && (
        <form noValidate onSubmit={(event) => void add(event)} className="mt-4">
          <div className="flex flex-wrap gap-3">
            <label className="min-w-0 flex-1 basis-44"><span className="sr-only">City name</span>
              <input value={name} maxLength={80} disabled={busy !== ""} placeholder="City name" aria-invalid={error !== ""} aria-describedby={error ? "city-error" : undefined} onChange={(event) => { setName(event.target.value); setError(""); }} className={inputClass} />
            </label>
            <label className="w-24 shrink-0"><span className="sr-only">State</span>
              <select value={state} disabled={busy !== ""} onChange={(event) => setState(event.target.value)} className={inputClass}>{US_STATES.map((code) => <option key={code}>{code}</option>)}</select>
            </label>
            <button type="submit" disabled={busy !== "" || name.trim() === ""} className={`inline-flex h-12 grow items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-50 sm:h-11 sm:grow-0 ${focusRing}`}>
              {busy === "add" ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Plus aria-hidden="true" className="h-4 w-4" />} Add city
            </button>
          </div>
        </form>
      )}
      {error && <div role="alert"><FieldError id="city-error">{error}</FieldError></div>}
      {zone.cities.length === 0 ? <p className="mt-4 text-sm text-slate-500">No cities yet.</p> : (
        <ul className="mt-4 flex flex-wrap gap-2">
          {zone.cities.map((city) => (
            <li key={city.key} className={`inline-flex min-h-10 max-w-full items-center rounded-full border border-slate-200 bg-slate-50 pl-3.5 text-sm text-slate-800 ${writable ? "" : "pr-3.5"}`}>
              <span className="min-w-0 break-words">{city.name}{city.stateCode !== zone.primaryStateCode && `, ${city.stateCode}`}</span>
              {writable && (
                <button type="button" disabled={busy !== ""} onClick={() => void remove(city)} aria-label={`Remove ${city.name}, ${city.stateCode}`} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-50 ${focusRing}`}>
                  {busy === city.key ? <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" /> : <X aria-hidden="true" className="h-4 w-4" />}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
