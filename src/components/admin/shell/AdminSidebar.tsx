"use client";

import {useEffect, useRef, useState, type FocusEvent, type MouseEvent} from "react";
import Image from "next/image";
import Link from "next/link";
import {ChevronDown, LogOut, X} from "lucide-react";
import {Road} from "@/components/auth/AuthPage";
import {BrandCurve} from "@/components/workspace/BrandCurve";
import {adminPlace, isAdminGroup, type AdminMenuEntry, type AdminMenuGroup, type AdminPage} from "@/config/adminNavigation";
import {useDismissOnOutsideInteraction} from "@/hooks/useDismissOnOutsideInteraction";
import type {AdminAccessProfile} from "@/types/adminAccess";

export interface AdminBadge {
  count: number;
  /** What it counts, for screen readers. */
  label: string;
}

interface AdminSidebarProps {
  id: string;
  menu: AdminMenuEntry[];
  /** By the page's address. */
  badges: Record<string, AdminBadge | undefined>;
  homeHref: string;
  pathname: string;
  administrator: AdminAccessProfile;
  /** Phone only: whether the slide-in menu is showing. */
  open: boolean;
  /** Tablet and desktop only: whether the menu is shrunk to icons. */
  collapsed: boolean;
  onClose: () => void;
  onLogout: () => void;
}

const whiteRing = "outline-none focus-visible:ring-2 focus-visible:ring-white";
const rowClass = `relative flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition-colors ${whiteRing}`;
const restClass = "text-orange-50 hover:bg-white/10 hover:text-white";
const activeClass = "bg-white font-semibold text-orange-700 shadow-lg shadow-orange-950/20";
/* Stable, so it runs only when the list opens. */
const takeKeyboard = (link: HTMLAnchorElement | null) => link?.focus({preventScroll: true});
const shortCount = (count: number) => count > 99 ? "99+" : String(count);

function Count({count, dark, className = ""}: {count: number; dark: boolean; className?: string}) {
  if (count === 0) return null;
  return <span className={`flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-bold tabular-nums ${dark ? "bg-orange-700 text-white" : "bg-white text-orange-700"} ${className}`}>{shortCount(count)}</span>;
}

const initials = (name: string) => name.trim().split(/[\s@.]+/).slice(0, 2).map((word) => word[0]?.toUpperCase() ?? "").join("");

/** The admin's menu: a floating orange panel, or a slide-in one on phones. */
export function AdminSidebar({id, menu, badges, homeHref, pathname, administrator, open, collapsed, onClose, onLogout}: AdminSidebarProps) {
  const asideRef = useRef<HTMLElement>(null);
  const flyoutButton = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const place = adminPlace(pathname);
  const [openGroup, setOpenGroup] = useState(place?.group ?? null);
  const [lastPath, setLastPath] = useState(pathname);
  const [tooltip, setTooltip] = useState<{label: string; top: number} | null>(null);
  /* A group's pages beside its icon, while the menu is shrunk. */
  const [flyout, setFlyout] = useState<{name: string; top: number} | null>(null);

  /* The group of the page someone goes to opens by itself. */
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpenGroup(place?.group ?? null);
    setFlyout(null);
  }
  if (!collapsed && flyout) setFlyout(null);

  useDismissOnOutsideInteraction(asideRef, open, onClose);

  useEffect(() => {
    if (open) closeRef.current?.focus({preventScroll: true});
  }, [open]);

  const hidden = collapsed ? "md:hidden" : "";
  const centered = collapsed ? "md:justify-center md:px-0" : "";
  const isCurrent = (page: AdminPage) => place?.page.href === page.href;
  const countOf = (page: AdminPage) => badges[page.href]?.count ?? 0;
  const spoken = (page: AdminPage) => countOf(page) > 0 ? `${page.name}, ${countOf(page)} ${badges[page.href]?.label}` : page.name;
  const tip = (label: string) => {
    const show = (event: MouseEvent<HTMLElement> | FocusEvent<HTMLElement>) => {
      const row = event.currentTarget.getBoundingClientRect();
      setTooltip({label, top: row.top + row.height / 2});
    };
    const hide = () => setTooltip(null);
    return {onMouseEnter: show, onFocus: show, onMouseLeave: hide, onBlur: hide};
  };

  const toggleGroup = (group: AdminMenuGroup, row: HTMLElement) => {
    setTooltip(null);
    if (collapsed && window.matchMedia("(min-width: 768px)").matches) {
      flyoutButton.current = row;
      /* Keep the whole panel on the screen. */
      const top = Math.min(row.getBoundingClientRect().top, window.innerHeight - 72 - group.pages.length * 44);
      setFlyout((current) => current?.name === group.name ? null : {name: group.name, top});
    } else setOpenGroup((current) => current === group.name ? null : group.name);
  };
  const flyoutGroup = menu.find((entry): entry is AdminMenuGroup => isAdminGroup(entry) && entry.name === flyout?.name);

  return (
    <>
      <div aria-hidden="true" className={`fixed inset-0 z-[45] bg-slate-900/40 backdrop-blur-[2px] transition-[opacity,visibility] duration-200 md:hidden ${open ? "visible opacity-100" : "invisible opacity-0"}`} />

      <aside
        id={id}
        ref={asideRef}
        aria-label="Admin menu"
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col overflow-hidden rounded-r-3xl bg-orange-700 text-white transition-[translate,width,visibility] duration-300 ease-out motion-reduce:transition-none print:hidden md:visible md:inset-y-3 md:left-3 md:translate-x-0 md:rounded-3xl md:shadow-xl md:shadow-orange-950/15 ${
          open ? "visible translate-x-0 shadow-2xl" : "invisible -translate-x-full"
        } ${collapsed ? "md:w-[4.75rem]" : "md:w-64"}`}
      >
        {/* The road from sign-in, under the name and leading out behind the account card. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-28"><BrandCurve /></div>
        <svg viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full overflow-visible"><Road /></svg>

        <div className="relative flex shrink-0 items-center gap-2 px-4 pb-4 pt-[max(1.25rem,calc(env(safe-area-inset-top)+0.75rem))]">
          <Link href={homeHref} onClick={onClose} aria-label="LIA Admin home" className={`flex min-w-0 flex-1 items-center gap-3 rounded-2xl ${whiteRing} ${collapsed ? "md:justify-center" : ""}`}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white shadow-lg shadow-orange-950/20">
              <Image src="/brand/lia-logo-transparent-256.png" alt="" width={48} height={32} className="h-auto w-4/5 object-contain" />
            </span>
            <span className={`truncate text-lg font-bold tracking-tight ${hidden}`}>LIA Admin</span>
          </Link>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close menu" className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-white/10 md:hidden ${whiteRing}`}>
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Admin" onScroll={() => setTooltip(null)} className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <ul className="space-y-1">
            {menu.map((entry) => {
              if (!isAdminGroup(entry)) {
                const active = isCurrent(entry);
                return (
                  <li key={entry.href}>
                    <Link href={entry.href} onClick={onClose} aria-current={active ? "page" : undefined} aria-label={spoken(entry)} {...tip(entry.name)} className={`${rowClass} ${centered} ${active ? activeClass : restClass}`}>
                      <entry.icon aria-hidden="true" className="h-5 w-5 shrink-0" />
                      <span className={`min-w-0 flex-1 truncate ${hidden}`}>{entry.name}</span>
                      <Count count={countOf(entry)} dark={active} className={collapsed ? "md:absolute md:right-0.5 md:top-0.5 md:h-4 md:min-w-4 md:px-1 md:text-[10px]" : ""} />
                    </Link>
                  </li>
                );
              }

              const expanded = openGroup === entry.name;
              const inside = entry.pages.some(isCurrent);
              const waiting = entry.pages.reduce((sum, page) => sum + countOf(page), 0);
              const listId = `${id}-${entry.name.toLowerCase()}`;
              return (
                <li key={entry.name}>
                  <button
                    type="button"
                    aria-expanded={collapsed ? flyout?.name === entry.name : expanded}
                    aria-controls={collapsed ? undefined : listId}
                    aria-label={waiting > 0 ? `${entry.name}, ${waiting} waiting` : entry.name}
                    onClick={(event) => toggleGroup(entry, event.currentTarget)}
                    {...tip(entry.name)}
                    className={`${rowClass} ${centered} ${inside ? `font-semibold text-white hover:bg-white/10 ${collapsed ? "md:bg-white md:text-orange-700 md:shadow-lg md:shadow-orange-950/20 md:hover:bg-white" : expanded ? "" : "bg-white/15"}` : restClass}`}
                  >
                    <entry.icon aria-hidden="true" className="h-5 w-5 shrink-0" />
                    <span className={`min-w-0 flex-1 truncate ${hidden}`}>{entry.name}</span>
                    {(!expanded || collapsed) && <Count count={waiting} dark={collapsed && inside} className={collapsed ? "md:absolute md:right-0.5 md:top-0.5 md:h-4 md:min-w-4 md:px-1 md:text-[10px]" : ""} />}
                    <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 transition-transform duration-300 motion-reduce:transition-none ${expanded ? "rotate-180" : ""} ${hidden}`} />
                  </button>

                  <div id={listId} inert={!expanded} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"} ${hidden}`}>
                    <div className="min-h-0 overflow-hidden">
                      {/* A small road with a stop for each page. */}
                      <ul className="relative space-y-1 py-1.5">
                        <li aria-hidden="true" className="absolute bottom-4 left-3.5 top-0 w-4 rounded-full bg-orange-600"><span className="absolute inset-y-1 left-[7px] border-l-2 border-dashed border-orange-200/80" /></li>
                        {entry.pages.map((page) => {
                          const active = isCurrent(page);
                          return (
                            <li key={page.href} className="relative pl-10">
                              <span aria-hidden="true" className={`absolute left-[22px] top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white ${active ? "h-4 w-4 border-4 border-orange-800" : "h-2.5 w-2.5"}`} />
                              <Link href={page.href} onClick={onClose} aria-current={active ? "page" : undefined} aria-label={spoken(page)} className={`flex h-10 items-center gap-2 rounded-xl px-3 text-sm transition-colors ${whiteRing} ${active ? activeClass : `font-medium ${restClass}`}`}>
                                <span className="min-w-0 flex-1 truncate">{page.name}</span>
                                <Count count={countOf(page)} dark={active} />
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="relative shrink-0 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className={`flex items-center gap-3 rounded-2xl bg-white p-2 text-slate-900 shadow-lg shadow-orange-950/20 ${collapsed ? "md:justify-center md:p-1" : ""}`}>
            <span aria-hidden="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-sm font-bold text-orange-800 ${hidden}`}>{initials(administrator.displayName || administrator.email)}</span>
            <span className={`min-w-0 flex-1 ${hidden}`}>
              <span className="block truncate text-sm font-semibold">{administrator.displayName || administrator.email}</span>
              <span className="block truncate text-xs text-slate-500">{administrator.role === "master_admin" ? "Master admin" : "Admin"}</span>
            </span>
            <button type="button" aria-label="Sign out" onClick={() => { onClose(); onLogout(); }} {...tip("Sign out")} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 outline-none transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:ring-2 focus-visible:ring-orange-500">
              <LogOut aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Outside the panel, which cuts off everything beyond its round corners. */}
      {collapsed && tooltip && !flyout && (
        <span aria-hidden="true" style={{top: tooltip.top}} className="pointer-events-none fixed left-[6rem] z-50 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-lg md:block print:hidden">{tooltip.label}</span>
      )}
      {collapsed && flyout && flyoutGroup && (
        <>
        {/* Below the menu, so its other rows still work with one click. */}
        <div aria-hidden="true" onClick={() => setFlyout(null)} className="fixed inset-0 z-[45] hidden md:block" />
        <div
          style={{top: flyout.top}}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            setFlyout(null);
            flyoutButton.current?.focus();
          }}
          className="fixed left-[6rem] z-50 hidden w-64 rounded-2xl border border-slate-200/80 bg-white p-2 shadow-2xl shadow-slate-900/15 md:block print:hidden">
          <p className="px-3 pb-1 pt-1.5 text-xs font-medium text-slate-500">{flyoutGroup.name}</p>
          <ul aria-label={flyoutGroup.name}>
            {flyoutGroup.pages.map((page, index) => (
              <li key={page.href}>
                <Link href={page.href} ref={index === 0 ? takeKeyboard : undefined} onClick={() => setFlyout(null)} aria-current={isCurrent(page) ? "page" : undefined} aria-label={spoken(page)} className={`flex h-11 items-center gap-3 rounded-xl px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 ${isCurrent(page) ? "bg-orange-50 font-semibold text-orange-700" : "font-medium text-slate-700 hover:bg-slate-50"}`}>
                  <page.icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{page.name}</span>
                  <Count count={countOf(page)} dark />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        </>
      )}
    </>
  );
}
