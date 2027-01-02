import Image from "next/image";
import type {Store} from "@/types/store";

/** A store's logo in a circle, or its first letter. */
export function StoreLogo({store, className}: {store: Pick<Store, "name" | "logoUrl"> & Partial<Pick<Store, "logoImageVariants">>; className: string}) {
  const logo = store.logoImageVariants?.small || store.logoUrl;
  return (
    <span aria-hidden="true" className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-stone-100 font-bold text-slate-500 ${className}`}>
      {logo ? <Image src={logo} alt="" fill sizes="52px" className="object-cover" /> : store.name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
