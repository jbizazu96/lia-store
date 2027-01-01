import Link from "next/link";
import {ArrowRight} from "lucide-react";
import {Road} from "@/components/auth/AuthPage";

/* Wide screens: the road keeps to the right of the words. */
const WIDE_ROAD = "M-20 268 C 360 292 560 268 700 180 S 900 -10 1080 -20";

interface OrangeTopProps {
  /** Small, above the title. */
  label: string;
  title: string;
  text: string;
  /** The first thing to do. */
  action?: {href: string; label: string; onClick?: () => void} | null;
}

/** The orange top with LIA's road, which says what waits and leads to the first of it. */
export function OrangeTop({label, title, text, action}: OrangeTopProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-orange-700 px-5 py-7 text-white sm:px-8 sm:py-9">
      {/* Phones and tablets: under the words, along the bottom. */}
      <svg viewBox="0 0 600 320" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full overflow-visible lg:hidden"><Road /></svg>
      <svg viewBox="0 0 1040 296" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"><Road path={WIDE_ROAD} /></svg>
      <div className={`relative flex flex-col items-start ${action ? "min-h-52 lg:min-h-44" : "min-h-36"}`}>
        <p className="text-sm font-medium text-orange-50">{label}</p>
        <h1 className="mt-1 max-w-xl text-balance lg:max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className={`mt-2 max-w-sm text-orange-50 ${action ? "mb-6" : ""}`}>{text}</p>
        {action && (
          <Link href={action.href} onClick={action.onClick} className="mt-auto inline-flex min-h-12 max-w-full items-center gap-2 rounded-full bg-white px-6 py-2.5 font-semibold text-orange-700 shadow-lg shadow-orange-950/20 outline-none transition-colors hover:bg-orange-50 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-orange-700">
            <span className="min-w-0 break-words">{action.label}</span> <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
          </Link>
        )}
      </div>
    </section>
  );
}
