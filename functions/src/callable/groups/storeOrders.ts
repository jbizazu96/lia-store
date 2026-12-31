import {groupCallables} from "../groupCallables";
import {getStoreWorkspaceOrder, getStoreWorkspaceOrders} from "../storeWorkspace";

export const storeOrders = groupCallables({
  getStoreWorkspaceOrder,
  getStoreWorkspaceOrders,
});
