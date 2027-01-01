"use client";

import {useCallback, useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {AlertTriangle, CircleDollarSign, MapPin} from "lucide-react";
import {BackLink} from "@/components/admin/BackLink";
import {requestCardClass} from "@/components/admin/requests/RequestParts";
import {AccountPage, type AccountPart} from "@/components/admin/review/AccountPage";
import {ActionButton} from "@/components/admin/review/ReviewParts";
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

const LIST_HREF = "/delivery-zones";
/* While it loads, no part shows. */
const NO_PARTS: AccountPart[] = [{id: "cities", label: "Cities", content: null}];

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

  if (loaded && !zone) return (
    <div className="mx-auto max-w-6xl space-y-5">
      <BackLink href={LIST_HREF} label="All zones" />
      <div className={`px-6 py-16 text-center ${requestCardClass}`}>
        <h1 className="text-lg font-semibold text-slate-900">This zone doesn’t exist</h1>
        <p className="mt-1 text-sm text-slate-600">It may have been deleted.</p>
      </div>
    </div>
  );

  return (
    <AccountPage
      back={{href: LIST_HREF, label: "All zones"}}
      one="zone"
      header={zone && {
        picture: <span aria-hidden="true" className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${zone.isActive ? "bg-orange-600 text-white" : "bg-slate-200 text-slate-600"}`}><MapPin className="h-6 w-6" /></span>,
        name: zone.name,
        pill: <ZoneStatusBadge active={zone.isActive} />,
        line: zoneSummary(zone),
      }}
      failed={failed}
      onRetry={() => void reload()}
      error={error}
      notice={zone && !zoneHasArea(zone) && (
        <p className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-amber-700" /> Add a city or ZIP code so addresses can match this zone.
        </p>
      )}
      side={zone && (
        <>
          <h2 id="side-heading" className="text-lg font-semibold text-slate-900">{zone.isActive ? "This zone is on" : "This zone is off"}</h2>
          <p className="mt-1 text-sm text-slate-600">{zone.isActive ? "Its own distance and prices apply." : "The standard distance and prices apply."}</p>
          <p className="mt-4 rounded-2xl bg-orange-50 px-4 py-3">
            <span className="block text-sm text-orange-900">Longest delivery</span>
            <span className="block text-2xl font-bold tabular-nums text-orange-700">{zone.maximumRouteMiles} {zone.maximumRouteMiles === 1 ? "mile" : "miles"}</span>
          </p>
          <div className="mt-5 space-y-3">
            <Link href={`${LIST_HREF}/${zone.id}/pricing`} className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 ${focusRing}`}>
              <CircleDollarSign aria-hidden="true" className="h-4 w-4 text-orange-600" /> Prices in this zone
            </Link>
            {writable && (zone.isActive
              ? <ActionButton label="Turn off zone" tone="plain" busy={busy === "status"} disabled={busy !== "" || deleting} onClick={() => void setActive(false)} />
              : <ActionButton label="Turn on zone" tone="primary" busy={busy === "status"} disabled={busy !== "" || deleting} onClick={() => void setActive(true)} />)}
          </div>
          {writable && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <ActionButton label="Delete zone" tone="danger" busy={deleting} disabled={busy !== ""} onClick={() => void remove()} />
              <p className="mt-2 text-sm text-slate-600">Move its customers, stores and drivers to another zone first.</p>
            </div>
          )}
        </>
      )}
      parts={zone ? [
        {id: "cities", label: "Cities", content: <ZoneCitiesCard zone={zone} writable={writable} onSaved={reload} />},
        {id: "details", label: "Distance and ZIP codes", content: (
          /* A new key after saving shows the saved values. Turning the zone on or off keeps unsaved typing. */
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
        )},
      ] : NO_PARTS}
    />
  );
}
