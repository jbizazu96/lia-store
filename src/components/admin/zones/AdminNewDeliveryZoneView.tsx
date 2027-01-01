"use client";

import {useRouter} from "next/navigation";
import {BackLink} from "@/components/admin/BackLink";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {requestCardClass} from "@/components/admin/requests/RequestParts";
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

const STEPS = [
  {title: "Name and distance", text: "Fill in this form and save."},
  {title: "Cities", text: "Add each city on the next page."},
  {title: "Turn it on", text: "Check its prices first. Then its addresses start to match."},
];

export function AdminNewDeliveryZoneView() {
  const router = useRouter();
  const writable = useAdminAccess().canWrite("delivery_zones");
  const {showSuccess} = useSuccessToast();

  const create = async (draft: DeliveryZoneDraft) => {
    const {id} = await adminWorkspaceClientService.createDeliveryZone(draft);
    showSuccess("Zone added. Now add its cities.");
    router.replace(`/delivery-zones/${id}`);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <BackLink href="/delivery-zones" label="All zones" />
      <OrangeTop label="Delivery zones" title="Add a zone" text={writable ? "It stays off until you add its cities and turn it on." : "Your account can view zones but not add them."} />
      {writable && (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <ZoneForm initial={BLANK_ZONE} writable isNew onSave={create} />
          <aside className={`order-first p-5 sm:p-6 lg:order-last ${requestCardClass}`}>
            <h2 className="text-lg font-semibold text-slate-900">Three steps</h2>
            <ol className="mt-4 space-y-4">
              {STEPS.map(({title, text}, index) => (
                <li key={title} className="flex gap-3">
                  <span aria-hidden="true" className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${index === 0 ? "bg-orange-600 text-white" : "bg-slate-100 text-slate-700"}`}>{index + 1}</span>
                  <span className="min-w-0 text-sm"><span className="block font-semibold text-slate-900">{title}</span><span className="text-slate-600">{text}</span></span>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      )}
    </div>
  );
}
