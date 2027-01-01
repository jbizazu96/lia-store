"use client";

import Link from "next/link";
import {ChevronRight} from "lucide-react";
import {SETTINGS_HREF} from "@/components/admin/settings/SettingsParts";
import {ADMIN_SETTINGS_PAGES} from "@/config/adminSettingsPages";
import {useAdminAccess} from "@/context/AdminAccessContext";

export function AdminSettingsView() {
  const {isMaster} = useAdminAccess();
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Platform settings</h1>
        <p className="mt-1 text-sm text-slate-500">How LIA works for every store, driver and customer</p>
      </header>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        {ADMIN_SETTINGS_PAGES.map(({title, links}) => (
          <section key={title} aria-label={title} className="rounded-2xl border border-slate-200/80 bg-white p-2">
            <h2 className="px-3 pb-1 pt-3 text-base font-semibold text-slate-900">{title}</h2>
            <ul>
              {links.filter(({masterOnly}) => !masterOnly || isMaster).map(({name, note, path, icon: Icon}) => (
                <li key={path}>
                  <Link href={`${SETTINGS_HREF}/${path}`} className="group flex items-center gap-3 rounded-xl px-3 py-3 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-orange-500">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><Icon aria-hidden="true" className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-900">{name}</span>
                      <span className="mt-0.5 block text-sm text-slate-500">{note}</span>
                    </span>
                    <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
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
