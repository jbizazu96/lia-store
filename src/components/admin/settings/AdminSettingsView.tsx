"use client";

import {useEffect, useState} from "react";
import Link from "next/link";
import {ChevronRight} from "lucide-react";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {requestCardClass} from "@/components/admin/requests/RequestParts";
import {SETTINGS_HREF} from "@/components/admin/settings/SettingsParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {ADMIN_SETTINGS_PAGES, type AdminSettingsPage} from "@/config/adminSettingsPages";
import {useAdminAccess} from "@/context/AdminAccessContext";
import type {AdminRead} from "@/services/admin/adminRead";
import {adminWorkspaceClientService as workspace} from "@/services/admin/adminWorkspaceClientService";
import type {AdminOperationalControls} from "@/types/adminWorkspace";
import {settingsNow, type SavedSettings, type SettingNow} from "@/utils/settingsSummary";

type Now = SavedSettings & {controls?: AdminOperationalControls};

function setting<T>(read: Pick<AdminRead<[], T>, "last"> & (() => Promise<T>), pick: (answer: T) => Now) {
  return {
    last: () => { const answer = read.last(); return answer && pick(answer); },
    load: async () => pick(await read()),
  };
}

/* Each one by itself, so one that fails doesn't hide the others. */
const SETTINGS = [
  setting(workspace.getOperationalControls, ({controls}) => ({controls})),
  setting(workspace.getMarketplacePricingPolicy, ({policy}) => ({prices: policy})),
  setting(workspace.getCommissionSettings, (commission) => ({commission})),
  setting(workspace.getOrderDeliveryPolicy, ({policy}) => ({times: policy})),
  setting(workspace.getStoreApplicationPolicy, ({policy}) => ({stores: policy})),
  setting(workspace.getDriverApplicationPolicy, ({policy}) => ({drivers: policy})),
];

function useSettingsNow(): Now {
  const [now, setNow] = useState<Now>({});
  useEffect(() => {
    let open = true;
    const add = (part: Now) => { if (open) setNow((current) => ({...current, ...part})); };
    queueMicrotask(() => SETTINGS.forEach(({last, load}) => {
      add(last() ?? {});
      load().then(add).catch((error: unknown) => console.error("A setting didn’t load:", error));
    }));
    return () => { open = false; };
  }, []);
  return now;
}

function topText(controls: AdminOperationalControls | undefined): {title: string; text: string} {
  if (!controls) return {title: "Platform settings", text: "How LIA works for every store, driver and customer"};
  const checkout = controls.checkoutPaused || controls.maintenanceMode;
  if (checkout && controls.transfersPaused) return {title: "Checkout and payouts are paused", text: "Customers can’t order, and nobody is paid until you turn them on."};
  if (checkout) return {title: "Checkout is paused", text: "Customers can’t order until you turn it on."};
  if (controls.transfersPaused) return {title: "Payouts are paused", text: "Stores and drivers are paid once you turn them on."};
  return {title: "LIA is open", text: "Customers can order, and stores and drivers are paid."};
}

function MoneyCard({page, now}: {page: AdminSettingsPage; now: SettingNow | undefined}) {
  const Icon = page.icon;
  return (
    <Link href={`${SETTINGS_HREF}/${page.path}`} className={`group flex h-full flex-col p-5 transition-colors hover:border-orange-300 sm:p-6 ${requestCardClass} ${focusRing}`}>
      <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
        <Icon aria-hidden="true" className="h-5 w-5 text-orange-600" /> {page.name}
        <ChevronRight aria-hidden="true" className="ml-auto h-4 w-4 text-slate-400 group-hover:text-orange-700" />
      </span>
      {now?.value && <span className="mt-4 block text-3xl font-bold tracking-tight text-slate-900">{now.value}</span>}
      <span className={`block text-sm text-slate-600 ${now?.value ? "mt-0.5" : "mt-4"}`}>{now?.text ?? page.note}</span>
    </Link>
  );
}

export function AdminSettingsView() {
  const {isMaster} = useAdminAccess();
  const saved = useSettingsNow();
  const now = settingsNow(saved);
  const [money, ...others] = ADMIN_SETTINGS_PAGES;
  /* An odd one out takes the whole row. */
  const isLast = (index: number) => others.length % 2 === 1 && index === others.length - 1;
  const {title, text} = topText(saved.controls);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <OrangeTop label="Platform settings" title={title} text={text} action={{href: `${SETTINGS_HREF}/operations`, label: "Emergency controls"}} />
      <section aria-labelledby="money-settings" className="space-y-3 pt-1">
        <h2 id="money-settings" className="text-lg font-semibold text-slate-900">{money.title}</h2>
        <ul className="grid gap-4 md:grid-cols-3">{money.links.map((page) => <li key={page.path}><MoneyCard page={page} now={now[page.path]} /></li>)}</ul>
      </section>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        {others.map(({title: group, links}, index) => (
          <section key={group} aria-label={group} className={`p-2.5 ${requestCardClass} ${isLast(index) ? "lg:col-span-2" : ""}`}>
            <h2 className="px-3 pb-1 pt-3 text-lg font-semibold text-slate-900">{group}</h2>
            <ul className={isLast(index) ? "lg:grid lg:grid-cols-3" : ""}>
              {links.filter(({masterOnly}) => !masterOnly || isMaster).map(({name, note, path, icon: Icon}) => (
                <li key={path}>
                  <Link href={`${SETTINGS_HREF}/${path}`} className="group flex items-center gap-3.5 rounded-2xl px-3 py-3.5 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-orange-500">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-600"><Icon aria-hidden="true" className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-slate-900">{name}</span>
                      <span className="mt-0.5 block text-sm text-slate-600">{now[path]?.text ?? note}</span>
                    </span>
                    <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400 group-hover:text-orange-700" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
