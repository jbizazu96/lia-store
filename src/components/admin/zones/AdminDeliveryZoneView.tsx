"use client";

import {useCallback, useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {AlertTriangle, ArrowLeft, CircleDollarSign} from "lucide-react";
import {ActionButton, reviewCardClass, StateRow} from "@/components/admin/review/ReviewParts";
import {ZoneCitiesCard} from "@/components/admin/zones/ZoneCitiesCard";
import {ZoneForm} from "@/components/admin/zones/ZoneForm";
import {ZoneStatusBadge} from "@/components/admin/zones/ZoneParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import {zoneHasArea, zoneSummary, zoneToDraft} from "@/utils/deliveryZones";

const LIST_HREF = "/admin/delivery-zones";

/** The error sits at the top, but the delete button is at the bottom. */
function bringIntoView(element: HTMLElement | null) {
  element?.scrollIntoView({block: "center"});
}

export function ZonesBackLink() {
  return (
    <Link href={LIST_HREF} className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 transition-colors hover:text-orange-700 ${focusRing}`}>
      <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All zones
    </Link>
  );
}

export function AdminDeliveryZoneView({zoneId}: {zoneId: string}) {
  const router = useRouter();
  const writable = useAdminAccess().canWrite("delivery_zones");
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  /* There is no server call for a single zone, and the full list is short. */
  const {application: loaded, failed, busy, error, setError, reload, run} = useApplicationReview(useCallback(async () => ({
    zone: (await adminWorkspaceClientService.getDeliveryZones()).zones.find(({id}) => id === zoneId) ?? null,
  }), [zoneId]));
  const [deleting, setDeleting] = useState(false);
  const zone = loaded?.zone ?? null;

  const setActive = async (isActive: boolean) => {
    if (!zone) return;
    const agreed = await confirm(isActive ? {
      title: "Turn on this zone?",
      message: "Its distance and prices apply to the accounts in it, and new addresses can match it.",
      confirmLabel: "Turn on",
      cancelLabel: "Not now",
    } : {
      title: "Turn off this zone?",
      message: "Its accounts go to the standard distance and prices, and new addresses won’t match it.",
      confirmLabel: "Turn off",
      cancelLabel: "Keep on",
      destructive: true,
    });
    if (agreed) await run("status", () => adminWorkspaceClientService.updateDeliveryZone(zone.id, {...zoneToDraft(zone), isActive}), isActive ? "Zone turned on." : "Zone turned off.");
  };

  const remove = async () => {
    if (!zone) return;
    const agreed = await confirm({
      title: `Delete ${zone.name}?`,
      message: "This can’t be undone. If a customer, store or driver is still in this zone, LIA won’t delete it.",
      confirmLabel: "Delete zone",
      cancelLabel: "Keep zone",
      destructive: true,
    });
    if (!agreed) return;
    setDeleting(true);
    setError("");
    try {
      await adminWorkspaceClientService.deleteDeliveryZone(zone.id);
      showSuccess("Zone deleted.");
      router.replace(LIST_HREF);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The zone could not be deleted. Please try again.");
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <ZonesBackLink />

      {zone && (
        <header>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="min-w-0 break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{zone.name}</h1>
            <ZoneStatusBadge active={zone.isActive} />
          </div>
          <p className="mt-1 text-sm text-slate-500">{zoneSummary(zone)}</p>
        </header>
      )}

      {failed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">{zone ? "This page couldn’t refresh, so it may be out of date." : "This zone didn’t load. Check your connection and try again."}</p>
          <button data-admin-read-action type="button" onClick={() => void reload()} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>Try again</button>
        </div>
      )}
      {error && <p ref={bringIntoView} role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}
      {zone && !zoneHasArea(zone) && (
        <p className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-amber-700" /> Add a city or ZIP code so addresses can match this zone.
        </p>
      )}

      {zone ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-5 lg:sticky lg:top-8 lg:order-last">
            <section aria-labelledby="status-heading" className="rounded-2xl border border-slate-200/80 bg-white p-5">
              <h2 id="status-heading" className="text-base font-semibold text-slate-900">Status</h2>
              <ul className="mt-4">
                <StateRow on={zone.isActive} label={zone.isActive ? "This zone is on" : "This zone is off"} note={zone.isActive ? "Its distance and prices apply." : "The standard distance and prices apply."} />
              </ul>
              <div className="mt-5 space-y-3">
                <Link href={`${LIST_HREF}/${zone.id}/pricing`} className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 ${focusRing}`}>
                  <CircleDollarSign aria-hidden="true" className="h-4 w-4 text-orange-600" /> Prices in this zone
                </Link>
                {writable && (zone.isActive
                  ? <ActionButton label="Turn off zone" tone="plain" busy={busy === "status"} disabled={busy !== ""} onClick={() => void setActive(false)} />
                  : <ActionButton label="Turn on zone" tone="primary" busy={busy === "status"} disabled={busy !== ""} onClick={() => void setActive(true)} />)}
              </div>
            </section>
          </div>
          <div className="min-w-0 space-y-5">
            <ZoneCitiesCard zone={zone} writable={writable} onSaved={reload} />
            {/* A new key after saving shows the saved values. Turning the zone on or off keeps unsaved typing. */}
            <ZoneForm
              key={JSON.stringify({...zoneToDraft(zone), isActive: null})}
              initial={zoneToDraft(zone)}
              writable={writable}
              onSave={async (draft) => {
                await adminWorkspaceClientService.updateDeliveryZone(zone.id, draft);
                showSuccess("Zone saved.");
                await reload();
              }}
            />
            {writable && (
              <section aria-labelledby="delete-heading" className={`${reviewCardClass} flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between`}>
                <div>
                  <h2 id="delete-heading" className="text-base font-semibold text-slate-900">Delete this zone</h2>
                  <p className="mt-0.5 text-sm text-slate-500">Move its customers, stores and drivers to another zone first.</p>
                </div>
                <div className="shrink-0 lg:w-40"><ActionButton label="Delete zone" tone="danger" busy={deleting} disabled={busy !== ""} onClick={() => void remove()} /></div>
              </section>
            )}
          </div>
        </div>
      ) : loaded ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
          <h1 className="text-lg font-semibold text-slate-900">This zone doesn’t exist</h1>
          <p className="mt-1 text-sm text-slate-500">It may have been deleted.</p>
        </div>
      ) : !failed && (
        <div role="status" aria-label="Loading delivery zone" className="animate-pulse space-y-5">
          <div className="h-9 w-72 max-w-full rounded-lg bg-slate-200/70" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]"><div className="h-96 rounded-2xl bg-slate-200/50" /><div className="h-56 rounded-2xl bg-slate-200/50" /></div>
        </div>
      )}
    </div>
  );
}
