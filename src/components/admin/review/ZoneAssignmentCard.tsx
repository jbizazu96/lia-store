"use client";

import {useEffect, useState} from "react";
import {LoaderCircle} from "lucide-react";
import {focusRing, inputClass} from "@/components/store/StoreFormFields";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {DeliveryZone} from "@/types/deliveryZone";

interface ZoneAssignmentCardProps {
  accountType: "customer" | "store" | "driver";
  accountId: string;
  homeZoneId: string | null;
  /** The other zones a store or driver serves, or a customer may order from. */
  extraZoneIds: string[];
  writable: boolean;
  onSaved: () => Promise<void>;
}

const sameZones = (a: string[], b: string[]) => a.length === b.length && a.every((id) => b.includes(id));

/** Which delivery zones a customer, store or driver belongs to. */
export function ZoneAssignmentCard({accountType, accountId, homeZoneId, extraZoneIds, writable, onSaved}: ZoneAssignmentCardProps) {
  const isCustomer = accountType === "customer";
  const {showSuccess} = useSuccessToast();
  const [zones, setZones] = useState<DeliveryZone[] | null>(null);
  const [home, setHome] = useState(homeZoneId ?? "");
  const [extras, setExtras] = useState(extraZoneIds);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void adminWorkspaceClientService.getDeliveryZones()
      .then((result) => setZones(result.zones.filter((zone) => zone.isActive || zone.id === homeZoneId || extraZoneIds.includes(zone.id))))
      .catch((reason: unknown) => {
        console.error("Failed to load delivery zones:", reason);
        setError("The delivery zones didn’t load. Refresh the page to try again.");
      });
    // The saved zones only decide which switched-off zones stay visible.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changed = home !== (homeZoneId ?? "") || !sameZones(extras, extraZoneIds);

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const zoneIds = extras.filter((id) => id !== home);
      await adminWorkspaceClientService.setAccountZoneAssignment({
        accountType,
        accountId,
        homeZoneId: home || null,
        serviceZoneIds: isCustomer ? [] : zoneIds,
        orderZoneIds: isCustomer ? zoneIds : [],
      });
      await onSaved();
      showSuccess("Delivery zones saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The zones could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const locked = !writable || saving;

  return (
    <section aria-labelledby="zones-heading" className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <h2 id="zones-heading" className="text-base font-semibold text-slate-900">Delivery zones</h2>
      <p className="mt-0.5 text-sm text-slate-500">LIA picks the home zone from the address. Change it only if it’s wrong.</p>
      {zones && (
        <>
          <label className="mt-4 block max-w-md text-sm font-medium text-slate-700">
            Home zone
            <select
              value={home}
              disabled={locked}
              onChange={(event) => {
                setHome(event.target.value);
                setExtras((current) => current.filter((id) => id !== event.target.value));
              }}
              className={`${inputClass} mt-1.5`}
            >
              <option value="">No zone (standard prices)</option>
              {zones.map((zone) => <option key={zone.id} value={zone.id}>{zone.name} ({zone.primaryStateCode})</option>)}
            </select>
          </label>
          <fieldset disabled={locked} className="mt-5">
            <legend className="text-sm font-medium text-slate-700">{isCustomer ? "Can also order from" : "Also serves"}</legend>
            {isCustomer && <p className="mt-0.5 text-sm text-slate-500">Stores here can deliver to them even when they’re farther than usual. The delivery fee covers the full distance.</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              {zones.filter((zone) => zone.id !== home).map((zone) => (
                <label key={zone.id} className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-800 transition-colors hover:bg-slate-50 has-[:checked]:border-orange-300 has-[:checked]:bg-orange-50 has-[:disabled]:cursor-default">
                  <input
                    type="checkbox"
                    checked={extras.includes(zone.id)}
                    onChange={() => setExtras((current) => current.includes(zone.id) ? current.filter((id) => id !== zone.id) : [...current, zone.id])}
                    className="h-4 w-4 accent-orange-600"
                  />
                  {zone.name}
                </label>
              ))}
            </div>
          </fieldset>
        </>
      )}
      {!zones && !error && <div role="status" aria-label="Loading delivery zones" className="mt-4 h-24 animate-pulse rounded-xl bg-slate-100" />}
      {error && <p role="alert" className="mt-4 text-sm font-medium text-red-700">{error}</p>}
      {writable && zones && changed && (
        <button type="button" disabled={saving} onClick={() => void save()} className={`mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 disabled:opacity-60 ${focusRing}`}>
          {saving && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} Save zones
        </button>
      )}
    </section>
  );
}
