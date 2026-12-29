"use client";

import {NumberSetting, SettingsCard, SettingsFormBody, SettingsPage, SwitchSetting} from "@/components/admin/settings/SettingsParts";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useSettingsForm, type SettingsValues} from "@/hooks/useSettingsForm";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminOrderDeliveryPolicy} from "@/types/adminWorkspace";
import type {NumberRule} from "@/utils/settingsNumbers";

const RULES: Record<string, NumberRule> = {
  minutesPerMile: {label: "Driving time for each mile", kind: "minutes", min: 1, max: 60},
  preparation: {label: "Time to prepare an order", kind: "minutes", min: 0, max: 180},
  daysAhead: {label: "How far ahead", kind: "days", min: 1, max: 30},
  slot: {label: "Length of each time slot", kind: "minutes", min: 15, max: 120},
  perSlot: {label: "Orders in each slot", kind: "orders", min: 1, max: 100},
  pending: {label: "Not accepted yet", kind: "minutes", min: 5, max: 1440},
  accepted: {label: "Accepted, not started", kind: "minutes", min: 5, max: 1440},
  preparing: {label: "Being prepared", kind: "minutes", min: 5, max: 1440},
};

const load = async () => (await adminWorkspaceClientService.getOrderDeliveryPolicy()).policy;
const toValues = (policy: AdminOrderDeliveryPolicy): SettingsValues => ({
  minutesPerMile: String(policy.minutesPerMile),
  preparation: String(policy.defaultPreparationMinutes),
  pickup: policy.scheduling.pickupEnabled,
  delivery: policy.scheduling.deliveryEnabled,
  daysAhead: String(policy.scheduling.maximumDaysAhead),
  slot: String(policy.scheduling.slotIntervalMinutes),
  perSlot: String(policy.scheduling.defaultOrdersPerSlot),
  pending: String(policy.reminderIntervalsMinutes.pending),
  accepted: String(policy.reminderIntervalsMinutes.accepted),
  preparing: String(policy.reminderIntervalsMinutes.preparing),
});
const save = (values: SettingsValues) => adminWorkspaceClientService.saveOrderDeliveryPolicy({
  minutesPerMile: Number(values.minutesPerMile),
  defaultPreparationMinutes: Number(values.preparation),
  scheduling: {pickupEnabled: values.pickup === true, deliveryEnabled: values.delivery === true, maximumDaysAhead: Number(values.daysAhead), slotIntervalMinutes: Number(values.slot), defaultOrdersPerSlot: Number(values.perSlot)},
  reminderIntervalsMinutes: {pending: Number(values.pending), accepted: Number(values.accepted), preparing: Number(values.preparing)},
});

export function AdminOrderTimesView() {
  const form = useSettingsForm({load, toValues, save, rules: RULES, writable: useAdminAccess().canWrite("settings")});

  return (
    <SettingsPage title="Order times" note="Estimates customers see, scheduled orders, and reminders to stores">
      <SettingsFormBody form={form}>
        <SettingsCard title="Delivery estimate" note="Preparation time, plus driving time for the distance" columns>
          <NumberSetting form={form} name="preparation" />
          <NumberSetting form={form} name="minutesPerMile" />
        </SettingsCard>
        <SettingsCard title="Scheduled orders" note="Each store also chooses if it takes them.">
          <SwitchSetting form={form} name="delivery" label="Scheduled delivery" note="Customers can pick a delivery time." />
          <SwitchSetting form={form} name="pickup" label="Scheduled pickup" note="Customers can pick a time to collect." />
          <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-2">
            <NumberSetting form={form} name="daysAhead" />
            <NumberSetting form={form} name="slot" />
            <NumberSetting form={form} name="perSlot" hint="For stores that haven’t set their own limit" />
          </div>
        </SettingsCard>
        <SettingsCard title="Reminders to stores" note="How long a paid order can wait before LIA reminds the store" columns>
          <NumberSetting form={form} name="pending" />
          <NumberSetting form={form} name="accepted" />
          <NumberSetting form={form} name="preparing" />
        </SettingsCard>
      </SettingsFormBody>
    </SettingsPage>
  );
}
