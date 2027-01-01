"use client";

/*
 * Home: what waits for a decision first, then the orders under way and the last
 * days. It shows counts only; records open on their own protected pages.
 */

import {AdminHomeView} from "@/components/admin/AdminHomeView";
import {PageContentSkeleton} from "@/components/ui/PageContentSkeleton";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useAdminOverview} from "@/context/AdminOverviewContext";
import {useAdminHome} from "@/hooks/useAdminHome";

export default function AdminOverviewPage() {
  const {administrator, can} = useAdminAccess();
  const {overview, error, reload} = useAdminOverview();
  const home = useAdminHome(can("reports"));

  /* A failed refresh keeps the last counts instead of blanking the page. */
  if (overview) {
    return <AdminHomeView overview={overview} firstName={administrator.displayName.trim().split(/\s+/)[0]} can={can} {...home} />;
  }

  if (error) {
    return (
      <section className="mx-auto mt-10 max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 text-center sm:mt-16 sm:p-8">
        <h1 className="text-xl font-bold tracking-tight">Home didn’t load</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{error}</p>
        <button data-admin-read-action type="button" onClick={reload} className="mt-6 h-12 w-full rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white outline-none transition-colors hover:bg-orange-700 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2">Try again</button>
      </section>
    );
  }

  return <PageContentSkeleton />;
}
