import type {ReactNode} from "react";
import {Check, ChevronDown} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import type {JoinStep} from "@/utils/applications";

/** The steps to LIA, as stops on the road. The first one that isn't done is where it waits. */
function Steps({steps}: {steps: JoinStep[]}) {
  const current = steps.findIndex(({done}) => !done);
  return (
    <ol aria-label="Steps to join LIA" className="mt-5">
      {steps.map(({label, note, done}, index) => (
        <li key={label} aria-current={index === current ? "step" : undefined} className="relative flex gap-3 pb-4 last:pb-0">
          {index < steps.length - 1 && <span aria-hidden="true" className={`absolute bottom-0 left-[11px] top-6 w-0.5 ${done ? "bg-orange-500" : "bg-slate-200"}`} />}
          <span aria-hidden="true" className={`relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${done ? "bg-orange-600 text-white" : index === current ? "border-2 border-orange-600 bg-white" : "border-2 border-slate-200 bg-white"}`}>
            {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : index === current && <span className="h-2 w-2 rounded-full bg-orange-600" />}
          </span>
          <span className="min-w-0 pt-0.5 text-sm">
            <span className={`block font-semibold ${done || index === current ? "text-slate-900" : "text-slate-600"}`}>{label}<span className="sr-only">{done ? ", done" : ", not done"}</span></span>
            {note && <span className="block break-words text-slate-600">{note}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

interface JoinCardProps {
  title: string;
  text: string;
  steps: JoinStep[];
  /** The one thing to do now. */
  action?: ReactNode;
  /** What is rarely needed, or hard to undo. */
  more?: ReactNode;
}

/** Where a store or driver stands, and what LIA can do. */
export function JoinCard({title, text, steps, action, more}: JoinCardProps) {
  return (
    <>
      <h2 id="side-heading" className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 break-words text-sm text-slate-600">{text}</p>
      <Steps steps={steps} />
      {action && <div className="mt-5">{action}</div>}
      {more && (
        <details className="group mt-4 border-t border-slate-100 pt-3">
          <summary className={`flex min-h-10 cursor-pointer list-none items-center justify-between rounded-lg text-sm font-semibold text-slate-700 hover:text-slate-900 [&::-webkit-details-marker]:hidden ${focusRing}`}>
            More actions <ChevronDown aria-hidden="true" className="h-4 w-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-2 space-y-2.5">{more}</div>
        </details>
      )}
    </>
  );
}
