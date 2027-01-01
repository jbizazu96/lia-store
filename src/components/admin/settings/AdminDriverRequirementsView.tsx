"use client";

import {MeaningCard, NeedList, NumberSetting, SettingsCard, SettingsFormBody, SettingsPage, SwitchSetting} from "@/components/admin/settings/SettingsParts";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useSettingsForm, type SettingsValues} from "@/hooks/useSettingsForm";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminDriverApplicationPolicy} from "@/types/adminWorkspace";
import {numberProblem, type NumberRule} from "@/utils/settingsNumbers";

type DriverDocument = keyof AdminDriverApplicationPolicy["requiredDocuments"];

const DOCUMENTS: {key: DriverDocument; label: string; note: string}[] = [
  {key: "driversLicenseFront", label: "Driver’s license, front", note: "Shows their name, photo and age."},
  {key: "driversLicenseBack", label: "Driver’s license, back", note: "The other side of the same license."},
  {key: "vehicleInsurance", label: "Car insurance", note: "Proof that it’s still valid."},
  {key: "vehicleRegistration", label: "Car registration", note: "Shows the car they’ll drive."},
];
const RULES: Record<string, NumberRule> = {
  age: {label: "Youngest age", kind: "years", min: 18, max: 100},
  radius: {label: "Longest distance they can ask for", kind: "miles", min: 1, max: 100},
};

const load = async () => (await adminWorkspaceClientService.getDriverApplicationPolicy.fresh()).policy;
const toValues = (policy: AdminDriverApplicationPolicy): SettingsValues => ({
  ...Object.fromEntries(DOCUMENTS.map(({key}) => [key, policy.requiredDocuments[key]])),
  age: String(policy.minimumAge),
  radius: String(policy.maximumPreferredRadiusMiles),
  stripe: policy.requireStripeAccount,
  approved: policy.requireApprovedDocumentsForApproval,
});
const save = (values: SettingsValues) => adminWorkspaceClientService.saveDriverApplicationPolicy({
  minimumAge: Number(values.age),
  maximumPreferredRadiusMiles: Number(values.radius),
  requiredDocuments: Object.fromEntries(DOCUMENTS.map(({key}) => [key, values[key] === true])) as AdminDriverApplicationPolicy["requiredDocuments"],
  requireStripeAccount: values.stripe === true,
  requireApprovedDocumentsForApproval: values.approved === true,
});

export function AdminDriverRequirementsView() {
  const form = useSettingsForm({load, toValues, save, rules: RULES, writable: useAdminAccess().canWrite("settings")});

  return (
    <SettingsPage
      title="Driver requirements"
      note="What a driver needs before they can deliver for LIA"
      aside={form.saved && (
        <MeaningCard title="A new driver needs">
          <NeedList needs={[
            ...(numberProblem(String(form.values.age), RULES.age) ? [] : [{label: `To be ${form.values.age} or older`, on: true}]),
            ...DOCUMENTS.map(({key, label}) => ({label, on: form.values[key] === true})),
            {label: "Stripe account for payouts", on: form.values.stripe === true},
          ]} />
        </MeaningCard>
      )}
    >
      <SettingsFormBody form={form}>
        <SettingsCard title="Who can apply" columns>
          <NumberSetting form={form} name="age" />
          <NumberSetting form={form} name="radius" hint="You still choose the final distance when you approve them." />
        </SettingsCard>
        <SettingsCard title="Documents" note="Drivers can skip anything you turn off.">
          {DOCUMENTS.map(({key, label, note}) => <SwitchSetting key={key} form={form} name={key} label={label} note={note} />)}
        </SettingsCard>
        <SettingsCard title="Joining">
          <SwitchSetting form={form} name="stripe" label="Stripe account first" note="They must set up payouts before they can send their application." />
          <SwitchSetting form={form} name="approved" label="Documents approved first" note="You can’t approve a driver until every required document is approved." />
        </SettingsCard>
      </SettingsFormBody>
    </SettingsPage>
  );
}
