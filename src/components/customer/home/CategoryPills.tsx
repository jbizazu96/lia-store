import Image from "next/image";
import Link from "next/link";
import {LayoutGrid} from "lucide-react";
import {Row} from "@/components/customer/ui/Row";

interface Pill {
  id: string;
  name: string;
  iconUrl: string;
  href: string;
}

const pill = (chosen: boolean) => `flex h-[52px] shrink-0 snap-start items-center gap-3 whitespace-nowrap rounded-full pr-6 text-[15px] font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-orange-600 ${chosen ? "bg-slate-900 text-white" : "bg-stone-100 text-slate-900 hover:bg-stone-200"}`;

/** What the stores sell, as small pills with the pictures chosen in the admin. "All" is always the first. */
export function CategoryPills({pills, chosen}: {pills: Pill[]; chosen: string | null}) {
  return (
    <Row label="Categories" fades className="gap-2.5">
      <Link href="/home" aria-current={chosen ? undefined : "true"} className={`${pill(!chosen)} pl-5`}><LayoutGrid className="h-5 w-5" aria-hidden="true" />All</Link>
      {pills.map(({id, name, iconUrl, href}) => (
        <Link key={id} href={href} aria-current={id === chosen ? "true" : undefined} className={`${pill(id === chosen)} ${iconUrl ? "pl-4" : "pl-6"}`}>
          {iconUrl && <Image src={iconUrl} alt="" width={32} height={32} className="h-8 w-8 shrink-0 object-contain" />}
          {name}
        </Link>
      ))}
    </Row>
  );
}
