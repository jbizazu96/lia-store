"use client";

import {useEffect} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {ArrowLeft} from "lucide-react";
import {backLinkClass} from "@/components/public/PublicPage";

const storageKey = "lia.legal.returnTo";

export function LegalHubBackLink({returnTo}: {returnTo: string}) {
  const router = useRouter();
  useEffect(() => {
    if (returnTo !== "/") {
      window.sessionStorage.setItem(storageKey, returnTo);
      return;
    }
  }, [returnTo]);
  return <Link href={returnTo} onClick={(event) => {
    if (returnTo !== "/") return;
    const remembered = window.sessionStorage.getItem(storageKey);
    if (!remembered?.startsWith("/") || remembered.startsWith("//")) return;
    event.preventDefault();
    router.push(remembered);
  }} className={backLinkClass}><ArrowLeft aria-hidden="true" className="h-4 w-4" /> Back</Link>;
}
