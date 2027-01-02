import {Check, X} from "lucide-react";
import type {Step} from "../../../../shared/order/customerOrder";

/** Progress from top to bottom, for an order or a refund request. */
export function OrderSteps({steps}: {steps: Step[]}) {
  return (
    <ol>
      {steps.map(({title, detail, done, current, bad}, index) => (
        <li key={title} aria-current={current ? "step" : undefined} className="relative flex gap-3.5 pb-5 last:pb-0">
          {index < steps.length - 1 && <span aria-hidden="true" className={`absolute bottom-0 left-[11px] top-6 w-0.5 ${done ? "bg-orange-300" : "bg-stone-200"}`} />}
          <span aria-hidden="true" className={`relative mt-px flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${bad ? "bg-red-700 text-white" : done ? "bg-orange-700 text-white" : current ? "border-2 border-orange-700 bg-white" : "border-2 border-stone-300 bg-white"}`}>
            {bad ? <X className="h-3.5 w-3.5" strokeWidth={3} /> : done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : current && <span className="h-2 w-2 rounded-full bg-orange-700" />}
          </span>
          <div className="min-w-0 text-[15px] leading-6">
            <p className={done || current || bad ? "font-semibold" : "text-slate-600"}>{title}{done && <span className="sr-only">, done</span>}</p>
            {detail && <p className="text-sm leading-5 text-slate-600">{detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
