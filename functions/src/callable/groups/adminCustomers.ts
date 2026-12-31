import {groupCallables} from "../groupCallables";
import {
  decideAdminOrderZoneRequest,
  getAdminCustomer,
  getAdminCustomers,
  setAdminCustomerSuspension,
} from "../adminCustomerManagement";

export const adminCustomers = groupCallables({
  decideAdminOrderZoneRequest,
  getAdminCustomer,
  getAdminCustomers,
  setAdminCustomerSuspension,
});
