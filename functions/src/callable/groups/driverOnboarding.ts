import {groupCallables} from "../groupCallables";
import {
  completeDriverOnboarding,
  getDriverOnboardingDraft,
  prepareDriverImageUpload,
  saveDriverAddressAndServiceArea,
  saveDriverAgreement,
  saveDriverDocuments,
  saveDriverPersonalInformation,
  saveDriverVehicleInformation,
} from "../driverOnboarding";
import {reopenRejectedDriverApplication} from "../driverWorkspace";

export const driverOnboarding = groupCallables({
  completeDriverOnboarding,
  getDriverOnboardingDraft,
  prepareDriverImageUpload,
  saveDriverAddressAndServiceArea,
  saveDriverAgreement,
  saveDriverDocuments,
  saveDriverPersonalInformation,
  saveDriverVehicleInformation,
  reopenRejectedDriverApplication,
});
