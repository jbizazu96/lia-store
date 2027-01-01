import {groupCallables} from "../groupCallables";
import {
  decideAdminOrderZoneRequest,
  getAdminAreaRequests,
  getAdminCustomer,
  getAdminCustomers,
  setAdminCustomerSuspension,
} from "../adminCustomerManagement";

export const adminCustomers = groupCallables({
  decideAdminOrderZoneRequest,
  getAdminAreaRequests,
  getAdminCustomer,
  getAdminCustomers,
  setAdminCustomerSuspension,
});
