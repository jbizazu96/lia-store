"use client";

import {useCallback, useRef, useState} from "react";
import Image from "next/image";
import Link from "next/link";
import {Menu, X} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import {useDismissOnOutsideInteraction} from "@/hooks/useDismissOnOutsideInteraction";
import {PublicSupportButton} from "./PublicSupportButton";

const LINKS = [
  {href: "#how-it-works", label: "Shopping"},
  {href: "#partners", label: "For stores"},
  {href: "#drivers", label: "For drivers"},
  {href: "#questions", label: "Questions"},
];

export function PublicHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useDismissOnOutsideInteraction(headerRef, menuOpen, closeMenu);

  return (
    <header ref={headerRef} className="sticky top-0 z-50 border-b border-slate-200/70 bg-white pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="LIA Marketplace home" className={`mr-auto flex h-14 w-14 items-center overflow-hidden rounded-lg lg:mr-10 ${focusRing}`}>
          <Image src="/brand/lia-logo-transparent-256.png" alt="" width={56} height={56} priority />
        </Link>

        <nav aria-label="Main" className="mr-auto hidden items-center gap-1 lg:flex">
          {LINKS.map(({href, label}) => <a key={href} href={href} className={`rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 ${focusRing}`}>{label}</a>)}
          <PublicSupportButton className={`rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 ${focusRing}`}>Help</PublicSupportButton>
        </nav>

        {/* The customer site, which Link can't open. */}
        <a href="/login" className={`inline-flex h-11 items-center rounded-xl px-3 text-sm font-semibold text-slate-800 hover:bg-slate-100 sm:px-4 ${focusRing}`}>Sign in</a>
        <a href="/home" className={`inline-flex h-11 items-center rounded-xl bg-orange-700 px-4 text-sm font-semibold text-white hover:bg-orange-800 ${focusRing}`}>Order now</a>
        <button type="button" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-controls="public-menu" aria-label={menuOpen ? "Close menu" : "Open menu"} className={`-mr-2 flex h-11 w-11 items-center justify-center rounded-xl text-slate-800 hover:bg-slate-100 lg:hidden ${focusRing}`}>
          {menuOpen ? <X aria-hidden="true" className="h-6 w-6" /> : <Menu aria-hidden="true" className="h-6 w-6" />}
        </button>
      </div>

      {/* Kept in the page while closed, so the Help popup survives the menu closing. */}
      <nav id="public-menu" aria-label="Menu" hidden={!menuOpen} className="absolute inset-x-0 top-full border-b border-slate-200 bg-white px-4 pb-4 pt-2 shadow-xl sm:px-6 lg:hidden">
        {LINKS.map(({href, label}) => <a key={href} href={href} onClick={closeMenu} className={`flex h-12 items-center rounded-lg px-2 font-medium text-slate-800 hover:bg-slate-50 ${focusRing}`}>{label}</a>)}
        <div onClick={closeMenu}>
          <PublicSupportButton className={`flex h-12 w-full items-center rounded-lg px-2 font-medium text-slate-800 hover:bg-slate-50 ${focusRing}`}>Help</PublicSupportButton>
        </div>
      </nav>
    </header>
  );
}
