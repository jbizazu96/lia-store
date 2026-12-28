"use client";

import {FormCard, FormField, SwitchField, inputClass} from "@/components/store/StoreFormFields";
import {useStoreWording} from "@/hooks/useStoreWording";
import type {EditableSectionProps} from "./settingsSectionProps";

const TIME_ZONES = [
  {value: "America/New_York", label: "Eastern"},
  {value: "America/Chicago", label: "Central"},
  {value: "America/Denver", label: "Mountain"},
  {value: "America/Phoenix", label: "Arizona"},
  {value: "America/Los_Angeles", label: "Pacific"},
  {value: "America/Anchorage", label: "Alaska"},
  {value: "Pacific/Honolulu", label: "Hawaii"},
];

export function FulfillmentSection({store, onChange, errors}: EditableSectionProps) {
  const wording = useStoreWording();

  return (
    <div className="space-y-5">
      <FormCard title="Customer pickup" description="LIA drivers handle delivery orders. Pickup orders go straight to the customer.">
        <SwitchField label="Offer pickup" description="Customers can collect their order themselves, when LIA has pickup turned on." checked={store.pickupEnabled} onChange={(pickupEnabled) => onChange({pickupEnabled})} />
        <FormField id="pickup-minutes" label="Usual preparation time, in minutes" error={errors.pickupPreparationMinutes}>
          {(control) => <input {...control} type="number" inputMode="numeric" min={5} max={240} step={5} value={store.pickupPreparationMinutes || ""} onChange={(event) => onChange({pickupPreparationMinutes: Number(event.target.value)})} className={`${inputClass} sm:max-w-40`} />}
        </FormField>
        <FormField id="pickup-instructions" label="Pickup instructions" optional hint={`${store.pickupInstructions.length} of 500 characters`}>
          {(control) => <textarea {...control} rows={3} maxLength={500} value={store.pickupInstructions} onChange={(event) => onChange({pickupInstructions: event.target.value})} placeholder="Example: Come to the service desk with your pickup code." className={`${inputClass} h-auto py-3 sm:h-auto`} />}
        </FormField>
      </FormCard>

      <FormCard title="Scheduled orders" description="Customers can choose a later time within your opening hours. LIA may pause this at times.">
        <SwitchField label="Scheduled pickup" description="Let customers pick a pickup time." checked={store.scheduledPickupEnabled} onChange={(scheduledPickupEnabled) => onChange({scheduledPickupEnabled})} />
        <SwitchField label="Scheduled delivery" description="Let customers pick a delivery time." checked={store.scheduledDeliveryEnabled} onChange={(scheduledDeliveryEnabled) => onChange({scheduledDeliveryEnabled})} />
        <div className="grid gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2">
          <FormField id="orders-per-slot" label="Orders per time slot" error={errors.scheduledOrdersPerSlot}>
            {(control) => <input {...control} type="number" inputMode="numeric" min={1} max={100} value={store.scheduledOrdersPerSlot || ""} onChange={(event) => onChange({scheduledOrdersPerSlot: Number(event.target.value)})} className={inputClass} />}
          </FormField>
          <FormField id="store-time-zone" label={`${wording.Business} time zone`}>
            {(control) => (
              <select {...control} value={store.fulfillmentTimezone} onChange={(event) => onChange({fulfillmentTimezone: event.target.value})} className={inputClass}>
                {TIME_ZONES.map((zone) => <option key={zone.value} value={zone.value}>{zone.label}</option>)}
              </select>
            )}
          </FormField>
        </div>
      </FormCard>
    </div>
  );
}
