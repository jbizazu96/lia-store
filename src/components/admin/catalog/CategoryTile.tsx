import Image from "next/image";
import {ListTree} from "lucide-react";

/** A category as customers see it in the app: its picture with the name below. */
export function CategoryTile({name, image, local = false}: {name: string; image: string | undefined; /** A picture chosen here and not uploaded yet. */ local?: boolean}) {
  return (
    <span className="flex w-24 flex-col items-center gap-2 text-center">
      <span className="relative flex h-16 w-16 items-center justify-center text-slate-400">
        {image ? <Image src={image} alt="" fill sizes="64px" unoptimized={local} className="object-contain" /> : <span className="flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-orange-600"><ListTree aria-hidden="true" className="h-7 w-7" /></span>}
      </span>
      <span className="line-clamp-2 max-w-full break-words text-sm font-semibold leading-tight text-slate-900">{name || "Name"}</span>
    </span>
  );
}
