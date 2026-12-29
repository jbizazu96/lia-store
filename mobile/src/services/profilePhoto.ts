import {auth, callFunction} from "@/lib/firebase";
import {AccountError, type CustomerProfile} from "@/services/account";
import {PHOTO_TYPES, uploadPhoto, type Photo} from "@/services/photo";

/* The server makes the photo smaller, usually within a few seconds. */
const CHECKS = 12;
const CHECK_EVERY_MS = 1_500;

/* Returns once the new photo is ready to show. */
export async function changeProfilePhoto(photo: Photo): Promise<void> {
  const {imageId, originalPath} = await callFunction<{imageId: string; originalPath: string}>(
    "beginCustomerProfileImageUpload",
    {contentType: photo.contentType, extension: PHOTO_TYPES[photo.contentType], size: photo.size},
  );
  await uploadPhoto(originalPath, photo, {
    userId: auth.currentUser?.uid ?? "",
    imageId,
    processingType: "customer-profile-image-original",
  });
  for (let check = 0; check < CHECKS; check += 1) {
    await new Promise((resolve) => setTimeout(resolve, CHECK_EVERY_MS));
    const {profileImageStatus} = await callFunction<CustomerProfile>("getCustomerProfile");
    if (profileImageStatus === "ready") return;
    if (profileImageStatus === "failed") throw new AccountError("We couldn't use this photo. Please choose another one.");
  }
  throw new AccountError("Your photo is taking longer than usual. Look again in a few minutes.");
}
