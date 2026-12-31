import Link from "next/link";
import {ChevronRight, Megaphone, Percent, Store} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";

/* In the order customers meet them on Home. */
const PARTS = [
  {href: "/promotions/top-card", icon: Store, title: "Stores on the top card", text: "Choose the stores, their dates and the speed of the big orange card"},
  {href: "/promotions/cards", icon: Megaphone, title: "Promotion cards", text: "Add and change the colorful cards below “Stores near you”"},
  {href: "/promotions/stores", icon: Percent, title: "Store sales", text: "See what stores put on sale, and turn one off"},
];

/** The parts of the app's Home page an administrator can change. */
export function AdminPromotionsView() {
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Home promotions</h1>
        <p className="mt-1 text-sm text-slate-500">What customers see on the app’s Home page</p>
      </header>

      {PARTS.map(({href, icon: Icon, title, text}) => (
        <Link key={href} href={href} className={`group flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 transition-colors hover:bg-slate-50 sm:gap-4 sm:p-5 ${focusRing}`}>
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><Icon className="h-5 w-5" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-slate-900">{title}</span>
            <span className="mt-0.5 block text-sm text-slate-600">{text}</span>
          </span>
          <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
        </Link>
      ))}
    </div>
  );
}
