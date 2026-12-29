import Image from "next/image";
import {Store} from "lucide-react";

export function StoreLogo({logoUrl, className}: {logoUrl?: string; className: string}) {
  return (
    <span className={`relative block shrink-0 overflow-hidden bg-white ${className}`}>
      {logoUrl ? (
        <Image src={logoUrl} alt="" fill sizes="48px" className="object-cover" />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-orange-700">
          <Store aria-hidden="true" className="h-1/2 w-1/2" />
        </span>
      )}
    </span>
  );
}
