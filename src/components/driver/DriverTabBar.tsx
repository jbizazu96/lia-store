import Link from "next/link";
import type {WorkspaceSidebarItem} from "@/components/workspace/WorkspaceSidebar";

/** Phone only: the driver site's pages, in a bar that floats over the page. */
export function DriverTabBar({items, pathname}: {items: WorkspaceSidebarItem[]; pathname: string}) {
  return (
    <nav
      aria-label="Driver"
      className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-md rounded-full border border-white/60 bg-white/80 p-1.5 shadow-xl shadow-slate-900/15 backdrop-blur-xl md:hidden print:hidden"
    >
      <ul className="grid grid-cols-4">
        {items.map((item) => {
          const active = pathname === item.href;
          const count = item.badgeCount ?? 0;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-label={count > 0 ? `${item.name}, ${count} ${item.badgeLabel ?? ""}`.trim() : undefined}
                className={`flex h-14 flex-col items-center justify-center gap-1 rounded-full text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-orange-500 ${active ? "bg-orange-100 text-orange-700" : "text-slate-600"}`}
              >
                <span className="relative">
                  <item.icon aria-hidden="true" className="h-5 w-5" />
                  {count > 0 && (
                    <span className="absolute -right-3 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white">
                      {count > 99 ? "99+" : count}
                    </span>
                  )}
                </span>
                {item.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
