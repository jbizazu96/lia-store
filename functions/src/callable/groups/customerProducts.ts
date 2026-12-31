import {groupCallables} from "../groupCallables";
import {getCustomerStoreProductPreview, getCustomerStoreProducts} from "../customerStoreProducts";

export const customerProducts = groupCallables({
  getCustomerStoreProductPreview,
  getCustomerStoreProducts,
});
