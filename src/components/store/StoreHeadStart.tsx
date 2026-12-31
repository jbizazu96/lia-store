"use client";

import {usePathname} from "next/navigation";
import {useEffect, useRef, type ReactNode} from "react";
import {useAuth} from "@/context/AuthContext";
import {startStorePage} from "@/services/store/storeHeadStart";

/** Around a store page's RoleGuard: starts loading the page while the account is still being checked. */
export function StoreHeadStart({children}: {children: ReactNode}) {
  const {user} = useAuth();
  const pathname = usePathname();
  const started = useRef("");

  useEffect(() => {
    if (!user || started.current === user.uid) return;
    /* Once per opening. After that, each page loads its own data. */
    started.current = user.uid;
    startStorePage(pathname);
  }, [pathname, user]);

  return children;
}
