"use client";

import {AlertTriangle} from "lucide-react";
import {MeaningCard, NumberSetting, SettingsCard, SettingsFormBody, SettingsPage, SwitchSetting} from "@/components/admin/settings/SettingsParts";
import {StateRow} from "@/components/admin/review/ReviewParts";
import {FormField, inputClass} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSettingsForm, type SettingsValues} from "@/hooks/useSettingsForm";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminOperationalControls} from "@/types/adminWorkspace";
import type {NumberRule} from "@/utils/settingsNumbers";

/* The server keeps the days inside these limits. */
const RULES: Record<string, NumberRule> = {
  readNotifications: {label: "Notifications they’ve read", kind: "days", min: 30, max: 365},
  allNotifications: {label: "All other notifications", kind: "days", min: 90, max: 730},
  emails: {label: "Record of sent emails", kind: "days", min: 30, max: 365},
  support: {label: "Finished support requests", kind: "days", min: 365, max: 2555},
};

/* Maintenance mode does the same as pausing checkout, so they are one switch here. */
const checkoutIsPaused = (controls: AdminOperationalControls) => controls.checkoutPaused || controls.maintenanceMode;

const load = async () => (await adminWorkspaceClientService.getOperationalControls.fresh()).controls;
const toValues = (controls: AdminOperationalControls): SettingsValues => ({
  checkout: checkoutIsPaused(controls),
  payouts: controls.transfersPaused,
  message: controls.checkoutMessage,
  readNotifications: String(controls.notificationReadRetentionDays),
  allNotifications: String(controls.notificationAbsoluteRetentionDays),
  emails: String(controls.emailJobRetentionDays),
  support: String(controls.resolvedSupportRetentionDays),
});
const check = (values: SettingsValues): Record<string, string> => Number(values.allNotifications) < Number(values.readNotifications) ? {allNotifications: "Use at least as many days as for read ones."} : {};

export function AdminEmergencyControlsView() {
  const {confirm} = useConfirmation();

  const save = async (values: SettingsValues, saved: AdminOperationalControls) => {
    const pausing = [
      values.checkout === true && !checkoutIsPaused(saved) && {title: "Pause checkout?", message: "No customer can place an order until you turn it back on."},
      values.payouts === true && !saved.transfersPaused && {title: "Pause payouts?", message: "Stores and drivers won’t be paid until you turn it back on. Nothing is lost: payouts wait and go out later."},
    ].filter((item) => item !== false);
    if (pausing.length > 0 && !await confirm({
      title: pausing.length === 2 ? "Pause checkout and payouts?" : pausing[0].title,
      message: pausing.map(({message}) => message).join(" "),
      confirmLabel: "Pause",
      cancelLabel: "Go back",
      destructive: true,
    })) return false;
    return adminWorkspaceClientService.saveOperationalControls({
      checkoutPaused: values.checkout === true,
      maintenanceMode: false,
      transfersPaused: values.payouts === true,
      checkoutMessage: String(values.message).trim(),
      notificationReadRetentionDays: Number(values.readNotifications),
      notificationAbsoluteRetentionDays: Number(values.allNotifications),
      emailJobRetentionDays: Number(values.emails),
      resolvedSupportRetentionDays: Number(values.support),
    });
  };
  const form = useSettingsForm({load, toValues, save, rules: RULES, check, writable: useAdminAccess().canWrite("settings")});
  const paused = form.saved ? [checkoutIsPaused(form.saved) && "Checkout is paused. Customers can’t order.", form.saved.transfersPaused && "Payouts are paused."].filter(Boolean) : [];

  return (
    <SettingsPage
      title="Emergency controls"
      note="Stop something quickly when there’s a problem"
      aside={form.saved && (
        <MeaningCard title="Right now">
          <ul className="space-y-4">
            <StateRow on={!checkoutIsPaused(form.saved)} label={checkoutIsPaused(form.saved) ? "Checkout is paused" : "Checkout is open"} note={checkoutIsPaused(form.saved) ? "Customers can’t order." : "Customers can order."} />
            <StateRow on={!form.saved.transfersPaused} label={form.saved.transfersPaused ? "Payouts are paused" : "Payouts are running"} note={form.saved.transfersPaused ? "The money waits and goes out later." : "Stores and drivers get their money."} />
          </ul>
        </MeaningCard>
      )}
    >
      {paused.length > 0 && (
        <p role="status" className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-900">
          <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-red-700" /> {paused.join(" ")}
        </p>
      )}
      <SettingsFormBody form={form}>
        <SettingsCard title="Pause">
          <SwitchSetting form={form} name="checkout" label="Pause checkout" note="Customers can still look around, but they can’t order." />
          {form.values.checkout === true && (
            <FormField id="setting-message" label="Message customers see" hint="Leave it empty for the usual message.">
              {(control) => <textarea {...control} rows={3} maxLength={240} value={String(form.values.message ?? "")} onChange={(event) => form.set("message", event.target.value)} className={`${inputClass} !h-auto py-3 leading-6`} />}
            </FormField>
          )}
          <SwitchSetting form={form} name="payouts" label="Pause payouts" note="Money for stores and drivers waits until you turn it back on." />
        </SettingsCard>
        <SettingsCard title="Automatic clean-up" note="How long LIA keeps old records. Orders, payments, refunds, contracts and the activity log are never removed." columns>
          <NumberSetting form={form} name="readNotifications" />
          <NumberSetting form={form} name="allNotifications" />
          <NumberSetting form={form} name="emails" />
          <NumberSetting form={form} name="support" />
        </SettingsCard>
      </SettingsFormBody>
    </SettingsPage>
  );
}
