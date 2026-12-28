import Link from "next/link";
import {ChevronRight, FileText, RotateCcw, ShieldCheck, Trash2} from "lucide-react";
import {LegalHubBackLink} from "@/components/legal/LegalHubBackLink";
import {PublicPage} from "@/components/public/PublicPage";
import {textLink} from "@/components/public/publicStyles";
import {legalDocumentHref, legalReturnPath} from "@/services/navigation/legalReturnPath";

const documents = [
  {title: "Customer Terms of Service", description: "The agreement governing customer accounts, orders, payments, delivery, refunds, and use of LIA.", href: "/legal/customer-terms", icon: FileText},
  {title: "Privacy Policy", description: "How LIA collects, uses, shares, protects, retains, and deletes personal information.", href: "/legal/privacy", icon: ShieldCheck},
  {title: "Refund and Cancellation Policy", description: "How store cancellations, customer claims, evidence, and payment refunds are handled.", href: "/legal/refund-policy", icon: RotateCcw},
  {title: "Account deletion", description: "How customer deletion requests, review, retention, and permanent removal are handled.", href: "/legal/account-deletion", icon: Trash2},
] as const;

export const metadata = {
  title: "Legal Documents",
  alternates: {canonical: "/legal"},
};

export default async function LegalPage({searchParams}: {searchParams: Promise<{returnTo?: string}>}) {
  const returnTo = legalReturnPath((await searchParams).returnTo);
  return (
    <PublicPage title="Legal documents" subtitle="Anyone can read these, with or without a LIA account." back={<LegalHubBackLink returnTo={returnTo} />}>
      <ul className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200/70">
        {documents.map(({title, description, href, icon: Icon}) => (
          <li key={title} className="border-b border-slate-100 last:border-0">
            <Link href={legalDocumentHref(href, returnTo)} className="flex items-center gap-4 p-5 outline-none transition-colors hover:bg-orange-50/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:p-6">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-orange-700"><Icon aria-hidden="true" className="h-6 w-6" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold">{title}</span>
                <span className="mt-0.5 block text-sm leading-6 text-slate-600">{description}</span>
              </span>
              <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-slate-400" />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-center text-sm text-slate-600">Questions? <a href="mailto:info@liamarketplace.com" className={textLink}>info@liamarketplace.com</a></p>
    </PublicPage>
  );
}
