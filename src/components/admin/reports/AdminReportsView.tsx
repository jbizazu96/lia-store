"use client";

import {useState} from "react";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {RecountCard} from "@/components/admin/reports/RecountCard";
import {ReportContent} from "@/components/admin/reports/ReportContent";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {REPORT_PERIODS} from "@/utils/platformReports";

const FIRST_PERIOD = 30;

export function AdminReportsView() {
  const router = useRouter();
  const pathname = usePathname();
  const requested = Number(useSearchParams().get("days"));
  const days = REPORT_PERIODS.find((period) => period === requested) ?? FIRST_PERIOD;
  const writable = useAdminAccess().canWrite("reports");
  const [version, setVersion] = useState(0);

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Reports</h1>
          <p className="mt-1 text-sm text-slate-500">Orders, sales and new customers across LIA</p>
        </div>
        <FilterTabs
          label="Choose the days"
          tabs={REPORT_PERIODS.map((period) => ({value: String(period), label: `${period} days`}))}
          value={String(days)}
          onChange={(value) => router.replace(Number(value) === FIRST_PERIOD ? pathname : `${pathname}?days=${value}`, {scroll: false})}
        />
      </header>
      <ReportContent key={`${days}:${version}`} days={days} />
      {writable && <RecountCard onDone={() => setVersion((current) => current + 1)} />}
    </div>
  );
}
