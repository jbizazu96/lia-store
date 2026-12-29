import {getStorage, putFile, ref} from "@react-native-firebase/storage";
import * as ImagePicker from "expo-image-picker";
import {AccountError} from "@/services/account";

export type PhotoSource = "camera" | "library";

export interface Photo {
  uri: string;
  contentType: string;
  size: number;
}

/* The server's limits. */
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};

/* Returns null when the customer changes their mind. `square` lets them crop it to a square first. */
export async function pickPhoto(source: PhotoSource, square = false): Promise<Photo | null> {
  if (source === "camera" && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
    throw new AccountError("Allow LIA to use the camera in your phone's settings, or choose a photo.");
  }
  const options = {
    mediaTypes: ["images"],
    quality: 0.7,
    ...(square ? {allowsEditing: true, aspect: [1, 1]} : {}),
  } satisfies ImagePicker.ImagePickerOptions;
  const result = source === "camera"
    ? await ImagePicker.launchCameraAsync(options)
    : await ImagePicker.launchImageLibraryAsync(options);
  const asset = result.assets?.[0];
  if (!asset) return null;
  const contentType = asset.mimeType === "image/jpg" ? "image/jpeg" : asset.mimeType ?? "image/jpeg";
  if (!PHOTO_TYPES[contentType]) throw new AccountError("Choose a JPEG, PNG, WebP or HEIC photo.");
  const size = asset.fileSize ?? (await (await fetch(asset.uri)).blob()).size;
  if (size > MAX_PHOTO_BYTES) throw new AccountError("Choose a photo smaller than 10 MB.");
  return {uri: asset.uri, contentType, size};
}

/* Puts a photo in the private place the server reserved for it. */
export async function uploadPhoto(path: string, photo: Photo, details: Record<string, string>): Promise<void> {
  try {
    await putFile(ref(getStorage(), path), photo.uri, {
      contentType: photo.contentType,
      cacheControl: "private, max-age=0, no-cache",
      customMetadata: details,
    });
  } catch (error) {
    console.warn("Unable to upload the photo", error);
    throw new AccountError("We couldn't upload your photo. Please try again.");
  }
}
