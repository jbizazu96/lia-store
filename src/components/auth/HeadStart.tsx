"use client";

import {usePathname} from "next/navigation";
import {useEffect, useRef, type ReactNode} from "react";
import {useAuth} from "@/context/AuthContext";

interface HeadStartProps {
  /** Asks for the data of the page at this address. */
  start: (pathname: string) => void;
  children: ReactNode;
}

/** Around a page's RoleGuard: starts loading the page while the account is still being checked. */
export function HeadStart({start, children}: HeadStartProps) {
  const {user} = useAuth();
  const pathname = usePathname();
  const started = useRef("");

  useEffect(() => {
    if (!user || started.current === user.uid) return;
    /* Once per opening. After that, each page loads its own data. */
    started.current = user.uid;
    start(pathname);
  }, [pathname, start, user]);

  return children;
}
