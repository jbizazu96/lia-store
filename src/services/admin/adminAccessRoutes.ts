import type {AdminPermission} from "@/types/adminAccess";

/** The page's address on the admin site, such as /orders. */
export function requiredAdminPermission(pathname: string): AdminPermission | "master" | null {
  if (pathname.startsWith("/users")) return "master";
  if (pathname.startsWith("/settings/audit-logs")) return "master";
  if (pathname === "/") return "overview";
  if (pathname.startsWith("/operations")) return "operations";
  if (pathname.startsWith("/store-applications")) return "stores";
  if (pathname.startsWith("/driver-applications")) return "drivers";
  if (pathname.startsWith("/customers")) return "customers";
  if (pathname.startsWith("/delivery-zones")) return "delivery_zones";
  if (pathname.startsWith("/product-categories")) return "product_categories";
  if (pathname.startsWith("/reports")) return "reports";
  if (pathname.startsWith("/deletion-requests")) return "deletion_requests";
  if (pathname.startsWith("/orders")) return "orders";
  if (pathname.startsWith("/lia-finance")) return "finance";
  if (pathname.startsWith("/finance")) return "finance";
  if (pathname.startsWith("/refund-claims")) return "refunds";
  if (pathname.startsWith("/support")) return "support";
  if (pathname.startsWith("/legal-documents")) return "legal_documents";
  if (pathname.startsWith("/promotions")) return "promotions";
  if (pathname.startsWith("/settings")) return "settings";
  if (pathname.startsWith("/notifications")) return null;
  return "master";
}
