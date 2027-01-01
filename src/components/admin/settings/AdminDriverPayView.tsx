"use client";

import Link from "next/link";
import {MeaningCard, MoneySplit, NumberSetting, SETTINGS_HREF, SettingsCard, SettingsFormBody, SettingsPage} from "@/components/admin/settings/SettingsParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useSettingsForm, type SettingsValues} from "@/hooks/useSettingsForm";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminCommissionSettings} from "@/types/adminWorkspace";
import {numberProblem, numberToText, textToNumber, type NumberRule} from "@/utils/settingsNumbers";

const RATE: NumberRule = {label: "LIA keeps", kind: "basisPoints", min: 0, max: 50};
const RULES = {rate: RATE};
const EXAMPLE_CENTS = 1_000;

const load = () => adminWorkspaceClientService.getCommissionSettings.fresh();
const toValues = (saved: AdminCommissionSettings): SettingsValues => ({rate: numberToText(saved.defaultDriverCommissionBasisPoints, RATE)});
const save = (values: SettingsValues) => adminWorkspaceClientService.saveDefaultDriverCommission(textToNumber(String(values.rate), RATE));

export function AdminDriverPayView() {
  const form = useSettingsForm({load, toValues, save, rules: RULES, writable: useAdminAccess().canWrite("settings")});
  const typed = String(form.values.rate ?? "");
  const kept = numberProblem(typed, RATE) ? null : Math.round(EXAMPLE_CENTS * textToNumber(typed, RATE) / 10_000);

  return (
    <SettingsPage
      title="Driver pay"
      note="What LIA keeps from each delivery fee. Payouts already made don’t change."
      aside={form.saved && (
        <MeaningCard title="A $10 delivery fee">
          <MoneySplit totalCents={EXAMPLE_CENTS} keptCents={kept} who="The driver" />
          <p className="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-700">Tips are on top, and the driver keeps all of them.</p>
        </MeaningCard>
      )}
    >
      <SettingsFormBody form={form}>
        <SettingsCard title="LIA’s share">
          <div className="sm:max-w-xs"><NumberSetting form={form} name="rate" /></div>
          <p className="text-sm text-slate-600">The lowest pay for a delivery, and what drivers earn on free deliveries, are in <Link href={`${SETTINGS_HREF}/customer-pricing`} className={`rounded font-semibold text-orange-700 underline-offset-2 hover:underline ${focusRing}`}>Customer prices</Link>.</p>
        </SettingsCard>
      </SettingsFormBody>
    </SettingsPage>
  );
}
