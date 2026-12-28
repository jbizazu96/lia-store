import type {OnboardingPhotoKey} from "@/utils/storeOnboardingChecks";

/** One photo as an onboarding page shows it. */
export interface OnboardingPhoto {
  preview?: string;
  added: boolean;
  required: boolean;
}

export interface PhotoStepProps {
  photos: Record<OnboardingPhotoKey, OnboardingPhoto>;
  onPhoto: (key: OnboardingPhotoKey, file: File) => void;
}
