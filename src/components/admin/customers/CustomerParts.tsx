import Image from "next/image";
import {Ban, CheckCircle} from "lucide-react";

export const CUSTOMER_STATUS = {
  active: {label: "Active", color: "bg-green-100 text-green-800", icon: CheckCircle},
  suspended: {label: "Suspended", color: "bg-red-100 text-red-800", icon: Ban},
};

export function CustomerAvatar({name, imageUrl, large = false}: {name: string; imageUrl: string | null; large?: boolean}) {
  return (
    <span aria-hidden="true" className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-orange-50 font-semibold text-orange-700 ${large ? "h-14 w-14 text-xl" : "h-11 w-11 text-base"}`}>
      {imageUrl ? <Image src={imageUrl} alt="" fill sizes="56px" className="object-cover" /> : name.charAt(0).toUpperCase()}
    </span>
  );
}

export function CustomerStatusBadge({status}: {status: keyof typeof CUSTOMER_STATUS}) {
  const {label, color} = CUSTOMER_STATUS[status];
  return <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${color}`}>{label}</span>;
}
