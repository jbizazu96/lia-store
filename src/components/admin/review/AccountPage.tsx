"use client";

import {useState, type ReactNode} from "react";
import Link from "next/link";
import {ArrowLeft, ArrowRight} from "lucide-react";
import {JumpButton, LoadFailed, requestCardClass} from "@/components/admin/requests/RequestParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {FilterTabs} from "@/components/workspace/FilterTabs";

const navClass = `inline-flex min-h-9 min-w-0 items-center gap-1.5 rounded-lg text-sm font-semibold transition-colors ${focusRing}`;

/** The error sits at the top, but the button behind it may be far down the page. */
function bringIntoView(element: HTMLElement | null) {
  element?.scrollIntoView({block: "center"});
}

export interface AccountPart {
  id: string;
  label: string;
  /** How much there is to do in it. */
  count?: number;
  content: ReactNode;
}

/** One part at a time. An opened part stays, so nothing typed or uploading is lost. */
function Parts({label, parts}: {label: string; parts: AccountPart[]}) {
  const [shown, setShown] = useState(parts[0].id);
  const [opened, setOpened] = useState([parts[0].id]);
  const show = (id: string) => {
    setShown(id);
    setOpened((current) => current.includes(id) ? current : [...current, id]);
  };
  return (
    <div className="min-w-0 space-y-4">
      <FilterTabs label={label} tabs={parts.map((part) => ({value: part.id, label: part.label, count: part.count || undefined, color: "bg-orange-100 text-orange-800"}))} value={shown} onChange={show} />
      {parts.filter(({id}) => opened.includes(id)).map(({id, content}) => <div key={id} hidden={id !== shown} className="space-y-5">{content}</div>)}
    </div>
  );
}

interface AccountPageProps {
  back: {href: string; label: string};
  /** Whoever waits next. */
  next?: {href: string; name: string} | null;
  /** What this page is about, such as "store". */
  one: string;
  /** Null while it loads. */
  header: {picture: ReactNode; name: string; pill: ReactNode; line: ReactNode} | null;
  failed: boolean;
  onRetry: () => void;
  error: string;
  /** What to know before anything else. */
  notice?: ReactNode;
  side: ReactNode;
  /** On phones, a floating button leads down to the side card. */
  sideButton?: string | null;
  parts: AccountPart[];
}

/** One store, driver or customer: who it is, its parts, and a card beside them that stays in view. */
export function AccountPage({back, next, one, header, failed, onRetry, error, notice, side, sideButton, parts}: AccountPageProps) {
  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <nav aria-label={back.label} className="flex items-center justify-between gap-4">
        <Link href={back.href} className={`shrink-0 text-slate-700 hover:text-orange-700 ${navClass}`}><ArrowLeft aria-hidden="true" className="h-4 w-4 shrink-0" /> {back.label}</Link>
        {next && (
          <Link href={next.href} className={`text-orange-700 hover:text-orange-800 ${navClass}`}>
            <span className="truncate"><span className="sr-only sm:not-sr-only">Next waiting: </span>{next.name}</span> <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
          </Link>
        )}
      </nav>

      {header && (
        <header className="flex items-start gap-3 sm:gap-4">
          {header.picture}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h1 className="min-w-0 break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{header.name}</h1>
              {header.pill}
            </div>
            <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-600">{header.line}</p>
          </div>
        </header>
      )}

      {failed && <LoadFailed text={header ? "This page couldn’t refresh, so it may be out of date." : `This ${one} didn’t load. Check your connection and try again.`} onRetry={onRetry} />}
      {error && <p ref={bringIntoView} role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}
      {header && notice}

      {header ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <Parts label={`Parts of this ${one}`} parts={parts} />
          <section id="side-card" aria-labelledby="side-heading" className={`min-w-0 scroll-mt-20 p-5 sm:p-6 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6.5rem)] lg:overflow-y-auto ${requestCardClass}`}>{side}</section>
          {sideButton && <JumpButton to="side-card" label={sideButton} />}
        </div>
      ) : !failed && (
        <div role="status" aria-label={`Loading ${one}`} className="animate-pulse space-y-5 motion-reduce:animate-none">
          <div className="h-11 w-72 max-w-full rounded-xl bg-slate-200/70" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]"><div className="h-96 rounded-3xl bg-slate-200/50" /><div className="h-80 rounded-3xl bg-slate-200/50" /></div>
        </div>
      )}
    </div>
  );
}
