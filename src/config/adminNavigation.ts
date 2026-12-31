import {
  Activity,
  Bell,
  ChartNoAxesCombined,
  CircleDollarSign,
  ClipboardList,
  FileWarning,
  Headphones,
  Landmark,
  LayoutDashboard,
  ListTree,
  MapPinned,
  RotateCcw,
  Scale,
  Settings,
  Store,
  Tag,
  Truck,
  UserCog,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type {AdminPermission} from "@/types/adminAccess";

export interface AdminNavigationItem {
  name: string;
  href: string;
  icon: LucideIcon;
  section: string;
  /** "any" is open to every administrator, "master" only to the master admin. */
  permission: AdminPermission | "master" | "any";
  exact?: boolean;
}

export const ADMIN_NAVIGATION: AdminNavigationItem[] = [
  {name: "Overview", href: "/", icon: LayoutDashboard, section: "Operations", permission: "overview", exact: true},
  {name: "Orders & delivery", href: "/orders", icon: ClipboardList, section: "Operations", permission: "orders"},
  {name: "Support requests", href: "/support", icon: Headphones, section: "Operations", permission: "support"},
  {name: "System operations", href: "/operations", icon: Activity, section: "Operations", permission: "operations"},
  {name: "Notifications", href: "/notifications", icon: Bell, section: "Operations", permission: "any"},
  {name: "Store applications", href: "/store-applications", icon: Store, section: "Marketplace", permission: "stores"},
  {name: "Driver applications", href: "/driver-applications", icon: Truck, section: "Marketplace", permission: "drivers"},
  {name: "Customers", href: "/customers", icon: UsersRound, section: "Marketplace", permission: "customers"},
  {name: "Delivery zones", href: "/delivery-zones", icon: MapPinned, section: "Marketplace", permission: "delivery_zones"},
  {name: "Catalog management", href: "/product-categories", icon: ListTree, section: "Marketplace", permission: "product_categories"},
  {name: "Home promotions", href: "/promotions", icon: Tag, section: "Marketplace", permission: "promotions"},
  {name: "Payouts & refunds", href: "/finance", icon: CircleDollarSign, section: "Finance", permission: "finance"},
  {name: "Platform revenue", href: "/lia-finance", icon: Landmark, section: "Finance", permission: "finance"},
  {name: "Refund claims", href: "/refund-claims", icon: RotateCcw, section: "Finance", permission: "refunds"},
  {name: "Reports", href: "/reports", icon: ChartNoAxesCombined, section: "Finance", permission: "reports"},
  {name: "Deletion requests", href: "/deletion-requests", icon: FileWarning, section: "Administration", permission: "deletion_requests"},
  {name: "Legal documents", href: "/legal-documents", icon: Scale, section: "Administration", permission: "legal_documents"},
  {name: "Admin users", href: "/users", icon: UserCog, section: "Administration", permission: "master"},
  {name: "Platform settings", href: "/settings", icon: Settings, section: "Administration", permission: "settings"},
];
