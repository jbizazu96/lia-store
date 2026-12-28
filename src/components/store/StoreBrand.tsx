import Image from "next/image";
import {Store} from "lucide-react";

/** The curve under the LIA logo, as used on the sign-in page. Sits behind the store's name. */
export function StoreBrandCurve() {
  return (
    <svg viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
      <path d="M-900 190 C -550 190, -190 225, -20 250 C 150 275, 330 215, 420 140 C 480 90, 540 62, 640 50 C 740 38, 900 40, 1500 40" fill="none" strokeWidth="80" className="stroke-orange-600/60" />
    </svg>
  );
}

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
