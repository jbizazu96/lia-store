import type {ReactNode} from "react";
import {requestCardClass} from "@/components/admin/requests/RequestParts";

/** A titled white card, for a part of a form or a setting. */
export function AdminFormCard({title, description, children}: {title: string; description?: string; children: ReactNode}) {
  return (
    <section className={`min-w-0 p-5 sm:p-6 ${requestCardClass}`}>
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-slate-600">{description}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}
