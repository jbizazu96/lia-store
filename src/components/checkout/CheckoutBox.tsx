import type {ReactNode} from "react";

export const linkButton = "shrink-0 rounded font-semibold text-slate-900 underline decoration-slate-300 underline-offset-4 outline-none hover:decoration-slate-900 focus-visible:ring-2 focus-visible:ring-orange-600";
export const textField = "w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-orange-600 focus:ring-2 focus:ring-orange-600/25";

interface CheckoutBoxProps {
  number: number;
  title: string;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** One numbered step of checkout. */
export function CheckoutBox({number, title, action, children, className = ""}: CheckoutBoxProps) {
  return (
    <section aria-label={title} className={`rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 ${className}`}>
      <div className="flex min-h-9 items-center justify-between gap-4">
        <h2 className="text-lg font-bold tracking-tight sm:text-xl">{number}. {title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
