import type {ReactNode} from "react";
import Image from "next/image";
import Link from "next/link";
import {DRIVE_LINK, OPEN_STORE_LINK} from "@/config/sites";
import {focusRing} from "@/components/store/StoreFormFields";
import {PublicSupportButton} from "./PublicSupportButton";

const linkClass = `inline-flex min-h-9 items-center rounded text-left text-slate-600 hover:text-orange-700 hover:underline ${focusRing}`;

const GROUPS = [
  {title: "Join LIA", otherSite: true, links: [
    {href: "/home", label: "Shop"},
    {href: OPEN_STORE_LINK, label: "Open a store"},
    {href: DRIVE_LINK, label: "Drive"},
    {href: "/login", label: "Sign in"},
  ]},
  {title: "Policies", otherSite: false, links: [
    {href: "/legal/customer-terms", label: "Customer terms"},
    {href: "/legal/privacy", label: "Privacy"},
    {href: "/legal/refund-policy", label: "Refunds and cancellations"},
    {href: "/taxes", label: "How taxes work"},
    {href: "/legal", label: "All legal documents"},
  ]},
];

function FooterGroup({title, children}: {title: string; children: ReactNode}) {
  return (
    <div>
      <h2 className="font-semibold text-slate-900">{title}</h2>
      <ul className="mt-2 text-sm">{children}</ul>
    </div>
  );
}

export function PublicFooter() {
  return (
    <footer className="bg-white">
      <div className="mx-auto max-w-7xl px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-[1.6fr_1fr_1.2fr_1.2fr]">
          <div className="col-span-2 lg:col-span-1">
            <Image src="/brand/lia-logo-transparent-256.png" alt="LIA Marketplace" width={80} height={80} className="-ml-1 -mt-4" />
            <p className="max-w-xs text-sm leading-6 text-slate-600">Groceries, meals and specialty products from independent stores, for pickup or delivery.</p>
          </div>
          {GROUPS.map(({title, otherSite, links}) => (
            <FooterGroup key={title} title={title}>
              {links.map(({href, label}) => (
                <li key={href}>
                  {otherSite /* Link can't open another site. */
                    ? <a href={href} className={linkClass}>{label}</a>
                    : <Link href={href} className={linkClass}>{label}</Link>}
                </li>
              ))}
            </FooterGroup>
          ))}
          <FooterGroup title="Get help">
            <li><PublicSupportButton className={linkClass}>Ask a question</PublicSupportButton></li>
            <li><a href="mailto:info@liamarketplace.com" className={linkClass}>info@liamarketplace.com</a></li>
            <li><a href="tel:+18336724143" className={linkClass}>(833) 672-4143</a></li>
          </FooterGroup>
        </div>
        <p className="mt-10 border-t border-slate-200 pt-6 text-sm text-slate-500">&copy; {new Date().getFullYear()} LIA Marketplace</p>
      </div>
    </footer>
  );
}
