"use client";

import {useEffect, useRef, useState, type FocusEvent, type MouseEvent} from "react";
import Link from "next/link";
import {ChevronLeft, LogOut, X, type LucideIcon} from "lucide-react";
import {StoreBrandCurve, StoreLogo} from "@/components/store/StoreBrand";
import {useDismissOnOutsideInteraction} from "@/hooks/useDismissOnOutsideInteraction";

export interface StoreSidebarItem {
  name: string;
  href: string;
  icon: LucideIcon;
  section: string;
  badgeCount?: number;
  /** What the badge counts, for screen readers. */
  badgeLabel?: string;
}

interface StoreSidebarProps {
  storeName: string;
  /** Where the store name and logo lead. */
  homeHref: string;
  logoUrl?: string;
  isLive: boolean;
  items: StoreSidebarItem[];
  pathname: string;
  /** Phone only: whether the slide-in menu is showing. */
  open: boolean;
  /** Tablet and desktop only: whether the menu is shrunk to icons. */
  collapsed: boolean;
  onClose: () => void;
  onToggleCollapsed: () => void;
  onLogout: () => void;
}

export function isActiveStorePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function StoreSidebar({
  storeName,
  homeHref,
  logoUrl,
  isLive,
  items,
  pathname,
  open,
  collapsed,
  onClose,
  onToggleCollapsed,
  onLogout,
}: StoreSidebarProps) {
  const sidebarRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [tooltip, setTooltip] = useState<{label: string; top: number} | null>(null);

  useDismissOnOutsideInteraction(sidebarRef, open, onClose);

  useEffect(() => {
    if (open) closeButtonRef.current?.focus({preventScroll: true});
  }, [open]);

  const sections = [...new Set(items.map((item) => item.section))];
  const labelClass = collapsed ? "md:hidden" : "";
  const rowClass = `group flex w-full items-center gap-3 rounded-xl p-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 ${
    collapsed ? "md:justify-center" : ""
  }`;

  const tooltipHandlers = (label: string) => {
    const show = (event: MouseEvent<HTMLElement> | FocusEvent<HTMLElement>) => {
      const row = event.currentTarget.getBoundingClientRect();
      setTooltip({label, top: row.top + row.height / 2});
    };
    const hide = () => setTooltip(null);
    return {onMouseEnter: show, onFocus: show, onMouseLeave: hide, onBlur: hide};
  };

  return (
    <>
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-[45] bg-slate-900/40 backdrop-blur-[2px] transition-[opacity,visibility] duration-200 md:hidden ${
          open ? "visible opacity-100" : "invisible opacity-0"
        }`}
      />

      <aside
        id="store-sidebar"
        ref={sidebarRef}
        aria-label="Store menu"
        className={`fixed inset-y-0 left-0 z-50 flex print:hidden w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white transition-[translate,width,visibility] duration-300 ease-out motion-reduce:transition-none md:visible md:translate-x-0 md:shadow-none ${
          open ? "visible translate-x-0 shadow-2xl" : "invisible -translate-x-full"
        } ${collapsed ? "md:w-20" : "md:w-64"}`}
      >
        <button
          type="button"
          onClick={() => {
            setTooltip(null);
            onToggleCollapsed();
          }}
          aria-label={collapsed ? "Expand menu" : "Shrink menu"}
          aria-expanded={!collapsed}
          aria-controls="store-sidebar"
          title={collapsed ? "Expand menu" : "Shrink menu"}
          className="absolute -right-4 top-20 z-10 hidden h-8 w-8 items-center justify-center rounded-full border border-orange-200 bg-white text-orange-600 shadow-md shadow-orange-900/10 outline-none transition duration-200 before:absolute before:-inset-1.5 before:rounded-full hover:border-orange-600 hover:bg-orange-600 hover:text-white hover:shadow-lg hover:shadow-orange-600/25 focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 active:scale-95 motion-reduce:transition-none md:flex"
        >
          <ChevronLeft aria-hidden="true" strokeWidth={2.5} className={`h-4 w-4 transition-transform duration-300 motion-reduce:transition-none ${collapsed ? "rotate-180" : ""}`} />
        </button>

        <div className="relative shrink-0 overflow-hidden bg-orange-700 pt-[env(safe-area-inset-top)] text-white">
          <StoreBrandCurve />
          <div className="relative flex h-24 items-center gap-2 px-4">
            <Link
              href={homeHref}
              onClick={onClose}
              aria-label={`${storeName} home`}
              title={storeName}
              className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-white ${
                collapsed ? "md:justify-center" : ""
              }`}
            >
              <span className="relative shrink-0">
                <StoreLogo logoUrl={logoUrl} className="h-12 w-12 rounded-xl shadow-md shadow-orange-950/20" />
                {collapsed && (
                  <span className={`absolute -bottom-1 -right-1 hidden h-3.5 w-3.5 rounded-full border-2 border-white md:block ${isLive ? "bg-green-500" : "bg-amber-400"}`} />
                )}
              </span>
              <span className={`min-w-0 flex-1 ${labelClass}`}>
                <span className="line-clamp-2 text-[15px] font-semibold leading-5">{storeName}</span>
                <span className="mt-1 flex items-center gap-1.5 text-xs font-medium text-orange-50">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${isLive ? "bg-green-400" : "bg-amber-300"}`} />
                  <span className="truncate">{isLive ? "Live" : "Approved · Not live"}</span>
                </span>
              </span>
            </Link>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white md:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <nav
          aria-label="Store"
          onScroll={() => setTooltip(null)}
          className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-4 pb-4"
        >
          {sections.map((section, index) => (
            <div key={section} className="pt-4">
              <p className={`px-2 pb-1.5 text-xs font-medium text-slate-500 ${labelClass}`}>{section}</p>
              {collapsed && index > 0 && <div className="mx-2 mb-4 hidden border-t border-slate-100 md:block" />}
              <ul className="space-y-1">
                {items.filter((item) => item.section === section).map((item) => {
                  const active = isActiveStorePath(pathname, item.href);
                  const count = item.badgeCount ?? 0;
                  const countLabel = count > 99 ? "99+" : String(count);

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        aria-current={active ? "page" : undefined}
                        aria-label={count > 0 ? `${item.name}, ${count} ${item.badgeLabel ?? ""}`.trim() : item.name}
                        {...tooltipHandlers(item.name)}
                        className={`${rowClass} ${
                          active
                            ? "bg-orange-50 text-orange-700"
                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                      >
                        <span
                          className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                            active
                              ? "bg-orange-600 text-white shadow-sm"
                              : "bg-slate-100 text-slate-500 group-hover:text-slate-700"
                          }`}
                        >
                          <item.icon className="h-[18px] w-[18px]" />
                          {collapsed && count > 0 && (
                            <span className="absolute -right-2 -top-1.5 hidden h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-red-600 px-1 text-[10px] font-bold leading-none text-white md:flex">
                              {countLabel}
                            </span>
                          )}
                        </span>
                        <span className={`min-w-0 flex-1 truncate ${labelClass}`}>{item.name}</span>
                        {count > 0 && (
                          <span className={`rounded-full bg-red-600 px-2 py-0.5 text-xs font-semibold tabular-nums text-white ${labelClass}`}>
                            {countLabel}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-100 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <button
            type="button"
            aria-label="Logout"
            onClick={() => {
              onClose();
              onLogout();
            }}
            {...tooltipHandlers("Logout")}
            className={`${rowClass} bg-red-50 text-red-700 ring-1 ring-inset ring-red-200 hover:bg-red-100 hover:text-red-800`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-600 text-white shadow-sm transition-colors group-hover:bg-red-700">
              <LogOut className="h-[18px] w-[18px]" />
            </span>
            <span className={`font-semibold ${labelClass}`}>Logout</span>
          </button>
        </div>

        {collapsed && tooltip && (
          <span
            aria-hidden="true"
            style={{top: tooltip.top}}
            className="pointer-events-none absolute left-full ml-2 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-lg md:block"
          >
            {tooltip.label}
          </span>
        )}
      </aside>
    </>
  );
}
