"use client";

import {MeaningCard, NeedList, SettingsCard, SettingsFormBody, SettingsPage, SwitchSetting} from "@/components/admin/settings/SettingsParts";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useSettingsForm, type SettingsValues} from "@/hooks/useSettingsForm";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminStoreApplicationPolicy} from "@/types/adminWorkspace";

type StoreDocument = keyof AdminStoreApplicationPolicy["requiredDocuments"];

const DOCUMENTS: {key: StoreDocument; label: string; note: string}[] = [
  {key: "ownerPhotoId", label: "Owner’s photo ID", note: "Shows who owns the store."},
  {key: "logo", label: "Logo", note: "Customers see it next to the store’s name."},
  {key: "banner", label: "Banner", note: "The wide picture at the top of the store’s page."},
  {key: "storeFront", label: "Photo of the outside", note: "Shows that the location is real."},
  {key: "storeInside", label: "Photo of the inside", note: "Shows that the business is open."},
  {key: "foodPermit", label: "Food permit", note: "Only restaurants are asked for it."},
];

const load = async () => (await adminWorkspaceClientService.getStoreApplicationPolicy.fresh()).policy;
const toValues = (policy: AdminStoreApplicationPolicy): SettingsValues => ({
  ...Object.fromEntries(DOCUMENTS.map(({key}) => [key, policy.requiredDocuments[key] ?? true])),
  stripe: policy.requireStripeAccount,
  early: policy.allowWorkspaceApprovalBeforeDocumentReview,
  approved: policy.requireApprovedDocumentsForActivation,
});
const save = (values: SettingsValues) => adminWorkspaceClientService.saveStoreApplicationPolicy({
  requiredDocuments: Object.fromEntries(DOCUMENTS.map(({key}) => [key, values[key] === true])) as AdminStoreApplicationPolicy["requiredDocuments"],
  requireStripeAccount: values.stripe === true,
  allowWorkspaceApprovalBeforeDocumentReview: values.early === true,
  requireApprovedDocumentsForActivation: values.approved === true,
});

export function AdminStoreRequirementsView() {
  const form = useSettingsForm({load, toValues, save, writable: useAdminAccess().canWrite("settings")});

  return (
    <SettingsPage
      title="Store requirements"
      note="What a store needs before it can join LIA"
      aside={form.saved && (
        <MeaningCard title="A new store needs">
          <NeedList needs={[...DOCUMENTS.map(({key, label}) => ({label, on: form.values[key] === true})), {label: "Stripe account for payouts", on: form.values.stripe === true}]} />
        </MeaningCard>
      )}
    >
      <SettingsFormBody form={form}>
        <SettingsCard title="Photos and documents" note="Stores can skip anything you turn off.">
          {DOCUMENTS.map(({key, label, note}) => <SwitchSetting key={key} form={form} name={key} label={label} note={note} />)}
        </SettingsCard>
        <SettingsCard title="Joining">
          <SwitchSetting form={form} name="stripe" label="Stripe account first" note="They must set up payouts before they can send their application." />
          <SwitchSetting form={form} name="early" label="Let them start before documents are checked" note="You can approve them early so they can add products. Customers won’t see the store yet." />
          <SwitchSetting form={form} name="approved" label="Documents approved before opening" note="Customers can’t see the store until you approve every required document." />
        </SettingsCard>
      </SettingsFormBody>
    </SettingsPage>
  );
}
