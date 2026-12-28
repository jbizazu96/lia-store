import type {ReactNode} from "react";
import Link from "next/link";
import {ArrowLeft} from "lucide-react";
import {BrandBackdrop, LogoTile} from "@/components/auth/AuthPage";

export const backLinkClass = "-ml-1 inline-flex h-11 items-center gap-2 rounded-lg px-1 text-sm font-semibold text-white outline-none hover:underline focus-visible:ring-2 focus-visible:ring-white";

export function PublicBackLink({href, children}: {href: string; children: ReactNode}) {
  return <Link href={href} className={backLinkClass}><ArrowLeft aria-hidden="true" className="h-4 w-4" /> {children}</Link>;
}

interface PublicPageProps {
  title: string;
  subtitle?: string;
  back: ReactNode;
  children: ReactNode;
}

/**
 * The frame for public reading pages, such as taxes and legal documents. It
 * has no sign-up links, because the customer app opens these pages too.
 */
export function PublicPage({title, subtitle, back, children}: PublicPageProps) {
  return (
    <main className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="relative overflow-hidden bg-orange-700 pb-28 pt-[max(1rem,env(safe-area-inset-top))] text-white print:bg-white print:pb-6 print:text-slate-900">
        <BrandBackdrop className="print:hidden" />
        <div className="relative mx-auto max-w-3xl px-4 sm:px-6">
          <div className="flex items-center justify-between">
            {back}
            <Link href="/" aria-label="LIA Marketplace home" className="rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-orange-700"><LogoTile className="h-14 w-14 rounded-2xl" /></Link>
          </div>
          <h1 className="mt-6 text-balance text-3xl font-bold leading-tight tracking-tight sm:text-5xl">{title}</h1>
          {subtitle && <p className="mt-3 max-w-xl text-lg leading-7 text-orange-50">{subtitle}</p>}
        </div>
      </header>
      <div className="relative mx-auto -mt-16 max-w-3xl px-4 pb-[max(4rem,calc(env(safe-area-inset-bottom)+2rem))] sm:px-6 print:mt-0">{children}</div>
    </main>
  );
}

export function PublicCard({children}: {children: ReactNode}) {
  return <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70 sm:p-10">{children}</div>;
}
