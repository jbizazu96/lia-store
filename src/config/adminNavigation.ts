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
  {name: "Overview", href: "/admin", icon: LayoutDashboard, section: "Operations", permission: "overview", exact: true},
  {name: "Orders & delivery", href: "/admin/orders", icon: ClipboardList, section: "Operations", permission: "orders"},
  {name: "Support requests", href: "/admin/support", icon: Headphones, section: "Operations", permission: "support"},
  {name: "System operations", href: "/admin/operations", icon: Activity, section: "Operations", permission: "operations"},
  {name: "Notifications", href: "/admin/notifications", icon: Bell, section: "Operations", permission: "any"},
  {name: "Store applications", href: "/admin/store-applications", icon: Store, section: "Marketplace", permission: "stores"},
  {name: "Driver applications", href: "/admin/driver-applications", icon: Truck, section: "Marketplace", permission: "drivers"},
  {name: "Customers", href: "/admin/customers", icon: UsersRound, section: "Marketplace", permission: "customers"},
  {name: "Delivery zones", href: "/admin/delivery-zones", icon: MapPinned, section: "Marketplace", permission: "delivery_zones"},
  {name: "Catalog management", href: "/admin/product-categories", icon: ListTree, section: "Marketplace", permission: "product_categories"},
  {name: "Home promotions", href: "/admin/promotions", icon: Tag, section: "Marketplace", permission: "promotions"},
  {name: "Payouts & refunds", href: "/admin/finance", icon: CircleDollarSign, section: "Finance", permission: "finance"},
  {name: "Platform revenue", href: "/admin/lia-finance", icon: Landmark, section: "Finance", permission: "finance"},
  {name: "Refund claims", href: "/admin/refund-claims", icon: RotateCcw, section: "Finance", permission: "refunds"},
  {name: "Reports", href: "/admin/reports", icon: ChartNoAxesCombined, section: "Finance", permission: "reports"},
  {name: "Deletion requests", href: "/admin/deletion-requests", icon: FileWarning, section: "Administration", permission: "deletion_requests"},
  {name: "Legal documents", href: "/admin/legal-documents", icon: Scale, section: "Administration", permission: "legal_documents"},
  {name: "Admin users", href: "/admin/users", icon: UserCog, section: "Administration", permission: "master"},
  {name: "Platform settings", href: "/admin/settings", icon: Settings, section: "Administration", permission: "settings"},
];
