import {groupCallables} from "../groupCallables";
import {
  acceptStoreMerchantAgreement,
  completeStoreOnboarding,
  ensureStoreOnboardingDraft,
  getStoreOnboardingDraft,
  reopenRejectedStoreApplication,
  saveStoreOnboardingBusinessInformation,
  saveStoreOnboardingOwner,
  saveStoreOnboardingSchedule,
  saveStoreOnboardingStoreInformation,
} from "../storeOnboarding";

export const storeOnboarding = groupCallables({
  acceptStoreMerchantAgreement,
  completeStoreOnboarding,
  ensureStoreOnboardingDraft,
  getStoreOnboardingDraft,
  reopenRejectedStoreApplication,
  saveStoreOnboardingBusinessInformation,
  saveStoreOnboardingOwner,
  saveStoreOnboardingSchedule,
  saveStoreOnboardingStoreInformation,
});
