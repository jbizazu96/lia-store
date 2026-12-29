"use client";

import Link from "next/link";
import {NumberSetting, SETTINGS_HREF, SettingsCard, SettingsFormBody, SettingsPage} from "@/components/admin/settings/SettingsParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useSettingsForm, type SettingsValues} from "@/hooks/useSettingsForm";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminCommissionSettings} from "@/types/adminWorkspace";
import {formatCents} from "@/utils/adminPrices";
import {numberProblem, numberToText, textToNumber, type NumberRule} from "@/utils/settingsNumbers";

const RATE: NumberRule = {label: "LIA keeps", kind: "basisPoints", min: 0, max: 50};
const RULES = {rate: RATE};
const EXAMPLE_CENTS = 1_000;

const load = () => adminWorkspaceClientService.getCommissionSettings();
const toValues = (saved: AdminCommissionSettings): SettingsValues => ({rate: numberToText(saved.defaultDriverCommissionBasisPoints, RATE)});
const save = (values: SettingsValues) => adminWorkspaceClientService.saveDefaultDriverCommission(textToNumber(String(values.rate), RATE));

export function AdminDriverPayView() {
  const form = useSettingsForm({load, toValues, save, rules: RULES, writable: useAdminAccess().canWrite("settings")});
  const typed = String(form.values.rate ?? "");
  const kept = numberProblem(typed, RATE) ? null : Math.round(EXAMPLE_CENTS * textToNumber(typed, RATE) / 10_000);

  return (
    <SettingsPage title="Driver pay" note="What LIA keeps from each delivery fee. Payouts already made don’t change.">
      <SettingsFormBody form={form}>
        <SettingsCard title="LIA’s share">
          <div className="sm:max-w-xs"><NumberSetting form={form} name="rate" /></div>
          {kept !== null && <p className="rounded-xl bg-orange-50 px-4 py-3 text-sm text-slate-800">On a $10 delivery fee, the driver gets <strong className="font-semibold">{formatCents(EXAMPLE_CENTS - kept)}</strong> and LIA keeps <strong className="font-semibold">{formatCents(kept)}</strong>.</p>}
          <p className="text-sm text-slate-600">Drivers always keep 100% of their tips. Their lowest pay, and what they earn on free deliveries, are in <Link href={`${SETTINGS_HREF}/customer-pricing`} className={`rounded font-semibold text-orange-700 underline-offset-2 hover:underline ${focusRing}`}>Customer prices</Link>.</p>
        </SettingsCard>
      </SettingsFormBody>
    </SettingsPage>
  );
}
