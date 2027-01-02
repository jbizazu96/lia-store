"use client";

/*
|--------------------------------------------------------------------------
| Store Onboarding Client Service
|--------------------------------------------------------------------------
|
| This browser service is intentionally a callable-Functions client. It does
| not import Firestore and never creates or updates stores or users directly.
| Image bytes go through Storage Rules; each saved step is validated and
| persisted by functions/src/callable/storeOnboarding.ts.
|
*/

import {httpsCallable} from "@/lib/serverFunctions";
import {
  auth,
  functions,
} from "@/lib/firebase";
import {
  storeImageService,
} from "./storeImageService";
import type {
  StoreScheduleDay,
} from "@/types/store";
import type {
  StoreOnboardingDraft,
  StoreOwnerOnboardingInfo,
  StoreOnboardingStep,
} from "@/types/storeOnboarding";

function requireOwnedStoreOwnerId(ownerId: string): string {
  const normalizedOwnerId = ownerId.trim();

  if (!auth.currentUser || auth.currentUser.uid !== normalizedOwnerId) {
    throw new Error("You are not authorized to update this store application.");
  }

  return normalizedOwnerId;
}

async function call<T>(name: string, data?: unknown): Promise<T> {
  try {
    const result = await httpsCallable<unknown, T>(functions, name)(data);

    return result.data;
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Unable to update store onboarding.";

    throw new Error(message);
  }
}

/*
  The latest draft the server returned, kept in memory so the next onboarding
  page opens immediately instead of waiting for another load. Pages still
  refresh it from the server in the background.
*/
let rememberedDraft: {ownerId: string; draft: StoreOnboardingDraft} | null = null;

function remember(ownerId: string, draft: StoreOnboardingDraft): StoreOnboardingDraft {
  const previous = rememberedDraft?.ownerId === ownerId ? rememberedDraft.draft : null;
  /* Only the full load includes the application policy; keep the last one. */
  const merged = {...draft, applicationPolicy: draft.applicationPolicy ?? previous?.applicationPolicy};
  rememberedDraft = {ownerId, draft: merged};
  return merged;
}

/* The upload claim is granted by ensureStoreOnboardingDraft, so get it before uploading. */
async function storeIdForUploads(ownerId: string): Promise<string> {
  const draft = await ensureDraft(ownerId);
  if (!draft.storeId) throw new Error("Complete owner information first.");
  return draft.storeId;
}

async function ensureDraft(ownerId: string): Promise<StoreOnboardingDraft> {
  requireOwnedStoreOwnerId(ownerId);

  return call<StoreOnboardingDraft>("ensureStoreOnboardingDraft");
}

export const storeOnboardingService = {
  async getDraft(ownerId: string): Promise<StoreOnboardingDraft> {
    requireOwnedStoreOwnerId(ownerId);

    return remember(ownerId, await call<StoreOnboardingDraft>("getStoreOnboardingDraft"));
  },

  rememberedDraft(ownerId: string): StoreOnboardingDraft | null {
    return rememberedDraft?.ownerId === ownerId ? rememberedDraft.draft : null;
  },

  async saveOwner(
    ownerId: string,
    owner: StoreOwnerOnboardingInfo,
    photoIdFile: File | null,
  ): Promise<StoreOnboardingDraft> {
    const draft = await ensureDraft(ownerId);

    if (!draft.storeId) {
      throw new Error("Unable to prepare your store application.");
    }

    if (photoIdFile) {
      await storeImageService.uploadOriginalImage({
        storeId: draft.storeId,
        field: "owner-photo-id",
        file: photoIdFile,
      });
    }

    return remember(ownerId, await call<StoreOnboardingDraft>("saveStoreOnboardingOwner", {
      owner,
      photoIdUploaded: Boolean(photoIdFile),
    }));
  },

  async saveStoreInformation(
    ownerId: string,
    input: {
      name: string;
      email: string;
      phone: string;
      description: string;
      websiteUrl: string;
      address: string;
      city: string;
      state: string;
      zip: string;
      /* Restaurants only. */
      cuisineType?: string;
      defaultPrepTimeMinutes?: number | null;
      logo: File | null;
      banner?: File | null;
    },
  ): Promise<StoreOnboardingDraft> {
    requireOwnedStoreOwnerId(ownerId);
    const storeId = input.logo || input.banner ? await storeIdForUploads(ownerId) : "";

    await Promise.all([
      input.logo
        ? storeImageService.uploadOriginalImage({
          storeId,
          field: "logo",
          file: input.logo,
        })
        : Promise.resolve(),
      input.banner
        ? storeImageService.uploadOriginalImage({
          storeId,
          field: "banner",
          file: input.banner,
        })
        : Promise.resolve(),
    ]);

    return remember(ownerId, await call<StoreOnboardingDraft>("saveStoreOnboardingStoreInformation", {
      ...input,
      logo: undefined,
      banner: undefined,
      logoUploaded: Boolean(input.logo),
      bannerUploaded: Boolean(input.banner),
    }));
  },

  async saveBusinessInformation(
    ownerId: string,
    input: {
      businessType: string;
      registeredName: string;
      ein: string;
      businessStructure: string;
      storeFront: File | null;
      storeInside: File | null;
      /* Restaurants only. */
      foodPermit?: File | null;
      /*
        False when only the legal details are saved (owner page); the photos
        are saved with the store page. Submission still requires them.
      */
      photosRequired?: boolean;
    },
  ): Promise<StoreOnboardingDraft> {
    requireOwnedStoreOwnerId(ownerId);
    const storeId = input.storeFront || input.storeInside || input.foodPermit
      ? await storeIdForUploads(ownerId)
      : "";

    await Promise.all([
      input.storeFront
        ? storeImageService.uploadOriginalImage({
          storeId,
          field: "front",
          file: input.storeFront,
        })
        : Promise.resolve(),
      input.storeInside
        ? storeImageService.uploadOriginalImage({
          storeId,
          field: "inside",
          file: input.storeInside,
        })
        : Promise.resolve(),
      input.foodPermit
        ? storeImageService.uploadOriginalImage({
          storeId,
          field: "food-permit",
          file: input.foodPermit,
        })
        : Promise.resolve(),
    ]);

    return remember(ownerId, await call<StoreOnboardingDraft>("saveStoreOnboardingBusinessInformation", {
      ...input,
      photosRequired: input.photosRequired !== false,
      storeFront: undefined,
      storeInside: undefined,
      foodPermit: undefined,
      storeFrontUploaded: Boolean(input.storeFront),
      storeInsideUploaded: Boolean(input.storeInside),
      foodPermitUploaded: Boolean(input.foodPermit),
    }));
  },

  async saveSchedule(
    ownerId: string,
    schedule: StoreScheduleDay[],
  ): Promise<StoreOnboardingDraft> {
    requireOwnedStoreOwnerId(ownerId);

    return remember(ownerId, await call<StoreOnboardingDraft>("saveStoreOnboardingSchedule", {
      schedule,
    }));
  },

  async acceptMerchantAgreement(
    ownerId: string,
    representativeName: string,
  ): Promise<StoreOnboardingDraft> {
    requireOwnedStoreOwnerId(ownerId);

    return remember(ownerId, await call<StoreOnboardingDraft>("acceptStoreMerchantAgreement", {
      representativeName,
      acknowledgments: {
        readAndUnderstood: true,
        authorityConfirmed: true,
        qualityAndFoodSafetyAccepted: true,
        refundRecoveryUnderstood: true,
        suspensionTerminationUnderstood: true,
        customerProtectionAccepted: true,
      },
    }));
  },

  async complete(ownerId: string): Promise<void> {
    requireOwnedStoreOwnerId(ownerId);

    await call<{ success: true }>("completeStoreOnboarding");
    rememberedDraft = null;
  },

  pathFor(step: StoreOnboardingStep) {
    return `/onboarding/${step}`;
  },
};
