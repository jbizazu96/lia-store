"use client";

import {useRouter} from "next/navigation";
import {ZonesBackLink} from "@/components/admin/zones/AdminDeliveryZoneView";
import {ZoneForm} from "@/components/admin/zones/ZoneForm";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {DeliveryZoneDraft} from "@/types/deliveryZone";
import {MAX_ZONE_MILES} from "@/utils/deliveryZones";

const BLANK_ZONE: DeliveryZoneDraft = {
  name: "",
  description: "",
  primaryStateCode: "IA",
  timeZone: "America/Chicago",
  maximumRouteMiles: MAX_ZONE_MILES,
  isActive: false,
  postalCodes: [],
  placeIds: [],
};

export function AdminNewDeliveryZoneView() {
  const router = useRouter();
  const writable = useAdminAccess().canWrite("delivery_zones");
  const {showSuccess} = useSuccessToast();

  const create = async (draft: DeliveryZoneDraft) => {
    const {id} = await adminWorkspaceClientService.createDeliveryZone(draft);
    showSuccess("Zone added. Now add its cities.");
    router.replace(`/admin/delivery-zones/${id}`);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <ZonesBackLink />
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Add a zone</h1>
        <p className="mt-1 text-sm text-slate-500">{writable ? "It stays off until you add its cities and turn it on." : "Your account can view zones but not add them."}</p>
      </header>
      {writable && <ZoneForm initial={BLANK_ZONE} writable isNew onSave={create} />}
    </div>
  );
}
