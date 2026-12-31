import {groupCallables} from "../groupCallables";
import {
  createDriverStripeOnboardingLink,
  createOrRetrieveDriverStripeAccount,
  getDriverStripeAccountStatus,
} from "../driverStripeConnect";
import {
  createOrRetrieveStoreStripeAccount,
  createStoreStripeOnboardingLink,
  getStoreStripeAccountStatus,
} from "../storeStripeConnect";

export const stripeAccount = groupCallables({
  createOrRetrieveStoreStripeAccount,
  createStoreStripeOnboardingLink,
  getStoreStripeAccountStatus,
  createDriverStripeOnboardingLink,
  createOrRetrieveDriverStripeAccount,
  getDriverStripeAccountStatus,
});
