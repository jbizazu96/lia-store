import {groupCallables} from "../groupCallables";
import {clearCustomerCart, saveCustomerCart, repeatCustomerOrder} from "../customerCart";

export const customerCart = groupCallables({
  clearCustomerCart,
  saveCustomerCart,
  repeatCustomerOrder,
});
