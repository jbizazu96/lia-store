"use client";

import {MeaningCard, NumberSetting, SettingsCard, SettingsFormBody, SettingsPage, SwitchSetting} from "@/components/admin/settings/SettingsParts";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useSettingsForm, type SettingsValues} from "@/hooks/useSettingsForm";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminOrderDeliveryPolicy} from "@/types/adminWorkspace";
import {numberProblem, type NumberRule} from "@/utils/settingsNumbers";
import {MAXIMUM_ORDER_HOURS_MINUTES, formatStoreTime, orderSchedule, readOrderHours} from "@/services/store/storeSchedule";

const RULES: Record<string, NumberRule> = {
  minutesPerMile: {label: "Driving time for each mile", kind: "minutes", min: 1, max: 60},
  preparation: {label: "Time to prepare an order", kind: "minutes", min: 0, max: 180},
  startAfter: {label: "Start after the store opens", kind: "minutes", min: 0, max: MAXIMUM_ORDER_HOURS_MINUTES},
  endBefore: {label: "Stop before the store closes", kind: "minutes", min: 0, max: MAXIMUM_ORDER_HOURS_MINUTES},
  daysAhead: {label: "How far ahead", kind: "days", min: 1, max: 30},
  slot: {label: "Length of each time slot", kind: "minutes", min: 15, max: 120},
  perSlot: {label: "Orders in each slot", kind: "orders", min: 1, max: 100},
  pending: {label: "Not accepted yet", kind: "minutes", min: 5, max: 1440},
  accepted: {label: "Accepted, not started", kind: "minutes", min: 5, max: 1440},
  preparing: {label: "Being prepared", kind: "minutes", min: 5, max: 1440},
};

const load = async () => (await adminWorkspaceClientService.getOrderDeliveryPolicy.fresh()).policy;
const toValues = (policy: AdminOrderDeliveryPolicy): SettingsValues => ({
  minutesPerMile: String(policy.minutesPerMile),
  preparation: String(policy.defaultPreparationMinutes),
  startAfter: String(readOrderHours(policy.orderHours).startAfterMinutes),
  endBefore: String(readOrderHours(policy.orderHours).endBeforeMinutes),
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
  orderHours: {startAfterMinutes: Number(values.startAfter), endBeforeMinutes: Number(values.endBefore)},
  reminderIntervalsMinutes: {pending: Number(values.pending), accepted: Number(values.accepted), preparing: Number(values.preparing)},
});

const EXAMPLE_MILES = 5;
/* An ordinary day, to show what the minutes mean. */
const EXAMPLE_DAY = {day: "Monday", open: "09:00", close: "21:00", isClosed: false};
const REMINDERS = [{key: "pending", text: "to accept the order"}, {key: "accepted", text: "to start on it"}, {key: "preparing", text: "to finish it"}];

function TimesCard({values}: {values: SettingsValues}) {
  const fine = (key: string) => !numberProblem(String(values[key] ?? ""), RULES[key]);
  const minutes = (key: string) => Number(values[key]);
  const hoursReady = fine("startAfter") && fine("endBefore");
  const [liaDay] = orderSchedule([EXAMPLE_DAY], {startAfterMinutes: minutes("startAfter"), endBeforeMinutes: minutes("endBefore")});
  const ready = fine("preparation") && fine("minutesPerMile");
  return (
    <MeaningCard title={`An order ${EXAMPLE_MILES} miles away`}>
      {ready ? (
        <>
          <p className="text-3xl font-bold tracking-tight text-slate-900">{minutes("preparation") + EXAMPLE_MILES * minutes("minutesPerMile")} minutes</p>
          <p className="mt-1 text-sm text-slate-700">{minutes("preparation")} to prepare it, {EXAMPLE_MILES * minutes("minutesPerMile")} to drive.</p>
        </>
      ) : <p className="text-sm text-slate-700">Fill in both times to see the estimate.</p>}
      {hoursReady && (
        <>
          <h3 className="mt-6 border-t border-slate-100 pt-5 text-sm font-semibold text-slate-900">A store open from {formatStoreTime(EXAMPLE_DAY.open)} to {formatStoreTime(EXAMPLE_DAY.close)}</h3>
          <p className="mt-2 text-sm text-slate-700">Customers can order on LIA from <strong className="font-semibold text-slate-900">{formatStoreTime(liaDay.open)} to {formatStoreTime(liaDay.close)}</strong>.</p>
        </>
      )}
      <h3 className="mt-6 border-t border-slate-100 pt-5 text-sm font-semibold text-slate-900">LIA reminds the store</h3>
      <ol className="mt-3 space-y-2.5 text-sm text-slate-700">
        {REMINDERS.filter(({key}) => fine(key)).map(({key, text}) => <li key={key} className="flex gap-2.5"><span aria-hidden="true" className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-orange-600" /><span>{text}, after <strong className="font-semibold text-slate-900">{minutes(key)} minutes</strong></span></li>)}
      </ol>
    </MeaningCard>
  );
}

export function AdminOrderTimesView() {
  const form = useSettingsForm({load, toValues, save, rules: RULES, writable: useAdminAccess().canWrite("settings")});

  return (
    <SettingsPage title="Order times" note="Estimates customers see, LIA hours, scheduled orders, and reminders to stores" aside={form.saved && <TimesCard values={form.values} />}>
      <SettingsFormBody form={form}>
        <SettingsCard title="Delivery estimate" note="Preparation time, plus driving time for the distance" columns>
          <NumberSetting form={form} name="preparation" />
          <NumberSetting form={form} name="minutesPerMile" />
        </SettingsCard>
        <SettingsCard title="LIA hours" note="When customers can order, for delivery and pickup. They follow each store’s own opening hours." columns>
          <NumberSetting form={form} name="startAfter" />
          <NumberSetting form={form} name="endBefore" />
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
