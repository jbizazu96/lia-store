import {groupCallables} from "../groupCallables";
import {getCustomerPickupCode, completeCustomerPickup} from "../../orders/pickupFulfillmentService";

export const pickupCode = groupCallables({
  getCustomerPickupCode,
  completeCustomerPickup,
});
