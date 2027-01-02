import Image from "next/image";
import {DRIVE_LINK, OPEN_STORE_LINK} from "@/config/sites";

const GROUPS = [
  {title: "Shop", links: [
    {href: "/home", label: "All stores"},
    {href: "/orders", label: "Your orders"},
    {href: "/help?from=customer", label: "Get help"},
  ]},
  {title: "Work with LIA", links: [
    {href: OPEN_STORE_LINK, label: "Open a store"},
    {href: DRIVE_LINK, label: "Drive"},
  ]},
  {title: "Good to know", links: [
    {href: "/legal/refund-policy", label: "Refunds and cancellations"},
    {href: "/taxes", label: "How taxes work"},
    {href: "/legal/customer-terms", label: "Customer terms"},
    {href: "/legal/privacy", label: "Privacy"},
  ]},
];

export function CustomerFooter() {
  return (
    <footer className="mt-16 border-t border-slate-200/70 px-4 pb-32 pt-10 md:px-8 md:pb-10">
      <div className="mx-auto grid max-w-[1320px] grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
        <div className="col-span-2 lg:col-span-1">
          <Image src="/brand/lia-logo-transparent-256.png" alt="LIA" width={64} height={64} className="-ml-1 -mt-3" />
          <p className="max-w-xs text-sm leading-6 text-slate-600">Groceries, meals and specialty products from independent stores, for pickup or delivery.</p>
        </div>
        {GROUPS.map(({title, links}) => (
          <div key={title}>
            <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
            <ul className="mt-2 text-sm">
              {/* <a>, because some of them open another site. */}
              {links.map(({href, label}) => <li key={href}><a href={href} className="inline-flex min-h-9 items-center text-slate-600 hover:text-slate-900 hover:underline">{label}</a></li>)}
            </ul>
          </div>
        ))}
      </div>
      <p className="mx-auto mt-8 max-w-[1320px] text-sm text-slate-500">&copy; {new Date().getFullYear()} LIA Marketplace</p>
    </footer>
  );
}
