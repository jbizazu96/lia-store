import Link from "next/link";
import {ArrowLeft} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";

/** Back to the page this one belongs to. */
export function BackLink({href, label}: {href: string; label: string}) {
  return (
    <Link href={href} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-700 transition-colors hover:text-orange-700 ${focusRing}`}>
      <ArrowLeft aria-hidden="true" className="h-4 w-4" /> {label}
    </Link>
  );
}
