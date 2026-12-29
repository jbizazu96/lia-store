import {StoreLogo} from "@/components/store/StoreBrand";
import {
  WorkspaceSidebar,
  type WorkspaceSidebarItem,
  type WorkspaceSidebarState,
} from "@/components/workspace/WorkspaceSidebar";

interface StoreSidebarProps extends WorkspaceSidebarState {
  storeName: string;
  /** Where the store name and logo lead. */
  homeHref: string;
  logoUrl?: string;
  isLive: boolean;
  items: WorkspaceSidebarItem[];
}

export function StoreSidebar({storeName, logoUrl, isLive, ...menu}: StoreSidebarProps) {
  return (
    <WorkspaceSidebar
      {...menu}
      id="store-sidebar"
      label="Store"
      title={storeName}
      subtitle={(
        <>
          <span className={`h-2 w-2 shrink-0 rounded-full ${isLive ? "bg-green-400" : "bg-amber-300"}`} />
          <span className="truncate">{isLive ? "Live" : "Approved · Not live"}</span>
        </>
      )}
      logo={(
        <span className="relative shrink-0">
          <StoreLogo logoUrl={logoUrl} className="h-12 w-12 rounded-xl shadow-md shadow-orange-950/20" />
          {menu.collapsed && (
            <span className={`absolute -bottom-1 -right-1 hidden h-3.5 w-3.5 rounded-full border-2 border-white md:block ${isLive ? "bg-green-500" : "bg-amber-400"}`} />
          )}
        </span>
      )}
    />
  );
}
