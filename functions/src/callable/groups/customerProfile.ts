import {groupCallables} from "../groupCallables";
import {acceptCustomerTerms} from "../customerLegal";
import {
  beginCustomerProfileImageUpload,
  deleteCustomerDefaultAddress,
  getCustomerProfile,
  saveCustomerDefaultAddress,
  setCustomerStoreFavorite,
  updateCustomerNotificationPreferences,
  updateCustomerProfile,
} from "../customerProfile";

export const customerProfile = groupCallables({
  beginCustomerProfileImageUpload,
  deleteCustomerDefaultAddress,
  getCustomerProfile,
  saveCustomerDefaultAddress,
  setCustomerStoreFavorite,
  updateCustomerNotificationPreferences,
  updateCustomerProfile,
  acceptCustomerTerms,
});
