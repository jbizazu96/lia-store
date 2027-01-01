import {CheckCircle, ChevronDown, Globe, Smartphone} from "lucide-react";
import type {AppProblem} from "@/utils/systemProblems";
import {formatOrderDate} from "@/utils/orderDisplay";

const seen = (createdAt: string | null) => createdAt ? formatOrderDate(new Date(createdAt)) : "Unknown time";

/** Serious problems reported by people's phones and browsers. */
export function AppProblems({problems}: {problems: AppProblem[]}) {
  return (
    <section aria-labelledby="problems-heading" className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <h2 id="problems-heading" className="scroll-mt-24 text-lg font-semibold text-slate-900">App problems</h2>
      <p className="mt-0.5 text-sm text-slate-600">Reported by phones and browsers. Each report is deleted after 30 days.</p>
      {problems.length === 0 ? (
        <p className="mt-4 flex items-center gap-2 text-sm font-medium text-green-700"><CheckCircle aria-hidden="true" className="h-5 w-5" /> No problems reported</p>
      ) : (
        <ul className="mt-2 divide-y divide-slate-100">
          {problems.map(({key, title, place, reports}) => {
            const Icon = place === "Website" ? Globe : Smartphone;
            return (
              <li key={key}>
                <details className="group">
                  <summary className="-mx-2 flex cursor-pointer list-none items-center gap-3 rounded-xl px-2 py-3.5 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-orange-500 [&::-webkit-details-marker]:hidden">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700"><Icon aria-hidden="true" className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-900">{title}</span>
                      <span className="block text-xs text-slate-500">{place} · Last seen {seen(reports[0].createdAt)}</span>
                    </span>
                    <span className="shrink-0 whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900">{reports.length === 1 ? "Once" : `${reports.length} times`}</span>
                    <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                  </summary>
                  <ul tabIndex={0} aria-label="Reports" className="mb-4 max-h-80 space-y-3 overflow-y-auto rounded-xl bg-slate-50 p-4 outline-none focus-visible:ring-2 focus-visible:ring-orange-500">
                    {reports.map((report) => (
                      <li key={report.id} className="text-xs text-slate-600">
                        <p className="break-words"><span className="font-semibold text-slate-900">{seen(report.createdAt)}</span>{report.path && ` · on ${report.path}`}</p>
                        <p className="mt-1 whitespace-pre-wrap break-words font-mono leading-5">{[report.message, report.stack].filter(Boolean).join("\n")}</p>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
