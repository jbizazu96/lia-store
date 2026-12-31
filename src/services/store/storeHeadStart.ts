import {STORE_ORDERS_FIRST_PAGE} from "@/hooks/useStoreOrders";
import {loadStoreProducts, STORE_PRODUCTS_OVERVIEW} from "@/hooks/useStoreProducts";
import {storeWorkspaceClientService as workspace, type StoreWorkspaceEntry} from "@/services/store/storeWorkspaceClientService";

/*
 * LIA's server functions sleep when nobody uses them, and take seconds to wake
 * up. These start them before they are needed: the server still checks every
 * request, and a page that opens uses the same answer.
 */

/* Google keeps a function awake for about 15 minutes. */
const AWAKE_MS = 10 * 60_000;
const WOKEN_AT = "lia:store-woken-at";

const quietly = (requests: Promise<unknown>[]) => requests.forEach((request) => void request.catch(() => undefined));

/** Asks for the data of the page at this address while the account is still being checked. */
export function startStorePage(pathname: string): void {
  const [, page, id] = pathname.split("/");
  const requests: Promise<unknown>[] = [workspace.getEntry()];
  if (!page || page === "dashboard") requests.push(workspace.getDashboard());
  if (page === "store-orders") requests.push(id ? workspace.getOrder(id) : workspace.getOrders(STORE_ORDERS_FIRST_PAGE));
  if (page === "products" && !id) requests.push(loadStoreProducts(STORE_PRODUCTS_OVERVIEW));
  if (page === "earnings") requests.push(workspace.getFinancials());
  if (page === "analytics") requests.push(workspace.getAnalytics("week"));
  if (page === "settings") requests.push(workspace.getSettings());
  quietly(requests);
}

/** Loads the main pages in the background, so that the next one opens at once. */
export function wakeStorePages({role, permissions}: StoreWorkspaceEntry["access"]): void {
  try {
    if (Date.now() - Number(window.sessionStorage.getItem(WOKEN_AT)) < AWAKE_MS) return;
    window.sessionStorage.setItem(WOKEN_AT, String(Date.now()));
  } catch { /* Without storage they are only loaded more often. */ }
  const owner = role === "owner";
  quietly([
    ...(owner || permissions.orders ? [workspace.getOrders(STORE_ORDERS_FIRST_PAGE)] : []),
    ...(owner || permissions.products ? [loadStoreProducts(STORE_PRODUCTS_OVERVIEW)] : []),
    ...(owner ? [workspace.getDashboard(), workspace.getSettings()] : []),
  ]);
}
