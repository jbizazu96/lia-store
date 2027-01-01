import type {AdminAuditLog} from "@/types/adminWorkspace";

/* Actions whose saved name would read badly. The rest are turned into words. */
const TITLES: Record<string, string> = {
  "admin_user.created": "Admin user added",
  "account_zone_assignment.updated": "Delivery zone of an account changed",
  "catalog_search_reindexed": "Search refreshed",
  "daily_financial_reconciliation_run": "Money checked",
  "delivery_zone.assignments_backfilled": "Accounts matched to delivery zones",
  "delivery_zone.pricing_reset": "Delivery zone put back on standard prices",
  "delivery_zone.pricing_updated": "Delivery zone prices changed",
  "driver_application_policy_updated": "Driver requirements changed",
  "store_application_policy_updated": "Store requirements changed",
  "failed_job_retry_requested": "Failed task tried again",
  "marketplace.default_driver_commission_updated": "Driver pay changed",
  "marketplace.default_store_commission_updated": "Standard store commission changed",
  "marketplace.pricing_policy_updated": "Customer prices changed",
  "operational_controls_updated": "Emergency controls changed",
  "order_delivery_policy_updated": "Order times changed",
  "platform_daily_reports_backfilled": "Reports rebuilt",
  "product_catalog_policy.updated": "Stock alerts changed",
  "product_tax_classifications.backfilled": "Tax types filled in",
  "store.commission_override_updated": "Store commission changed",
  "store_kinds_backfilled": "Store types filled in",
};

const words = (value: string) => value
  .replace(/([a-z\d])([A-Z])/g, "$1 $2")
  .replace(/[._-]+/g, " ")
  .trim()
  .toLowerCase();
const sentence = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export const activityTitle = (action: string) => TITLES[action] ?? sentence(words(action));

export interface ActivityDetail {
  label: string;
  value: string;
}

/** The saved details as words, without empty ones or an old value that didn't change. */
export function activityDetails(details: AdminAuditLog["details"]): ActivityDetail[] {
  return Object.entries(details).flatMap(([key, value]) => {
    if (value === "" || value === null && key !== "basisPoints") return [];
    if (key.startsWith("previous") && details[key.charAt(8).toLowerCase() + key.slice(9)] === value) return [];
    if (key === "basisPoints") return [{label: "LIA keeps", value: typeof value === "number" ? `${value / 100}%` : "Standard rate"}];
    if (typeof value === "boolean") return [{label: sentence(words(key)), value: value ? "Yes" : "No"}];
    if (typeof value === "number" && key.endsWith("Cents")) return [{label: sentence(words(key.slice(0, -5))), value: `$${(value / 100).toFixed(2)}`}];
    if (typeof value === "number" && key.endsWith("Rate")) return [{label: sentence(words(key)), value: `${Number((value * 100).toFixed(2))}%`}];
    return [{label: sentence(words(key)), value: String(value).split(",").join(", ")}];
  });
}

const PAGES: Record<string, string> = {
  store: "/store-applications",
  store_application: "/store-applications",
  driver_application: "/driver-applications",
  customer: "/customers",
  deliveryZone: "/delivery-zones",
  legal_document: "/legal-documents",
  account_deletion_request: "/requests/deletion",
  account_support_request: "/requests/support",
  refund_claim: "/requests/refund",
  admin_user: "/users",
};

/** The page of what was changed, when it has one and still exists. */
export function activityLink({action, target}: Pick<AdminAuditLog, "action" | "target">): string | null {
  const page = PAGES[target.type];
  return page && target.id !== "unknown" && !action.endsWith("deleted") ? `${page}/${encodeURIComponent(target.id)}` : null;
}
