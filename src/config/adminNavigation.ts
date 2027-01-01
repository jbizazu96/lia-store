import {
  Activity,
  Bell,
  ChartNoAxesCombined,
  CircleDollarSign,
  ClipboardList,
  Headphones,
  House,
  Inbox,
  Landmark,
  ListTree,
  MapPinned,
  RotateCcw,
  Scale,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Store,
  Tag,
  Truck,
  UserCog,
  UserRoundX,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type {AdminPermission} from "@/types/adminAccess";

export interface AdminPage {
  name: string;
  href: string;
  icon: LucideIcon;
  /** "any" is open to every administrator, "master" only to the master admin. */
  permission: AdminPermission | "master" | "any";
}

/** A menu row that opens to show its own pages. */
export interface AdminMenuGroup {
  name: string;
  icon: LucideIcon;
  pages: AdminPage[];
}

export type AdminMenuEntry = AdminPage | AdminMenuGroup;

export const isAdminGroup = (entry: AdminMenuEntry): entry is AdminMenuGroup => "pages" in entry;

export const ADMIN_MENU: AdminMenuEntry[] = [
  {name: "Home", href: "/", icon: House, permission: "overview"},
  {name: "Orders", href: "/orders", icon: ClipboardList, permission: "orders"},
  {name: "Stores", href: "/store-applications", icon: Store, permission: "stores"},
  {name: "Drivers", href: "/driver-applications", icon: Truck, permission: "drivers"},
  {name: "Customers", href: "/customers", icon: UsersRound, permission: "customers"},
  {name: "Requests", icon: Inbox, pages: [
    {name: "Support", href: "/support", icon: Headphones, permission: "support"},
    {name: "Refund claims", href: "/refund-claims", icon: RotateCcw, permission: "refunds"},
    {name: "Account deletions", href: "/deletion-requests", icon: UserRoundX, permission: "deletion_requests"},
  ]},
  {name: "Money", icon: Wallet, pages: [
    {name: "Payouts & refunds", href: "/finance", icon: CircleDollarSign, permission: "finance"},
    {name: "LIA revenue", href: "/lia-finance", icon: Landmark, permission: "finance"},
    {name: "Reports", href: "/reports", icon: ChartNoAxesCombined, permission: "reports"},
  ]},
  {name: "Marketplace", icon: Sparkles, pages: [
    {name: "Home promotions", href: "/promotions", icon: Tag, permission: "promotions"},
    {name: "Catalog", href: "/product-categories", icon: ListTree, permission: "product_categories"},
    {name: "Delivery zones", href: "/delivery-zones", icon: MapPinned, permission: "delivery_zones"},
  ]},
  {name: "Settings", icon: Settings, pages: [
    {name: "Platform settings", href: "/settings", icon: SlidersHorizontal, permission: "settings"},
    {name: "Admin users", href: "/users", icon: UserCog, permission: "master"},
    {name: "Legal documents", href: "/legal-documents", icon: Scale, permission: "legal_documents"},
    {name: "System status", href: "/operations", icon: Activity, permission: "operations"},
  ]},
];

/** The bell at the top, not a menu row. */
export const ADMIN_NOTIFICATIONS: AdminPage = {name: "Notifications", href: "/notifications", icon: Bell, permission: "any"};

/** What one administrator sees. A group with a single page left is that page. */
export function visibleAdminMenu(allowed: (permission: AdminPage["permission"]) => boolean): AdminMenuEntry[] {
  return ADMIN_MENU.flatMap((entry): AdminMenuEntry[] => {
    if (!isAdminGroup(entry)) return allowed(entry.permission) ? [entry] : [];
    const pages = entry.pages.filter(({permission}) => allowed(permission));
    return pages.length > 1 ? [{...entry, pages}] : pages;
  });
}

/** The menu page an address belongs to, and its group. An order belongs to Orders. */
export function adminPlace(pathname: string): {page: AdminPage; group: string | null} | null {
  const holds = ({href}: AdminPage) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  if (holds(ADMIN_NOTIFICATIONS)) return {page: ADMIN_NOTIFICATIONS, group: null};
  for (const entry of ADMIN_MENU) {
    const page = (isAdminGroup(entry) ? entry.pages : [entry]).find(holds);
    if (page) return {page, group: isAdminGroup(entry) ? entry.name : null};
  }
  return null;
}
